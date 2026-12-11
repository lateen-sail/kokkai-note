import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchMeeting } from "@/lib/kokkaiClient";
import type { Meeting } from "@/types/kokkai";

type UseMeeting = (meetingId: string) => {
  meeting?: Meeting;
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

// 会議の情報とすべての発言を、1回で取得する（FR-005）
export const useMeeting: UseMeeting = (meetingId) => {
  const { data, isPending, isError, isRefetching, refetch } = useKokkaiApi({
    kind: "meeting",
    queryKey: ["meeting", meetingId],
    queryFn: () => fetchMeeting(meetingId),
  });
  // 取り直しの間は、失敗の表示を残さず読み込み中にする
  const isRetrying = isError && isRefetching;
  return {
    ...(data === undefined ? {} : { meeting: data }),
    isPending: isPending || isRetrying,
    isError: isError && !isRetrying,
    retry: () => {
      void refetch();
    },
  };
};
