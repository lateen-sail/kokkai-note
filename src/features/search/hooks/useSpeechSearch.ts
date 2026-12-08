import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchSpeeches, type KokkaiQuery } from "@/lib/kokkaiClient";
import type { SearchQuery } from "@/lib/searchParams";
import { THEMES } from "@/lib/themes";
import type { Page, Speech } from "@/types/kokkai";

// 発言者名（#24）の条件は #24 で足す
type SpeechSearchParams = Extract<SearchQuery, { kind: "theme" | "keyword" }>;

type UseSpeechSearch = (params: SpeechSearchParams) => {
  data?: Page<Speech>;
  isPending: boolean;
  error: Error | null;
  refetch: () => void;
};

// 1回に表示する件数（FR-002）
const PAGE_SIZE = 20;

const toQuery = (params: SpeechSearchParams): KokkaiQuery => {
  if (params.kind === "keyword") {
    // 本文の冒頭に「○<発言者名>君」が入るため、any だけで本文と発言者名の両方を探せる
    return { any: params.q, maximumRecords: PAGE_SIZE };
  }
  const keyword = THEMES.find(({ id }) => id === params.theme)?.keyword;
  // any は語を並べると AND になるため、代表の1語だけで探す（adr/20261031-search-themes-by-keyword.md）
  return { any: keyword, maximumRecords: PAGE_SIZE };
};

// 発言 API は新しい順に返すため、並べ替えずに使う
export const useSpeechSearch: UseSpeechSearch = (params) => {
  const query = toQuery(params);
  const { data, isPending, error, isRefetching, refetch } = useKokkaiApi({
    kind: "speechSearch",
    queryKey: ["speeches", query],
    queryFn: () => fetchSpeeches(query),
  });
  // 取り直しの間は、失敗の表示を残さず読み込み中にする
  const isRetrying = error !== null && isRefetching;
  return {
    ...(data === undefined ? {} : { data }),
    isPending: isPending || isRetrying,
    error: isRetrying ? null : error,
    refetch: () => {
      void refetch();
    },
  };
};
