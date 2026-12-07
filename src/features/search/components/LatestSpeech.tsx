import { FetchError } from "@/components/my/feedback/FetchError";
import { useLatestSpeeches } from "@/features/search/hooks/useLatestSpeeches";
import type { Speech } from "@/types/kokkai";

const HEADING_ID = "latest-speech-heading";

type LatestSpeechBodyProps = {
  speech?: Speech;
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

function LatestSpeechBody({
  speech,
  isPending,
  isError,
  retry,
}: LatestSpeechBodyProps) {
  if (isPending) return <p role="status">新しい発言を読み込んでいます</p>;
  if (isError) return <FetchError subject="新しい発言" onRetry={retry} />;
  if (speech === undefined) return <p>新しい発言はありません</p>;
  return (
    <article>
      <p>{speech.speaker}</p>
      <p className="wrap-break-word whitespace-pre-line">{speech.text}</p>
    </article>
  );
}

// 発言カードの見た目は #19 で作る。ここでは発言者と本文だけを出す
export function LatestSpeech() {
  return (
    <section aria-labelledby={HEADING_ID}>
      <h2 id={HEADING_ID}>新しい発言</h2>
      <LatestSpeechBody {...useLatestSpeeches()} />
    </section>
  );
}
