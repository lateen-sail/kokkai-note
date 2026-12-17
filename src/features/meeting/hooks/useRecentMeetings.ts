import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchDailyMeetings } from "@/lib/dailyData";
import type { DailyMeetings } from "@/types/dailyData";

type UseRecentMeetings = () => Partial<DailyMeetings> & {
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

// 直近60日の会議（開催日の新しい順）と、会議ごとのテーマを、毎日のデータから読む（FR-009、FR-017）
export const useRecentMeetings: UseRecentMeetings = () => {
  const { data, isPending, isError, isRefetching, refetch } = useKokkaiApi({
    kind: "dailyData",
    queryKey: ["dailyMeetings"],
    queryFn: fetchDailyMeetings,
  });
  // 取り直しの間は、失敗の表示を残さず読み込み中にする
  const isRetrying = isError && isRefetching;
  return {
    ...data,
    isPending: isPending || isRetrying,
    isError: isError && !isRetrying,
    retry: () => {
      void refetch();
    },
  };
};
