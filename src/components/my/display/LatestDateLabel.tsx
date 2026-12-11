type LatestDateLabelProps = {
  // YYYY-MM-DD。分かるまでと、会議がないときは省く
  date?: string | undefined;
};

// 会議録の最新の開催日を示す、蛍光ペンのラベル（FR-016）。
// API からは会議録の公開日が分からないため、「更新」ではなく「開催」と書く
export function LatestDateLabel({ date }: LatestDateLabelProps) {
  return (
    // 日付が分かるまでも高さを保ち、出たときに下の要素が動かないようにする
    <div className="mb-4 min-h-7">
      {date === undefined ? null : (
        <p className="inline-flex items-center gap-2 rounded-full bg-highlight px-3 py-1 text-caption font-bold text-primary">
          <span
            className="size-2 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span>
            最新の会議{" "}
            <time dateTime={date} className="font-en">
              {date}
            </time>{" "}
            開催
          </span>
        </p>
      )}
    </div>
  );
}
