import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchThemeCounts } from "@/lib/dailyData";
import type { ThemeId } from "@/lib/themes";

type UseThemeCounts = () => {
  counts?: Record<ThemeId, number>;
  isError: boolean;
  retry: () => void;
};

// テーマごとの直近3か月の発言数を、毎日のデータから読む（FR-001）
export const useThemeCounts: UseThemeCounts = () => {
  const { data, isError, isRefetching, refetch } = useKokkaiApi({
    kind: "dailyData",
    queryKey: ["themeCounts"],
    queryFn: fetchThemeCounts,
  });
  return {
    ...(data === undefined ? {} : { counts: data.counts }),
    // 取り直しの間は、失敗の表示を残さず読み込み中にする
    isError: isError && !isRefetching,
    retry: () => {
      void refetch();
    },
  };
};
