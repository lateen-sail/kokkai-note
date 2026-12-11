import type { MeetingSummary } from "@/types/kokkai";

// URL のクエリに書く値。「すべて」は URL に書かない
export const MEETING_FILTERS = [
  "衆議院",
  "参議院",
  "plenary",
  "committee",
] as const;

export type MeetingFilterValue = "all" | (typeof MEETING_FILTERS)[number];

const isPlenary = ({ name }: MeetingSummary): boolean =>
  name.includes("本会議");

// 両院の会議は、「すべて」と「委員会」に含める（adr/20261110-include-joint-houses.md）
export const filterMeetings = (
  meetings: MeetingSummary[],
  filter: MeetingFilterValue,
): MeetingSummary[] => {
  switch (filter) {
    case "all":
      return meetings;
    case "plenary":
      return meetings.filter(isPlenary);
    case "committee":
      return meetings.filter((meeting) => !isPlenary(meeting));
    case "衆議院":
    case "参議院":
      return meetings.filter(({ house }) => house === filter);
  }
};
