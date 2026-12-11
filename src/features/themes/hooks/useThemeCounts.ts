import { useQueries } from "@tanstack/react-query";

import { CACHE_POLICY } from "@/hooks/useKokkaiApi";
import { fetchSpeeches } from "@/lib/kokkaiClient";
import { DEFAULT_FILTER, toFilterQuery } from "@/lib/searchParams";
import { type Theme, type ThemeId, THEMES } from "@/lib/themes";

type UseThemeCounts = () => {
  // 取得中と、取得に失敗したテーマは入らない
  counts: Partial<Record<ThemeId, number>>;
  failedIds: ThemeId[];
  retry: () => void;
};

const fetchCount = async ({ keyword }: Theme): Promise<number> => {
  const { from } = toFilterQuery(
    { ...DEFAULT_FILTER, period: "3months" },
    new Date(),
  );
  const { total } = await fetchSpeeches(
    // 件数だけを使うため、発言は最少の1件にする
    {
      any: keyword,
      ...(from === undefined ? {} : { from }),
      maximumRecords: 1,
    },
    // 10件を順に取るため30秒ほどかかる。ほかの取得を待たせない
    { priority: "lowest" },
  );
  return total;
};

// テーマごとの直近3か月の発言数を、1日に1回だけ取得する（FR-001）
export const useThemeCounts: UseThemeCounts = () => {
  const results = useQueries({
    queries: THEMES.map((theme) => ({
      queryKey: ["speechCount", { keyword: theme.keyword, period: "3months" }],
      queryFn: () => fetchCount(theme),
      staleTime: CACHE_POLICY.speechCount.staleTimeMs,
    })),
  });
  const counts: Partial<Record<ThemeId, number>> = {};
  const failedIds: ThemeId[] = [];
  THEMES.forEach(({ id }, index) => {
    const result = results[index];
    if (result?.data !== undefined) counts[id] = result.data;
    // 取り直しの間は、失敗の表示を残さず読み込み中にする
    if (result?.isError === true && !result.isRefetching) failedIds.push(id);
  });
  return {
    counts,
    failedIds,
    retry: () => {
      for (const result of results) if (result.isError) void result.refetch();
    },
  };
};
