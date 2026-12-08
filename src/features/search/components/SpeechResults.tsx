import { SpeechCard } from "@/components/my/display/SpeechCard";
import { FetchError } from "@/components/my/feedback/FetchError";
import { getSpeakerRole } from "@/lib/speakerRole";
import type { Theme } from "@/lib/themes";
import type { Page, Speech } from "@/types/kokkai";

type SpeechResultsProps = {
  listLabel: string;
  highlightWords: string[];
  theme?: Theme;
  data?: Page<Speech>;
  isPending: boolean;
  error: Error | null;
  refetch: () => void;
};

// 検索した発言を、取得の状態に応じて、読み込み中、失敗、0件、カードの一覧で出す
export function SpeechResults({
  listLabel,
  highlightWords,
  theme,
  data,
  isPending,
  error,
  refetch,
}: SpeechResultsProps) {
  if (isPending) return <p role="status">発言を読み込んでいます</p>;
  if (error !== null || data === undefined) {
    return <FetchError subject="発言" onRetry={refetch} />;
  }
  if (data.items.length === 0) {
    return (
      <div className="rounded-lg px-5 py-6 text-center">
        <p className="text-label font-bold">条件に合う発言はありません</p>
        <p className="text-body-sm text-muted-foreground">
          検索条件を変えてください
        </p>
      </div>
    );
  }
  return (
    <>
      <p className="mb-4 text-right text-caption text-subtle-foreground">
        新しい順
      </p>
      <ul
        aria-label={listLabel}
        className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-4"
      >
        {data.items.map((speech) => (
          <li key={speech.id}>
            <SpeechCard
              speech={speech}
              kind={getSpeakerRole(speech)}
              {...(theme === undefined ? {} : { theme })}
              highlightWords={highlightWords}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
