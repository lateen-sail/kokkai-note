import { SearchHeader } from "@/features/search/components/SearchHeader";
import { SpeechResults } from "@/features/search/components/SpeechResults";
import { useSpeakerSearch } from "@/features/speaker/hooks/useSpeakerSearch";
import type { SearchFilter } from "@/lib/searchParams";

type SpeakerSearchProps = {
  speaker: string;
  filter: SearchFilter;
  onFilterChange: (filter: SearchFilter) => void;
};

// 発言者で探したため、本文に引くマーカーはない。描くたびに作り直さないよう外に置く
const NO_WORDS: string[] = [];

// 発言者名で探した発言を、ほかの検索と同じ結果の画面に並べる。
// 同じ人の発言を集めたものに見えないよう、プロフィールは出さず、会派や院は各カードにだけ出す（FR-015、著作権法第40条1項）
export function SpeakerSearch({
  speaker,
  filter,
  onFilterChange,
}: SpeakerSearchProps) {
  const result = useSpeakerSearch(speaker, filter);
  return (
    <>
      <SearchHeader
        label="発言者"
        total={result.data?.total}
        filter={filter}
        onFilterChange={onFilterChange}
        title={
          <h1 className="mb-1 text-heading-1 font-bold wrap-break-word text-primary">
            発言者：{speaker}
          </h1>
        }
      />
      <SpeechResults
        listLabel={`${speaker}の発言`}
        highlightWords={NO_WORDS}
        {...result}
      />
    </>
  );
}
