import type { ThemeId } from "@/lib/themes";

export type SearchQuery =
  | { kind: "theme"; theme: ThemeId }
  | { kind: "keyword"; q: string }
  | { kind: "speaker"; speaker: string };

// 検索結果の URL のクエリ。ルートの Zod のスキーマで検証した後の形（routes/search.tsx）
export type SearchParams = {
  theme?: ThemeId | undefined;
  q?: string | undefined;
  speaker?: string | undefined;
};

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
