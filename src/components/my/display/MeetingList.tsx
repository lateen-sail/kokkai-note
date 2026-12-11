import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useId } from "react";

import type { MeetingSummary } from "@/types/kokkai";

type MeetingListProps = {
  meetings: MeetingSummary[];
};

const countFormat = new Intl.NumberFormat("ja-JP");

// 日付だけの文字列は UTC として読まれるため、曜日も UTC で求める
const weekdayFormat = new Intl.DateTimeFormat("ja-JP", {
  weekday: "long",
  timeZone: "UTC",
});

// 会議名の下線は左から伸ばす。動きを減らす設定では伸ばさずに出す（DESIGN.md 6-4、6-5）
const TITLE_CLASS =
  "bg-linear-to-r from-primary to-primary bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-[240ms] ease-out-soft group-hover:bg-[length:100%_1px] group-focus-visible:bg-[length:100%_1px] motion-reduce:transition-none";

const ARROW_CLASS =
  "size-4 shrink-0 text-subtle-foreground transition duration-[240ms] ease-out-soft group-hover:text-primary group-focus-visible:text-primary motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1";

// 渡された順を保って、開催日ごとにまとめる
const groupByDate = (meetings: MeetingSummary[]) => {
  const groups = new Map<string, MeetingSummary[]>();
  for (const meeting of meetings) {
    const group = groups.get(meeting.date);
    if (group === undefined) groups.set(meeting.date, [meeting]);
    else group.push(meeting);
  }
  return [...groups];
};

function MeetingRow({ meeting }: { meeting: MeetingSummary }) {
  return (
    <li>
      <Link
        to="/meetings/$meetingId"
        params={{ meetingId: meeting.id }}
        className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-subtle focus-visible:bg-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
      >
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-caption font-bold text-primary"
        >
          {meeting.house.charAt(0)}
        </span>
        <p className="min-w-0 flex-1 font-bold wrap-break-word">
          <span className={TITLE_CLASS}>
            {meeting.house} {meeting.name}
          </span>{" "}
          <span className="text-caption font-normal whitespace-nowrap text-subtle-foreground">
            {meeting.issue}
          </span>
        </p>
        <p className="inline-flex shrink-0 items-center gap-1 text-caption text-subtle-foreground">
          <MessageCircle className="size-3.5" aria-hidden="true" />
          <span className="sr-only">
            発言 {countFormat.format(meeting.speechCount)} 件
          </span>
          <span className="font-en" aria-hidden="true">
            {countFormat.format(meeting.speechCount)}
          </span>
        </p>
        <ArrowRight className={ARROW_CLASS} aria-hidden="true" />
      </Link>
    </li>
  );
}

type MeetingGroupProps = {
  date: string;
  meetings: MeetingSummary[];
};

function MeetingGroup({ date, meetings }: MeetingGroupProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-3 text-primary">
        <time dateTime={date} className="flex items-baseline gap-2">
          <span className="font-en text-heading-3 font-bold">
            {date.slice(5).replace("-", "/")}
          </span>{" "}
          <span className="text-caption font-normal text-subtle-foreground">
            {weekdayFormat.format(new Date(date))}
          </span>
        </time>
      </h2>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background shadow-sm">
        {meetings.map((meeting) => (
          <MeetingRow key={meeting.id} meeting={meeting} />
        ))}
      </ul>
    </section>
  );
}

// 会議を開催日ごとにまとめた一覧。1行を読みやすい長さに保つ（DESIGN.md 5-4）
export function MeetingList({ meetings }: MeetingListProps) {
  return (
    <div className="grid max-w-[44rem] gap-8">
      {groupByDate(meetings).map(([date, group]) => (
        <MeetingGroup key={date} date={date} meetings={group} />
      ))}
    </div>
  );
}
