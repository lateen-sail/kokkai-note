import {
  type QueryKey,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";

export type QueryKind = "meeting" | "speechSearch" | "dailyData";

type CachePolicy = Record<
  QueryKind,
  {
    staleTimeMs: number;
    // IndexedDB に保存するか。queryPersister が meta から読む
    meta: { shouldPersist: boolean };
  }
>;

type UseKokkaiApiParams<TData> = {
  kind: QueryKind;
  queryKey: QueryKey;
  queryFn: () => Promise<TData>;
};

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// 会議の本文は後から変わらないため長く、検索結果は新しい会議で変わるため1日にする。
// 毎日のデータは、翌日に前の日のものを出さないよう保存せず、開いたままのタブでも1時間で読み直す。
// 自分で配る静的ファイルのため、読み直しても提供元の負担にならない（NFR-002）
export const CACHE_POLICY: CachePolicy = {
  meeting: { staleTimeMs: 30 * DAY_MS, meta: { shouldPersist: true } },
  speechSearch: { staleTimeMs: DAY_MS, meta: { shouldPersist: true } },
  dailyData: { staleTimeMs: HOUR_MS, meta: { shouldPersist: false } },
};

export const useKokkaiApi = <TData>({
  kind,
  queryKey,
  queryFn,
}: UseKokkaiApiParams<TData>): UseQueryResult<TData> =>
  useQuery({
    queryKey,
    queryFn,
    staleTime: CACHE_POLICY[kind].staleTimeMs,
    meta: CACHE_POLICY[kind].meta,
    // 朝の更新をまたいで開いたままのタブに戻ったとき、期限が切れていれば読み直す
    refetchOnWindowFocus: kind === "dailyData",
  });
