import { expect, it, vi } from "vitest";

import { fetchRecentMeetingPages } from "@/features/meeting/utils/recentMeetings";
import type { KokkaiClient } from "@/lib/kokkaiClient";
import { dailyMeetings } from "@/mocks/dailyData";

const [meeting] = dailyMeetings.meetings;
if (meeting === undefined) throw new Error("見本の会議がない");

const TODAY = new Date("2026-10-28T20:00:00Z");

it("[2601] 100件を超えると、続きも取得し、重なった会議は1つにする", async () => {
  const fetchMeetingList = vi
    .fn<KokkaiClient["fetchMeetingList"]>()
    .mockResolvedValueOnce({
      total: 3,
      items: [
        { ...meeting, id: "a" },
        { ...meeting, id: "b" },
      ],
      nextPosition: 101,
    })
    .mockResolvedValueOnce({
      total: 3,
      items: [
        { ...meeting, id: "b" },
        { ...meeting, id: "c" },
      ],
    });

  const meetings = await fetchRecentMeetingPages({
    fetchMeetingList,
    today: TODAY,
    condition: { any: "物価" },
  });

  expect(meetings.map(({ id }) => id)).toEqual(["a", "b", "c"]);
  const query = { any: "物価", from: "2026-08-30", maximumRecords: 100 };
  expect(fetchMeetingList.mock.calls).toEqual([
    [query],
    [{ ...query, startRecord: 101 }],
  ]);
});

it("[2601] 続きの位置が進まない応答では、取得を繰り返さない", async () => {
  const fetchMeetingList = vi
    .fn<KokkaiClient["fetchMeetingList"]>()
    .mockResolvedValue({ total: 1, items: [meeting], nextPosition: 101 });

  await fetchRecentMeetingPages({ fetchMeetingList, today: TODAY });

  expect(fetchMeetingList).toHaveBeenCalledTimes(2);
});
