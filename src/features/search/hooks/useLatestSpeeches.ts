import { themeOfDay } from "@/features/search/utils/themeOfDay";
import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchThemeSpeeches } from "@/lib/dailyData";
import type { Theme } from "@/lib/themes";
import type { Speech } from "@/types/kokkai";

type UseLatestSpeeches = () => {
  theme: Theme;
  speeches?: Speech[];
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

const SPEECH_COUNT = 4;

// 日替わりの1つのテーマの新しい発言を、毎日のデータから読む（FR-010）
export const useLatestSpeeches: UseLatestSpeeches = () => {
  const theme = themeOfDay(new Date());
  const { data, isPending, isError, isRefetching, refetch } = useKokkaiApi({
    kind: "dailyData",
    queryKey: ["themeSpeeches", theme.id],
    queryFn: () => fetchThemeSpeeches(theme.id),
  });
  // 取り直しの間は、失敗の表示を残さず読み込み中にする
  const isRetrying = isError && isRefetching;
  return {
    theme,
    ...(data === undefined
      ? {}
      : { speeches: data.items.slice(0, SPEECH_COUNT) }),
    isPending: isPending || isRetrying,
    isError: isError && !isRetrying,
    retry: () => {
      void refetch();
    },
  };
};
