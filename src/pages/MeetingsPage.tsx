import { getRouteApi } from "@tanstack/react-router";

import { LatestDateLabel } from "@/components/my/display/LatestDateLabel";
import { MeetingFilters } from "@/features/meeting/components/MeetingFilters";
import { RecentMeetings } from "@/features/meeting/components/RecentMeetings";
import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import type { MeetingFilterValue } from "@/features/meeting/utils/meetingFilter";

const route = getRouteApi("/meetings/");

export function MeetingsPage() {
  // 絞り込みは URL に持たせ、共有や再読み込みでも保つ
  const { filter = "all" } = route.useSearch();
  const { meetings } = useRecentMeetings();
  const navigate = route.useNavigate();
  const onFilterChange = (next: MeetingFilterValue) => {
    void navigate({ search: next === "all" ? {} : { filter: next } });
  };
  return (
    <>
      <section className="mb-8">
        <LatestDateLabel date={meetings?.[0]?.date} />
        <h1 className="mb-1 text-heading-1 font-bold text-primary">
          最近の会議
        </h1>
        <p className="mb-6 text-body-sm text-muted-foreground">
          直近60日に開かれた会議の会議録を、開催日の新しい順に並べています。
        </p>
        <MeetingFilters value={filter} onChange={onFilterChange} />
      </section>
      <RecentMeetings filter={filter} />
    </>
  );
}
