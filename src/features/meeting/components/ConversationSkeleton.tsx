// 明滅は、動きを減らす設定では止める（DESIGN.md 6-4、6-5）
const BAR_CLASS =
  "animate-pulse rounded-full bg-muted motion-reduce:animate-none";

// 左、右、左の順に並べ、会話の形を先に見せる
const ALIGN_CLASSES = ["", "ml-auto", ""];

// 読み込み中の会話の形を出す。読み上げには別の状態の文で伝えるため、隠す
export function ConversationSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid max-w-[44rem] gap-8 border-t border-input pt-8"
    >
      {ALIGN_CLASSES.map((alignClass, index) => (
        <div
          key={index}
          className={`w-5/6 rounded-lg border border-border bg-background p-5 shadow-sm ${alignClass}`}
        >
          <div className={`mb-4 h-4 w-32 ${BAR_CLASS}`} />
          <div className={`mb-2 h-4 w-full ${BAR_CLASS}`} />
          <div className={`h-4 w-2/3 ${BAR_CLASS}`} />
        </div>
      ))}
    </div>
  );
}
