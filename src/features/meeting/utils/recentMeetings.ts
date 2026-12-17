import type { KokkaiClient, KokkaiQuery } from "@/lib/kokkaiClient";
import type { EnqueueOptions } from "@/lib/requestQueue";
import type { MeetingSummary } from "@/types/kokkai";

// 会議録は公開まで2か月ほどかかることがあるため、遅れて公開された会議も入る期間にする
export const RECENT_DAYS = 60;
// 会議一覧 API で1回に取れる上限
const PAGE_SIZE = 100;

type FetchRecentMeetingPagesOptions = {
  // 画面とビルドのスクリプトで、取得の部品を分ける
  fetchMeetingList: KokkaiClient["fetchMeetingList"];
  today: Date;
  condition?: Omit<KokkaiQuery, "from" | "maximumRecords" | "startRecord">;
  enqueueOptions?: EnqueueOptions;
};

// 期間の開始日を、その場所の日付の YYYY-MM-DD で返す
const recentFrom = (today: Date): string => {
  const from = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - RECENT_DAYS,
  );
  // スウェーデン語の日付の書き方は YYYY-MM-DD
  return from.toLocaleDateString("sv-SE");
};

// 直近の期間に開かれた会議のうち、条件に合うものを、続きまですべて取る
export const fetchRecentMeetingPages = async ({
  fetchMeetingList,
  today,
  condition = {},
  enqueueOptions,
}: FetchRecentMeetingPagesOptions): Promise<MeetingSummary[]> => {
  const query = {
    ...condition,
    from: recentFrom(today),
    maximumRecords: PAGE_SIZE,
  };
  // 取得の間に会議が増えると、位置がずれて同じ会議が続きに入るため、ID ごとに1つにする
  const meetings = new Map<string, MeetingSummary>();
  let startRecord = 1;
  let hasNext = true;
  while (hasNext) {
    const { items, nextPosition = 0 } = await fetchMeetingList(
      startRecord === 1 ? query : { ...query, startRecord },
      enqueueOptions,
    );
    for (const meeting of items) meetings.set(meeting.id, meeting);
    // 続きの位置が進まない応答で、取得を繰り返し続けないようにする
    hasNext = nextPosition > startRecord;
    startRecord = nextPosition;
  }
  return [...meetings.values()];
};
