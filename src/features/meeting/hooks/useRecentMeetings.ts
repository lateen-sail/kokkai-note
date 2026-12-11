import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchMeetingList } from "@/lib/kokkaiClient";
import type { MeetingSummary } from "@/types/kokkai";

type UseRecentMeetings = () => {
  meetings?: MeetingSummary[];
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

// 会議録は公開まで2か月ほどかかることがあるため、遅れて公開された会議も入る期間にする
const RECENT_DAYS = 60;
// 会議一覧 API で1回に取れる上限
const PAGE_SIZE = 100;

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

// API は会議名の順に返すため、すべて取ってから開催日の新しい順に並べる
const fetchRecentMeetings = async (): Promise<MeetingSummary[]> => {
  const query = { from: recentFrom(new Date()), maximumRecords: PAGE_SIZE };
  // 取得の間に会議が増えると、位置がずれて同じ会議が続きに入るため、ID ごとに1つにする
  const meetings = new Map<string, MeetingSummary>();
  let startRecord = 1;
  let hasNext = true;
  while (hasNext) {
    const { items, nextPosition = 0 } = await fetchMeetingList(
      startRecord === 1 ? query : { ...query, startRecord },
      // ホームでも裏で取得するため、発言や検索の取得を待たせない
      { priority: "low" },
    );
    for (const meeting of items) meetings.set(meeting.id, meeting);
    // 続きの位置が進まない応答で、取得を繰り返し続けないようにする
    hasNext = nextPosition > startRecord;
    startRecord = nextPosition;
  }
  return [...meetings.values()].toSorted((a, b) =>
    b.date.localeCompare(a.date),
  );
};

export const useRecentMeetings: UseRecentMeetings = () => {
  // 日付が変わっても、取り直しに失敗したときに前の結果を出せるよう、開始日は queryKey に入れない
  const { data, isPending, isError, isRefetching, refetch } = useKokkaiApi({
    kind: "meetingList",
    // 期間を変えたときに、前の期間で保存した結果を使わないよう、日数で分ける
    queryKey: ["recentMeetings", { days: RECENT_DAYS }],
    queryFn: fetchRecentMeetings,
  });
  // 取り直しの間は、失敗の表示を残さず読み込み中にする
  const isRetrying = isError && isRefetching;
  return {
    ...(data === undefined ? {} : { meetings: data }),
    isPending: isPending || isRetrying,
    isError: isError && !isRetrying,
    retry: () => {
      void refetch();
    },
  };
};
