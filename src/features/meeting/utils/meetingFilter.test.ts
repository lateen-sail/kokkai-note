import { expect, it } from "vitest";

import {
  filterMeetings,
  type MeetingFilterValue,
} from "@/features/meeting/utils/meetingFilter";
import type { MeetingSummary } from "@/types/kokkai";

const toMeeting = (
  id: string,
  house: MeetingSummary["house"],
  name: string,
): MeetingSummary => ({
  id,
  house,
  name,
  issue: "第1号",
  date: "2026-10-20",
  url: `https://kokkai.ndl.go.jp/txt/${id}`,
  speechCount: 1,
});

const MEETINGS = [
  toMeeting("衆本会議", "衆議院", "本会議"),
  toMeeting("衆委員会", "衆議院", "予算委員会"),
  toMeeting("参本会議", "参議院", "本会議"),
  toMeeting("参審査会", "参議院", "憲法審査会"),
  toMeeting("両院", "両院", "国家基本政策委員会合同審査会"),
];

it.each<[MeetingFilterValue, string[]]>([
  ["all", ["衆本会議", "衆委員会", "参本会議", "参審査会", "両院"]],
  ["衆議院", ["衆本会議", "衆委員会"]],
  ["参議院", ["参本会議", "参審査会"]],
  ["plenary", ["衆本会議", "参本会議"]],
  ["committee", ["衆委員会", "参審査会", "両院"]],
])("[2701] %s で絞り込む", (filter, expected) => {
  expect(filterMeetings(MEETINGS, filter).map(({ id }) => id)).toEqual(
    expected,
  );
});
