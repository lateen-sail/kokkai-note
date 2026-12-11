import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { QueryState } from "@tanstack/react-query";
import type {
  AsyncStorage,
  PersistedClient,
  PersistQueryClientOptions,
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
    storage,
    key: PERSIST_OPTIONS.key,
    serialize: serializeLastSuccess,
    deserialize: deserializeWithoutExpired,
  }),
  maxAge: PERSIST_MAX_AGE_MS,
  buster: PERSIST_BUSTER,
  dehydrateOptions: {
    shouldDehydrateQuery: (query) => PERSIST_OPTIONS.shouldPersist(query.state),
  },
});
