import { LatestDateLabel } from "@/components/my/display/LatestDateLabel";
import { LatestMeetings } from "@/features/meeting/components/LatestMeetings";
import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import { LatestSpeeches } from "@/features/search/components/LatestSpeeches";
import { ThemeTiles } from "@/features/themes/components/ThemeTiles";

// テーマ、新しい発言、最近の会議への入口になる画面（SCR-001）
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
      <div className="grid grid-cols-1 gap-12">
        <LatestSpeeches />
        <LatestMeetings />
      </div>
    </>
  );
}
