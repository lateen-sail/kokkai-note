import { SourceLink } from "@/features/meeting/components/SourceLink";
import type { Meeting } from "@/types/kokkai";

type MeetingHeaderProps = {
  meeting: Meeting;
  countLabel: string;
};

// 会議の日付、回次、号、院、会議名、発言数と、会議録の原文へのリンク（FR-005、FR-006）
export function MeetingHeader({ meeting, countLabel }: MeetingHeaderProps) {
  return (
    <section className="mb-4">
      <p className="mb-4 inline-flex flex-wrap items-center gap-x-2 rounded-full bg-highlight px-3 py-1 text-caption font-bold text-primary">
        <time dateTime={meeting.date} className="font-en">
          {meeting.date}
        </time>
        <span aria-hidden="true">・</span>
        <span>{`第${meeting.session}回国会`}</span>
        <span aria-hidden="true">・</span>
        <span>{meeting.issue}</span>
      </p>
      <h1 className="mb-1 text-heading-1 font-bold text-primary">
        {`${meeting.house} ${meeting.name}`}
      </h1>
      {/* 絞り込みで件数が変わったことを、読み上げでも伝える */}
      <p role="status" className="text-body-sm text-muted-foreground">
        {countLabel}
      </p>
      <SourceLink href={meeting.url} label="会議録の原文" />
    </section>
  );
}
