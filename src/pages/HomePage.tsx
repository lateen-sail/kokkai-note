import { LatestDateLabel } from "@/components/my/display/LatestDateLabel";
import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import { LatestSpeech } from "@/features/search/components/LatestSpeech";
import { ThemeTiles } from "@/features/themes/components/ThemeTiles";

// 新しい発言のカードと最近の会議は #33 で足す
export function HomePage() {
  const { meetings } = useRecentMeetings();
  return (
    <>
      <section className="mb-10">
        <LatestDateLabel date={meetings?.[0]?.date} />
        <h1 className="mb-1 text-heading-1 font-bold text-primary">
          どのテーマから読む？
        </h1>
        <p className="mb-6 text-body-sm text-muted-foreground">
          直近3か月の発言数です。気になるテーマを選んでください。
        </p>
        <ThemeTiles />
      </section>
      <LatestSpeech />
    </>
  );
}
