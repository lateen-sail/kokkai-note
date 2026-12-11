import { LatestDateLabel } from "@/components/my/display/LatestDateLabel";
import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import { LatestSpeech } from "@/features/search/components/LatestSpeech";

// テーマの付箋と最近の会議は #32、#33 で足す
export function HomePage() {
  const { meetings } = useRecentMeetings();
  return (
    <>
      <LatestDateLabel date={meetings?.[0]?.date} />
      <h1>国会ノート</h1>
      <LatestSpeech />
    </>
  );
}
