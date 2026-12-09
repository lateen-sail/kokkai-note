type SpeechCardSkeletonProps = {
  count: number;
};

// 明滅は、動きを減らす設定では止める（DESIGN.md 6-4、6-5）
const BAR_CLASS =
  "animate-pulse rounded-full bg-muted motion-reduce:animate-none";

// 発言カードの一覧の中に、読み込み中のカードの形を並べる。読み上げには別の状態の文で伝えるため、隠す
export function SpeechCardSkeleton({ count }: SpeechCardSkeletonProps) {
  return Array.from({ length: count }, (_, index) => (
    <li
      key={index}
      aria-hidden="true"
      data-slot="speech-card-skeleton"
      className="rounded-lg border border-border bg-background p-5 shadow-sm"
    >
      <div className={`mb-4 h-5 w-24 ${BAR_CLASS}`} />
      <div className={`mb-2 h-4 w-full ${BAR_CLASS}`} />
      <div className={`mb-6 h-4 w-2/3 ${BAR_CLASS}`} />
      <div className={`h-3 w-32 ${BAR_CLASS}`} />
    </li>
  ));
}
