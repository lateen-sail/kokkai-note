import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { QueryState } from "@tanstack/react-query";
import {
  type AsyncStorage,
  type PersistedClient,
  type PersistQueryClientOptions,
  type PersistRetryer,
  removeOldestQuery,
} from "@tanstack/react-query-persist-client";
import { del, get, set } from "idb-keyval";

import { version as appVersion } from "../../package.json";

type PersistOptions = {
  key: string;
  shouldPersist: (state: QueryState) => boolean;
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
// （adr/20261127-show-stale-result-on-fetch-error.md）
const PERSIST_OPTIONS: PersistOptions = {
  key: PERSIST_KEY,
  shouldPersist: ({ status, data }) =>
    status === "success" || (status === "error" && data !== undefined),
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

// 保存の容量を超えたら、取得の古い結果から順に外して保存し直す（NFR-002）。
// 全て外しても保存できなければあきらめ、画面は取得した結果のまま表示する（NFR-005）。
// ほかの理由の失敗では、結果を外しても直らないため、保存し直さない
const removeOldestOnQuotaExceeded: PersistRetryer = (props) =>
  props.error instanceof DOMException &&
  props.error.name === "QuotaExceededError"
    ? removeOldestQuery(props)
    : undefined;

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
  persister: createAsyncStoragePersister({
    storage: storage === null ? null : createTimeoutStorage(storage),
    key: PERSIST_OPTIONS.key,
    serialize: serializeLastSuccess,
    deserialize: deserializeWithoutExpired,
    retry: removeOldestOnQuotaExceeded,
  }),
  maxAge: PERSIST_MAX_AGE_MS,
  buster: PERSIST_BUSTER,
  dehydrateOptions: {
    shouldDehydrateQuery: (query) => PERSIST_OPTIONS.shouldPersist(query.state),
  },
});
