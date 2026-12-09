import { useSpeechSearch } from "@/features/search/hooks/useSpeechSearch";
import type { SearchFilter } from "@/lib/searchParams";

// 発言者名を発言者の条件にして、発言を新しい順に取得する。続きの取得はほかの検索と同じ（FR-015）
export const useSpeakerSearch = (speaker: string, filter?: SearchFilter) =>
  useSpeechSearch({ kind: "speaker", speaker }, filter);
