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
  // 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
  // （adr/20261127-show-stale-result-on-fetch-error.md）
  if (speech !== undefined) {
    return (
      <>
        <article>
          <p>{speech.speaker}</p>
          <p className="wrap-break-word whitespace-pre-line">{speech.text}</p>
        </article>
        {isPending ? <p role="status">新しい発言を読み込んでいます</p> : null}
        {isError ? <FetchError subject="新しい発言" onRetry={retry} /> : null}
      </>
    );
  }
  if (isPending) return <p role="status">新しい発言を読み込んでいます</p>;
  if (isError) return <FetchError subject="新しい発言" onRetry={retry} />;
  return <p>新しい発言はありません</p>;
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
