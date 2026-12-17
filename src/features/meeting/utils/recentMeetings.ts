import { daysBefore } from "@/lib/japanDate";
import type { KokkaiClient, KokkaiQuery } from "@/lib/kokkaiClient";
import type { MeetingSummary } from "@/types/kokkai";

// 会議録は公開まで2か月ほどかかることがあるため、遅れて公開された会議も入る期間にする
const RECENT_DAYS = 60;
// 会議一覧 API で1回に取れる上限
const PAGE_SIZE = 100;

type FetchRecentMeetingPagesOptions = {
  fetchMeetingList: KokkaiClient["fetchMeetingList"];
  today: Date;
  condition?: Omit<KokkaiQuery, "from" | "maximumRecords" | "startRecord">;
};

// 直近の期間に開かれた会議のうち、条件に合うものを、続きまですべて取る
export const fetchRecentMeetingPages = async ({
  fetchMeetingList,
  today,
  condition = {},
}: FetchRecentMeetingPagesOptions): Promise<MeetingSummary[]> => {
  const query = {
    ...condition,
    from: daysBefore(today, RECENT_DAYS),
    maximumRecords: PAGE_SIZE,
  };
  // 取得の間に会議が増えると、位置がずれて同じ会議が続きに入るため、ID ごとに1つにする
  const meetings = new Map<string, MeetingSummary>();
  let startRecord = 1;
  let hasNext = true;
  while (hasNext) {
    const { items, nextPosition = 0 } = await fetchMeetingList(
      startRecord === 1 ? query : { ...query, startRecord },
    );
    for (const meeting of items) meetings.set(meeting.id, meeting);
    // 続きの位置が進まない応答で、取得を繰り返し続けないようにする
    hasNext = nextPosition > startRecord;
    startRecord = nextPosition;
  }
  return [...meetings.values()];
};
