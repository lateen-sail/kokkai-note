import {
  type AsyncPersistRetryer,
  createAsyncStoragePersister,
} from "@tanstack/query-async-storage-persister";
import type { Query } from "@tanstack/react-query";
import {
  type AsyncStorage,
  type PersistedClient,
  type PersistQueryClientOptions,
  removeOldestQuery,
} from "@tanstack/react-query-persist-client";
import { del, get, set } from "idb-keyval";

import { version as appVersion } from "../../package.json";

type PersistOptions = {
  key: string;
  shouldPersist: (query: Pick<Query, "state" | "meta">) => boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export const PERSIST_KEY = "kokkai-note-cache";

// 保存した結果を残す最長の期間。会議と発言の本文の30日に合わせる（NFR-002）。
// 種類ごとの期限は useKokkaiApi の CACHE_POLICY で staleTime に分ける
export const PERSIST_MAX_AGE_MS = 30 * DAY_MS;

// 版が変わると、保存した結果を丸ごと捨てる（NFR-003）。
// 保存する型や queryKey の形を変えたときは、package.json の version を上げる
export const PERSIST_BUSTER = appVersion;

// 一度も成功していない結果は残さない。取り直しに失敗した結果は、前の成功の結果を残す
// （adr/20261127-show-stale-result-on-fetch-error.md）。
// 毎日のデータは、useKokkaiApi の CACHE_POLICY が meta で外す
const PERSIST_OPTIONS: PersistOptions = {
  key: PERSIST_KEY,
  shouldPersist: ({ state: { status, data }, meta }) =>
    meta?.shouldPersist !== false &&
    (status === "success" || (status === "error" && data !== undefined)),
};

const indexedDbStorage: AsyncStorage = {
  getItem: (key) => get<string>(key),
  setItem: set,
  removeItem: del,
};

// 保存先の応答を待つ上限の時間。通常の復元は妨げず、応答がないときも長く待たせない長さにする
const STORAGE_TIMEOUT_MS = 2000;

// 保存先が応答しないと、ライブラリは復元を待ち続け、API を呼ばない。読み込みと破棄を上限の時間であきらめる。
// あきらめた後に保存すると、読めなかった前の結果を上書きして消すため、開き直すまで保存しない
const createTimeoutStorage = (storage: AsyncStorage): AsyncStorage => {
  let hasTimedOut = false;
  const withTimeout = async <T>(
    task: T | Promise<T>,
  ): Promise<T | undefined> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<undefined>((resolve) => {
      timer = setTimeout(() => {
        hasTimedOut = true;
        resolve(undefined);
      }, STORAGE_TIMEOUT_MS);
    });
    try {
      return await Promise.race([task, timeout]);
    } finally {
      clearTimeout(timer);
    }
  };
  return {
    getItem: (key) => withTimeout(storage.getItem(key)),
    setItem: (key, value) =>
      hasTimedOut ? undefined : storage.setItem(key, value),
    removeItem: (key) => withTimeout(storage.removeItem(key)),
  };
};

// 失敗の状態のまま保存すると、開き直したときに失敗の表示から始まるため、前の成功の状態に戻して保存する。
// 取得時刻（dataUpdatedAt）は前の成功のままのため、開き直すと期限切れとして取り直す
const serializeLastSuccess = (client: PersistedClient): string =>
  JSON.stringify({
    ...client,
    clientState: {
      ...client.clientState,
      queries: client.clientState.queries.map((query) =>
        query.state.status === "error"
          ? {
              ...query,
              state: {
                ...query.state,
                status: "success",
                error: null,
                fetchFailureCount: 0,
                fetchFailureReason: null,
              },
            }
          : query,
      ),
    },
  });

// maxAge は最後に保存した時刻だけを見て、保存のたびに延びる。
// 古い結果が残り続けないよう、結果ごとの取得時刻でも捨てる
const deserializeWithoutExpired = (stored: string): PersistedClient => {
  const client = JSON.parse(stored) as PersistedClient;
  const oldestAllowedAt = Date.now() - PERSIST_MAX_AGE_MS;
  return {
    ...client,
    clientState: {
      ...client.clientState,
      queries: client.clientState.queries.filter(
        ({ state }) => state.dataUpdatedAt >= oldestAllowedAt,
      ),
    },
  };
};

// 同じ結果（queryHash）は、取得時刻の新しいほうを残す
const mergeQueries = (
  current: PersistedClient,
  stored: PersistedClient,
): PersistedClient => {
  const queries = new Map(
    current.clientState.queries.map((query) => [query.queryHash, query]),
  );
  for (const query of stored.clientState.queries) {
    const kept = queries.get(query.queryHash);
    if (!kept || query.state.dataUpdatedAt > kept.state.dataUpdatedAt) {
      queries.set(query.queryHash, query);
    }
  }
  return {
    ...current,
    clientState: { ...current.clientState, queries: [...queries.values()] },
  };
};

