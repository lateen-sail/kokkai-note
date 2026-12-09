import type { KokkaiQuery } from "@/lib/kokkaiClient";
import type { ThemeId } from "@/lib/themes";

export type SearchQuery =
  | { kind: "theme"; theme: ThemeId }
  | { kind: "keyword"; q: string }
  | { kind: "speaker"; speaker: string };

export const PERIODS = ["3months", "1year"] as const;

// 両院（両院協議会、合同審査会）は選択肢に出さず、「すべて」に含める（adr/20261110-include-joint-houses.md）
export const FILTER_HOUSES = ["衆議院", "参議院"] as const;

// 期間を選ばないと、全期間を探す。選択肢は直近3か月、直近1年
export type SearchFilter = {
  period: "all" | (typeof PERIODS)[number];
  house: "all" | (typeof FILTER_HOUSES)[number];
  meeting: string;
};

export const PERIOD_LABELS: Record<SearchFilter["period"], string> = {
  all: "すべて",
  "3months": "直近3か月",
  "1year": "直近1年",
};

export const DEFAULT_FILTER: SearchFilter = {
  period: "all",
  house: "all",
  meeting: "",
};

// 検索結果の URL のクエリ。ルートの Zod のスキーマで検証した後の形（routes/search.tsx）
export type SearchParams = {
  theme?: ThemeId | undefined;
  q?: string | undefined;
  speaker?: string | undefined;
  period?: (typeof PERIODS)[number] | undefined;
  house?: (typeof FILTER_HOUSES)[number] | undefined;
  meeting?: string | undefined;
};

type FilterParams = Pick<SearchParams, "period" | "house" | "meeting">;

const toText = (value: string | undefined): string | undefined => {
  const text = value?.trim();
  return text === "" ? undefined : text;
};

// 1つの URL に条件が重なったときは、テーマ、検索語、発言者名の順に先のものを使う
export function parseSearchParams(params: SearchParams): SearchQuery | null {
  if (params.theme !== undefined) return { kind: "theme", theme: params.theme };
  const q = toText(params.q);
  if (q !== undefined) return { kind: "keyword", q };
  const speaker = toText(params.speaker);
  if (speaker !== undefined) return { kind: "speaker", speaker };
  return null;
}

export function toSearchParams(query: SearchQuery): SearchParams {
  switch (query.kind) {
    case "theme":
      return { theme: query.theme };
    case "keyword":
      return { q: query.q.trim() };
    case "speaker":
      return { speaker: query.speaker.trim() };
  }
}

export function parseSearchFilter(params: SearchParams): SearchFilter {
  return {
    period: params.period ?? "all",
    house: params.house ?? "all",
    meeting: toText(params.meeting) ?? "",
  };
}

// すべてと空の条件は URL から消す。undefined のキーはルーターが書かない
export function toFilterParams(filter: SearchFilter): FilterParams {
  return {
    period: filter.period === "all" ? undefined : filter.period,
    house: filter.house === "all" ? undefined : filter.house,
    meeting: toText(filter.meeting),
  };
}

const PERIOD_MONTHS: Record<(typeof PERIODS)[number], number> = {
  "3months": 3,
  "1year": 12,
};

const pad = (value: number): string => String(value).padStart(2, "0");

// 月の日数が足りないときは、その月の末日にする（5月31日の3か月前は2月28日）
const monthsBefore = (today: Date, months: number): string => {
  const first = new Date(today.getFullYear(), today.getMonth() - months, 1);
  const lastDay = new Date(
    first.getFullYear(),
    first.getMonth() + 1,
    0,
  ).getDate();
  const day = Math.min(today.getDate(), lastDay);
  return `${String(first.getFullYear())}-${pad(first.getMonth() + 1)}-${pad(day)}`;
};

// 期間は今日から数えた開始日（from）にし、終わりの日（until）は付けない
export function toFilterQuery(
  filter: SearchFilter,
  today: Date,
): Pick<KokkaiQuery, "from" | "nameOfHouse" | "nameOfMeeting"> {
  return {
    ...(filter.period === "all"
      ? {}
      : { from: monthsBefore(today, PERIOD_MONTHS[filter.period]) }),
    ...(filter.house === "all" ? {} : { nameOfHouse: filter.house }),
    ...(filter.meeting === "" ? {} : { nameOfMeeting: filter.meeting }),
  };
}
