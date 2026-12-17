import {
  fetchRecentMeetingPages,
  RECENT_DAYS,
} from "@/features/meeting/utils/recentMeetings";
import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchMeetingList } from "@/lib/kokkaiClient";
import type { MeetingSummary } from "@/types/kokkai";

type UseRecentMeetings = () => {
  meetings?: MeetingSummary[];
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

// API は会議名の順に返すため、すべて取ってから開催日の新しい順に並べる
const fetchRecentMeetings = async (): Promise<MeetingSummary[]> => {
  const meetings = await fetchRecentMeetingPages({
    fetchMeetingList,
    today: new Date(),
    // ホームでも裏で取得するため、発言や検索の取得を待たせない
    enqueueOptions: { priority: "low" },
  });
  return meetings.toSorted((a, b) => b.date.localeCompare(a.date));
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