const isQuotaExceeded = (error: unknown): boolean =>
  error instanceof DOMException && error.name === "QuotaExceededError";

// 保存の直前の読み込みから書き込みまでを、タブどうしで1つずつにするロックの名前
const SAVE_LOCK_NAME = `${PERSIST_KEY}-save`;

type Release = () => void;

// Web Locks API でロックを取る。使えないブラウザと、上限の時間までに取れないときは、ロックなしで保存する
const acquireSaveLock = (): Promise<Release> => {
  if (!("locks" in navigator)) return Promise.resolve(() => undefined);
  const locks = navigator.locks;
  return new Promise((granted) => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, STORAGE_TIMEOUT_MS);
    locks
      .request(
        SAVE_LOCK_NAME,
        { signal: controller.signal },
        () =>
          new Promise<void>((release) => {
            clearTimeout(timer);
            granted(release);
          }),
      )
      .catch(() => {
        granted(() => undefined);
      });
  });
};

// 別のタブが保存した結果を上書きして消さないよう、保存の直前に保存済みの結果と合わせる（NFR-002）。
// 読み込みから書き込みまではロックを取り、2つのタブが同時に保存しても、両方の結果を残す。
// 前の版の結果と、読めない結果は合わせない（NFR-003）。
// 保存の容量を超えたら、合わせた結果から取得の古い順に外して保存し直す。全て外しても保存できなければあきらめ、
// 画面は取得した結果のまま表示する（NFR-005）。ほかの理由の失敗では、外しても直らないため保存し直さない
const createMergingSave = (storage: AsyncStorage) => {
  // 合わせ終えた結果。外した結果を、保存済みの結果から戻さないよう、2回目からは合わせない
  const merged = new WeakSet<PersistedClient>();
  let release: Release | undefined;
  const unlock = () => {
    release?.();
    release = undefined;
  };

  const mergeWithStored = async (
    client: PersistedClient,
  ): Promise<PersistedClient> => {
    if (merged.has(client)) return client;
    try {
      const stored = await storage.getItem(PERSIST_OPTIONS.key);
      if (!stored) return client;
      const storedClient = deserializeWithoutExpired(stored);
      return storedClient.buster === client.buster
        ? mergeQueries(client, storedClient)
        : client;
    } catch {
      return client;
    }
  };

  // ライブラリは serialize の後に必ず setItem を呼ぶ。ロックは serialize で取り、setItem の後に外す
  const serialize = async (client: PersistedClient): Promise<string> => {
    release = await acquireSaveLock();
    try {
      return serializeLastSuccess(await mergeWithStored(client));
    } catch (error) {
      unlock();
      throw error;
    }
  };

  const lockedStorage: AsyncStorage = {
    ...storage,
    setItem: async (key, value) => {
      try {
        await storage.setItem(key, value);
      } finally {
        unlock();
      }
    },
  };

  const retry: AsyncPersistRetryer = async ({
    persistedClient,
    error,
    errorCount,
  }) => {
    if (!isQuotaExceeded(error)) return undefined;
    const smaller = removeOldestQuery({
      persistedClient: await mergeWithStored(persistedClient),
      error,
      errorCount,
    });
    if (smaller) merged.add(smaller);
    return smaller;
  };

  return { storage: lockedStorage, serialize, retry };
};

const createPersister = (storage: AsyncStorage | null) => {
  if (storage === null) {
    return createAsyncStoragePersister({ storage: null });
  }
  return createAsyncStoragePersister({
    key: PERSIST_OPTIONS.key,
    deserialize: deserializeWithoutExpired,
    ...createMergingSave(createTimeoutStorage(storage)),
  });
};

type CreatePersistOptionsParams = {
  // null は保存しない
  storage?: AsyncStorage | null;
};

// Safari などが保存データを消した場合や読めない場合は、ライブラリが保存を破棄し、取得し直す
export const createPersistOptions = ({
  storage = indexedDbStorage,
}: CreatePersistOptionsParams = {}): Omit<
  PersistQueryClientOptions,
  "queryClient"
> => ({
  persister: createPersister(storage),
  maxAge: PERSIST_MAX_AGE_MS,
  buster: PERSIST_BUSTER,
  dehydrateOptions: {
    shouldDehydrateQuery: (query) => PERSIST_OPTIONS.shouldPersist(query),
  },
});
