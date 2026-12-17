import { useKokkaiApi } from "@/hooks/useKokkaiApi";
import { fetchMeeting, isBusyError } from "@/lib/kokkaiClient";
import type { Meeting } from "@/types/kokkai";

type UseMeeting = (meetingId: string) => {
  meeting?: Meeting;
  isPending: boolean;
  isError: boolean;
  // 混雑のため、送信を止めているとき
  isBusy: boolean;
  retry: () => void;
};

// 会議の情報とすべての発言を、1回で取得する（FR-005）
export const useMeeting: UseMeeting = (meetingId) => {
  const { data, isPending, isError, error, isRefetching, refetch } =
    useKokkaiApi({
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
    isBusy: isBusyError(error),
    retry: () => {
      void refetch();
    },
  };
};
