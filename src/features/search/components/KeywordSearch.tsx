import { SearchHeader } from "@/features/search/components/SearchHeader";
import { SpeechResults } from "@/features/search/components/SpeechResults";
import { useSpeechSearch } from "@/features/search/hooks/useSpeechSearch";
import type { SearchFilter } from "@/lib/searchParams";

type KeywordSearchProps = {
  q: string;
  filter: SearchFilter;
  onFilterChange: (filter: SearchFilter) => void;
};

// API は空白で区切った語をすべて含む発言を返すため、語ごとにマーカーを引く
const toWords = (q: string): string[] => q.split(/\s+/).filter(Boolean);

// 検索語を本文か発言者名に含む発言を、新しい順に並べる（FR-003）
export function KeywordSearch({
  q,
  filter,
  onFilterChange,
}: KeywordSearchProps) {
  const result = useSpeechSearch({ kind: "keyword", q }, filter);
  return (
    <>
      <SearchHeader
        label="キーワード"
        total={result.data?.total}
        filter={filter}
        onFilterChange={onFilterChange}
        title={
          <h1 className="mb-1 text-heading-1 font-bold wrap-break-word text-primary">
            {q}
          </h1>
        }
      />
      <SpeechResults
        listLabel={`${q}の発言`}
        highlightWords={toWords(q)}
        {...result}
      />
    </>
  );
}
