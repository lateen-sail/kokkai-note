import type { KokkaiQuery } from "@/lib/kokkaiClient";
import type { ThemeId } from "@/lib/themes";

export type SearchQuery =
  { kind: "theme"; theme: ThemeId } | { kind: "keyword"; q: string };

// 両院（両院協議会、合同審査会）は選択肢に出さず、「すべて」に含める（adr/20261110-include-joint-houses.md）
export const FILTER_HOUSES = ["衆議院", "参議院"] as const;

// 期間では絞り込まず、いつも全期間を探す（adr/20261219-remove-period-filter.md）
export type SearchFilter = {
  house: "all" | (typeof FILTER_HOUSES)[number];
  meeting: string;
};

export const DEFAULT_FILTER: SearchFilter = {
  house: "all",
  meeting: "",
};

// 検索結果の URL のクエリ。ルートの Zod のスキーマで検証した後の形（routes/search.tsx）
export type SearchParams = {
  theme?: ThemeId | undefined;
  q?: string | undefined;
  house?: (typeof FILTER_HOUSES)[number] | undefined;
  meeting?: string | undefined;
};

type FilterParams = Pick<SearchParams, "house" | "meeting">;

const toText = (value: string | undefined): string | undefined => {
  const text = value?.trim();
  return text === "" ? undefined : text;
};

// 1つの URL に条件が重なったときは、テーマを検索語より先に使う
export function parseSearchParams(params: SearchParams): SearchQuery | null {
  if (params.theme !== undefined) return { kind: "theme", theme: params.theme };
  const q = toText(params.q);
  if (q !== undefined) return { kind: "keyword", q };
  return null;
}

export function toSearchParams(query: SearchQuery): SearchParams {
  switch (query.kind) {
    case "theme":
      return { theme: query.theme };
    case "keyword":
      return { q: query.q.trim() };
  }
}

export function parseSearchFilter(params: SearchParams): SearchFilter {
  return {
    house: params.house ?? "all",
    meeting: toText(params.meeting) ?? "",
  };
}

// すべてと空の条件は URL から消す。undefined のキーはルーターが書かない
export function toFilterParams(filter: SearchFilter): FilterParams {
  return {
    house: filter.house === "all" ? undefined : filter.house,
    meeting: toText(filter.meeting),
  };
}

export function toFilterQuery(
  filter: SearchFilter,
): Pick<KokkaiQuery, "nameOfHouse" | "nameOfMeeting"> {
  return {
    ...(filter.house === "all" ? {} : { nameOfHouse: filter.house }),
    ...(filter.meeting === "" ? {} : { nameOfMeeting: filter.meeting }),
  };
}
