import { themeOfDay } from "@/features/search/utils/themeOfDay";
import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchSpeeches } from "@/lib/kokkaiClient";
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

// 日替わりの1つのテーマから取る。複数のテーマから取ると、その数だけ3秒ずつ待つことになる（FR-010）
export const useLatestSpeeches: UseLatestSpeeches = () => {
  const theme = themeOfDay(new Date());
  const query = { any: theme.keyword, maximumRecords: SPEECH_COUNT };
  const { data, isPending, isError, isRefetching, refetch } = useKokkaiApi({
    kind: "speechSearch",
    queryKey: ["speeches", query],
    queryFn: () => fetchSpeeches(query),
  });
  // 取り直しの間は、失敗の表示を残さず読み込み中にする
  const isRetrying = isError && isRefetching;
  return {
    theme,
    ...(data === undefined ? {} : { speeches: data.items }),
    isPending: isPending || isRetrying,
    isError: isError && !isRetrying,
    retry: () => {
      void refetch();
    },
  };
};
