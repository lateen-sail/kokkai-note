import { MeetingList } from "@/components/my/display/MeetingList";
import { FetchError } from "@/components/my/feedback/FetchError";
import { MeetingListSkeleton } from "@/components/my/feedback/MeetingListSkeleton";
import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import type { MeetingSummary } from "@/types/kokkai";

const SKELETON_COUNT = 6;

function MeetingListOrEmpty({ meetings }: { meetings: MeetingSummary[] }) {
  if (meetings.length > 0) return <MeetingList meetings={meetings} />;
  return (
    <div className="max-w-[44rem] rounded-lg px-5 py-6 text-center">
      <p className="text-label font-bold">表示できる会議はありません</p>
      <p className="text-body-sm text-muted-foreground">
        直近30日に開かれた会議の会議録は、まだ公開されていません
      </p>
    </div>
  );
}

// 最近の会議を、取得の状態に応じて、読み込み中、失敗、一覧で出す（FR-009）。
// 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
// （adr/20261127-show-stale-result-on-fetch-error.md）
export function RecentMeetings() {
  const { meetings, isPending, isError, retry } = useRecentMeetings();
  if (meetings === undefined && isPending) {
    return (
      <>
        <p role="status" className="sr-only">
          会議を読み込んでいます
        </p>
        <MeetingListSkeleton count={SKELETON_COUNT} />
      </>
    );
  }
  if (meetings === undefined) {
    return <FetchError subject="会議" onRetry={retry} />;
  }
  // 一覧は長いため、読み込み中と失敗の表示は、気づけるよう一覧の上に出す
  return (
    <>
      {isPending ? (
        <p role="status" className="mb-4 text-body-sm">
          会議を読み込んでいます
        </p>
      ) : null}
      {isError ? <FetchError subject="会議" onRetry={retry} /> : null}
      <MeetingListOrEmpty meetings={meetings} />
    </>
  );
}
