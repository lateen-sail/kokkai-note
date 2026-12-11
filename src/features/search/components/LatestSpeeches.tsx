import { MessageCircle } from "lucide-react";

import { SectionHeading } from "@/components/my/display/SectionHeading";
import { SpeechCard } from "@/components/my/display/SpeechCard";
import { FetchError } from "@/components/my/feedback/FetchError";
import { SpeechCardSkeleton } from "@/components/my/feedback/SpeechCardSkeleton";
import { useLatestSpeeches } from "@/features/search/hooks/useLatestSpeeches";
import { getSpeakerRole } from "@/lib/speakerRole";
import type { Theme } from "@/lib/themes";
import type { Speech } from "@/types/kokkai";

const HEADING_ID = "latest-speeches-heading";

const SKELETON_COUNT = 4;

// 4件が半端な段にならないよう、2列か4列に並べる
const LIST_CLASS = "grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4";

type SpeechCardsProps = { theme: Theme; speeches: Speech[] };

function SpeechCards({ theme, speeches }: SpeechCardsProps) {
  if (speeches.length === 0) {
    return (
      <p className="px-5 py-6 text-center text-label font-bold">
        新しい発言はありません
      </p>
    );
  }
  return (
    <ul className={LIST_CLASS}>
      {speeches.map((speech) => (
        <li key={speech.id}>
          <SpeechCard
            speech={speech}
            kind={getSpeakerRole(speech)}
            theme={theme}
            highlightWords={theme.words}
          />
        </li>
      ))}
    </ul>
  );
}

// 日替わりのテーマの新しい発言（FR-010）。
// 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
// （adr/20261127-show-stale-result-on-fetch-error.md）
export function LatestSpeeches() {
  const { theme, speeches, isPending, isError, retry } = useLatestSpeeches();
  return (
    <section aria-labelledby={HEADING_ID}>
      <SectionHeading id={HEADING_ID} icon={MessageCircle}>
        新しい発言
      </SectionHeading>
      <p className="mt-1 mb-4 text-body-sm text-muted-foreground">
        {`今日は「${theme.name}」の発言です`}
      </p>
      {isPending ? (
        <p
          role="status"
          className={speeches === undefined ? "sr-only" : "mb-4 text-body-sm"}
        >
          新しい発言を読み込んでいます
        </p>
      ) : null}
      {isError ? <FetchError subject="新しい発言" onRetry={retry} /> : null}
      {speeches === undefined ? null : (
        <SpeechCards theme={theme} speeches={speeches} />
      )}
      {speeches === undefined && isPending ? (
        <ul aria-hidden="true" className={LIST_CLASS}>
          <SpeechCardSkeleton count={SKELETON_COUNT} />
        </ul>
      ) : null}
    </section>
  );
}
