import { CircleAlert, RotateCw } from "lucide-react";

type FetchErrorProps = {
  subject: string;
  onRetry: () => void;
};

// 取得に失敗した部分にだけ出す。自動では取り直さず、利用者がボタンで求めたときだけ取り直す（FR-008）
export function FetchError({ subject, onRetry }: FetchErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-lg border border-border bg-background px-5 py-6 text-center"
    >
      <p className="flex items-center gap-2 text-body-sm">
        <CircleAlert
          className="size-5 shrink-0 text-destructive"
          aria-hidden="true"
        />
        {subject}を読み込めませんでした。時間をおいて、もう一度お試しください。
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-12 items-center gap-2 rounded-full border border-input bg-background px-6 text-label font-bold text-primary shadow-sm transition duration-150 ease-out hover:border-primary hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98]"
      >
        <RotateCw className="size-4" aria-hidden="true" />
        再読み込みする
      </button>
    </div>
  );
}
