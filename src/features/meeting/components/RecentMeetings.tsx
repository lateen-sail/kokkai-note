import { MeetingList } from "@/components/my/display/MeetingList";
import { FetchError } from "@/components/my/feedback/FetchError";
import { MeetingListSkeleton } from "@/components/my/feedback/MeetingListSkeleton";
import { useMeetingThemes } from "@/features/meeting/hooks/useMeetingThemes";
import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import {
  filterMeetings,
  type MeetingFilterValue,
} from "@/features/meeting/utils/meetingFilter";
import type { ThemesByMeeting } from "@/features/meeting/utils/meetingThemes";
import type { MeetingSummary } from "@/types/kokkai";

const SKELETON_COUNT = 6;

type EmptyMessageProps = { title: string; description: string };

function EmptyMessage({ title, description }: EmptyMessageProps) {
  return (
    <div className="max-w-[44rem] rounded-lg px-5 py-6 text-center">
      <p className="text-label font-bold">{title}</p>
      <p className="text-body-sm text-muted-foreground">{description}</p>
    </div>
  );
}

type FilteredMeetingsProps = {
  meetings: MeetingSummary[];
  filter: MeetingFilterValue;
  themesByMeeting: ThemesByMeeting;
  isDetectingThemes: boolean;
};

function FilteredMeetings({
  meetings,
  filter,
  themesByMeeting,
  isDetectingThemes,
}: FilteredMeetingsProps) {
  if (meetings.length === 0) {
    return (
      <EmptyMessage
        title="表示できる会議はありません"
        description="直近60日に開かれた会議の会議録は、まだ公開されていません"
      />
    );
  }
  const filtered = filterMeetings(meetings, filter);
  return (
    <>
      {/* 絞り込みで一覧が変わったことを、読み上げでも伝える */}
      <p role="status" className="sr-only">
        {filtered.length} 件の会議
      </p>
      {filtered.length > 0 ? (
        <MeetingList
          meetings={filtered}
          themesByMeeting={themesByMeeting}
          isDetectingThemes={isDetectingThemes}
        />
      ) : (
        <EmptyMessage
          title="条件に合う会議はありません"
          description="絞り込みを変えてください"
        />
      )}
    </>
  );
}

type RecentMeetingsProps = {
  filter: MeetingFilterValue;
};

// 最近の会議を、取得の状態に応じて、読み込み中、失敗、一覧で出す（FR-009）。
// 会議には、関係するテーマのタグを付ける（FR-017）。
// 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
// （adr/20261127-show-stale-result-on-fetch-error.md）
export function RecentMeetings({ filter }: RecentMeetingsProps) {
  const { meetings, isPending, isError, retry } = useRecentMeetings();
  const themes = useMeetingThemes();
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
      {themes.isPending ? (
        <p role="status" className="sr-only">
          会議のテーマを読み込んでいます
        </p>
      ) : null}
      {/* 失敗の表示を2つ並べないよう、会議の取得に失敗したときは、テーマもあわせて取り直す */}
      {isError ? (
        <FetchError
          subject="会議"
          onRetry={() => {
            retry();
            themes.retry();
          }}
        />
      ) : null}
      {!isError && themes.isError ? (
        <FetchError subject="会議のテーマ" onRetry={themes.retry} />
      ) : null}
      <FilteredMeetings
        meetings={meetings}
        filter={filter}
        themesByMeeting={themes.themesByMeeting}
        isDetectingThemes={themes.isPending}
      />
    </>
  );
}
