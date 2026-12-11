import { Link } from "@tanstack/react-router";
import { ArrowRight, Calendar } from "lucide-react";

import { MeetingList } from "@/components/my/display/MeetingList";
import { SectionHeading } from "@/components/my/display/SectionHeading";
import { FetchError } from "@/components/my/feedback/FetchError";
import { MeetingListSkeleton } from "@/components/my/feedback/MeetingListSkeleton";
import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import type { MeetingSummary } from "@/types/kokkai";

const HEADING_ID = "latest-meetings-heading";

// ホームでは一部だけを見せ、残りは「最近の会議」の画面で見せる
const MEETING_COUNT = 5;

function Meetings({ meetings }: { meetings: MeetingSummary[] }) {
  if (meetings.length === 0) {
    return (
      <p className="max-w-[44rem] px-5 py-6 text-center text-label font-bold">
        表示できる会議はありません
      </p>
    );
  }
  return (
    <>
      <MeetingList meetings={meetings.slice(0, MEETING_COUNT)} />
      <Link
        to="/meetings"
        className="group mt-2 inline-flex min-h-11 items-center gap-1 rounded-sm text-label font-bold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        最近の会議をすべて見る
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </>
  );
}

// ホームに出す、最近の会議の一部（FR-009）。
// 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
// （adr/20261127-show-stale-result-on-fetch-error.md）
export function LatestMeetings() {
  const { meetings, isPending, isError, retry } = useRecentMeetings();
  return (
    <section aria-labelledby={HEADING_ID}>
      <div className="mb-4">
        <SectionHeading id={HEADING_ID} icon={Calendar}>
          最近の会議
        </SectionHeading>
      </div>
      {isPending ? (
        <p
          role="status"
          className={meetings === undefined ? "sr-only" : "mb-4 text-body-sm"}
        >
          会議を読み込んでいます
        </p>
      ) : null}
      {isError ? <FetchError subject="会議" onRetry={retry} /> : null}
      {meetings === undefined ? null : <Meetings meetings={meetings} />}
      {meetings === undefined && isPending ? (
        <MeetingListSkeleton count={MEETING_COUNT} />
      ) : null}
    </section>
  );
}
