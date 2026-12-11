import { getRouteApi } from "@tanstack/react-router";

import { FetchError } from "@/components/my/feedback/FetchError";
import { Conversation } from "@/features/meeting/components/Conversation";
import { ConversationSkeleton } from "@/features/meeting/components/ConversationSkeleton";
import { MeetingHeader } from "@/features/meeting/components/MeetingHeader";
import { useMeeting } from "@/features/meeting/hooks/useMeeting";
import type { Speech } from "@/types/kokkai";

const route = getRouteApi("/meetings/$meetingId");

function MeetingSpeeches({ speeches }: { speeches: Speech[] }) {
  if (speeches.length === 0) {
    return (
      <p className="max-w-[44rem] px-5 py-6 text-center text-label font-bold">
        表示できる発言はありません
      </p>
    );
  }
  return <Conversation speeches={speeches} />;
}

// 1つの会議の発言を、会話の形で読む画面（SCR-004）。
// 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
// （adr/20261127-show-stale-result-on-fetch-error.md）
export function MeetingPage() {
  const { meetingId } = route.useParams();
  const { meeting, isPending, isError, retry } = useMeeting(meetingId);
  return (
    <>
      {meeting === undefined ? (
        <h1 className="mb-4 text-heading-1 font-bold text-primary">会議</h1>
      ) : (
        <MeetingHeader meeting={meeting} />
      )}
      {isPending ? (
        <p
          role="status"
          className={meeting === undefined ? "sr-only" : "mb-4 text-body-sm"}
        >
          会議を読み込んでいます
        </p>
      ) : null}
      {isError ? <FetchError subject="会議" onRetry={retry} /> : null}
      {meeting === undefined ? null : (
        // 別の会議へ移ったときに、開いた発言や件数を持ち越さない
        <MeetingSpeeches key={meeting.id} speeches={meeting.speeches} />
      )}
      {meeting === undefined && isPending ? <ConversationSkeleton /> : null}
    </>
  );
}
