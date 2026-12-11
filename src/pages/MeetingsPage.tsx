import { RecentMeetings } from "@/features/meeting/components/RecentMeetings";

// 絞り込み、最新の開催日は #27、#28 で足す
export function MeetingsPage() {
  return (
    <>
      <section className="mb-8">
        <h1 className="mb-1 text-heading-1 font-bold text-primary">
          最近の会議
        </h1>
        <p className="text-body-sm text-muted-foreground">
          直近30日に開かれた会議の会議録を、開催日の新しい順に並べています。
        </p>
      </section>
      <RecentMeetings />
    </>
  );
}
