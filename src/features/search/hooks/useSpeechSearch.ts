import { type InfiniteData, useInfiniteQuery } from "@tanstack/react-query";

import { CACHE_POLICY } from "@/hooks/useKokkaiApi";
import { fetchThemeSpeeches } from "@/lib/dailyData";
import { fetchSpeeches, type KokkaiQuery } from "@/lib/kokkaiClient";
import {
  DEFAULT_FILTER,
  type SearchFilter,
  type SearchQuery,
  toFilterQuery,
} from "@/lib/searchParams";
import { type ThemeId, THEMES } from "@/lib/themes";
import type { Page, Speech } from "@/types/kokkai";

type UseSpeechSearch = (
  params: SearchQuery,
  filter?: SearchFilter,
) => {
  data?: Page<Speech>;
  isPending: boolean;
  error: Error | null;
  refetch: () => void;
  isFetchingNextPage: boolean;
  nextPageError: Error | null;
  fetchNextPage: () => void;
};

// 1回に表示する件数（FR-002、FR-014）
const PAGE_SIZE = 20;

const toQuery = (params: SearchQuery): KokkaiQuery => {
  if (params.kind === "keyword") {
    return { any: params.q, maximumRecords: PAGE_SIZE };
  }
  const keyword = THEMES.find(({ id }) => id === params.theme)?.keyword;
  // any は語を並べると AND になるため、代表の1語だけで探す（adr/20261031-search-themes-by-keyword.md）
  return { any: keyword, maximumRecords: PAGE_SIZE };
};

// 絞り込みのないテーマの検索は、最初の20件を毎日のデータから読む（NFR-022）
const toDailyTheme = (
  params: SearchQuery,
  filterQuery: ReturnType<typeof toFilterQuery>,
): ThemeId | undefined =>
  params.kind === "theme" && Object.keys(filterQuery).length === 0
    ? params.theme
    : undefined;

// 取得元で変わる設定。続きは、いつも API から取る
const toPageOptions = (params: SearchQuery, filter: SearchFilter) => {
  // 期間の開始日は日付で決まるため、同じ日のうちは同じ queryKey になる
  const filterQuery = toFilterQuery(filter, new Date());
  const query = { ...toQuery(params), ...filterQuery };
  const dailyTheme = toDailyTheme(params, filterQuery);
  return {
    // 同じ語のキーワード検索とは取得元が違うため、queryKey を分ける
    queryKey:
      dailyTheme === undefined
        ? ["speechPages", query]
        : ["dailySpeechPages", dailyTheme],
    queryFn: ({ pageParam }: { pageParam: number | null }) => {
      if (pageParam !== null) {
        return fetchSpeeches({ ...query, startRecord: pageParam });
      }
      return dailyTheme === undefined
        ? fetchSpeeches(query)
        : fetchThemeSpeeches(dailyTheme);
    },
    // 取り直すと続きも API に送り直すため、毎日のデータでも期限は検索結果と同じにする
    staleTime: CACHE_POLICY.speechSearch.staleTimeMs,
    meta: CACHE_POLICY[dailyTheme === undefined ? "speechSearch" : "dailyData"]
      .meta,
  };
};

// 続きを取る間に新しい発言が増えると、位置がずれて同じ発言が続きに入るため、先に出た方だけを残す
const mergePages = ({ pages }: InfiniteData<Page<Speech>>): Page<Speech> => {
  const seen = new Set<string>();
  const items = pages
    .flatMap((page) => page.items)
    .filter(({ id }) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  const nextPosition = pages.at(-1)?.nextPosition;
  return {
    total: pages[0]?.total ?? 0,
    items,
    ...(nextPosition === undefined ? {} : { nextPosition }),
  };
};

// 発言 API は新しい順に返すため、並べ替えずに使う。
// 保存した結果の形が1回分の Page から変わったため、古い保存と混ざらないよう queryKey を分ける
export const useSpeechSearch: UseSpeechSearch = (
  params,
  filter = DEFAULT_FILTER,
) => {
  const {
    data,
    isPending,
    error,
    isRefetching,
    isFetching,
    isFetchNextPageError,
    isFetchingNextPage,
    refetch,
    fetchNextPage,
  } = useInfiniteQuery({
    ...toPageOptions(params, filter),
    // undefined は保存の JSON で null に変わり、取り直しの条件に入ってしまうため、初めから null にする
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => lastPage.nextPosition,
    select: mergePages,
  });
  // 取り直しの間は、失敗の表示を残さず読み込み中にする
  const isRetrying = error !== null && isRefetching;
  // 続きの失敗は、取得済みの一覧を残したまま、続きの場所にだけ出す
  const firstPageError = isFetchNextPageError ? null : error;
  return {
    ...(data === undefined ? {} : { data }),
    isPending: isPending || isRetrying,
    error: isRetrying ? null : firstPageError,
    refetch: () => {
      void refetch();
    },
    isFetchingNextPage,
    nextPageError: isFetchNextPageError && !isFetchingNextPage ? error : null,
    fetchNextPage: () => {
      // 取得中に重ねて求めると、取得中の結果を上書きするため無視する
      if (isFetching || data?.nextPosition === undefined) return;
      void fetchNextPage();
    },
  };
};
