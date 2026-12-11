type MeetingListSkeletonProps = {
  count: number;
};

// 明滅は、動きを減らす設定では止める（DESIGN.md 6-4、6-5）
const BAR_CLASS =
  "animate-pulse rounded-full bg-muted motion-reduce:animate-none";

// 読み込み中の会議の一覧の形を出す。読み上げには別の状態の文で伝えるため、隠す
export function MeetingListSkeleton({ count }: MeetingListSkeletonProps) {
  return (
    <div aria-hidden="true" className="max-w-[44rem]">
      <div className={`mb-3 h-6 w-28 ${BAR_CLASS}`} />
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background shadow-sm">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="flex items-center gap-4 px-5 py-4">
            <div className={`size-10 shrink-0 ${BAR_CLASS}`} />
            <div className={`h-4 w-1/2 ${BAR_CLASS}`} />
            <div className={`ml-auto h-3 w-10 ${BAR_CLASS}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
