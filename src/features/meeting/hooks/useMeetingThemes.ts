import { useQueries } from "@tanstack/react-query";

import {
  type MeetingIdsByWord,
  THEME_WORDS,
  type ThemesByMeeting,
  toThemesByMeeting,
} from "@/features/meeting/utils/meetingThemes";
import {
  fetchRecentMeetingPages,
  RECENT_DAYS,
} from "@/features/meeting/utils/recentMeetings";
import { CACHE_POLICY } from "@/hooks/useKokkaiApi";
import { fetchMeetingList } from "@/lib/kokkaiClient";
import { THEMES } from "@/lib/themes";

type UseMeetingThemes = () => {
  // 判定の済んだ語の分だけが入る
  themesByMeeting: ThemesByMeeting;
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

// 語を含む会議の ID だけを残す。保存する量を小さくするため、会議の情報は持たない
const fetchMeetingIds = async (word: string): Promise<string[]> => {
  const meetings = await fetchRecentMeetingPages({
    fetchMeetingList,
    today: new Date(),
    condition: { any: word },
    // 14語を順に取るため1分ほどかかる。会議の一覧や発言の取得を待たせない
    enqueueOptions: { priority: "lowest" },
  });
  return meetings.map(({ id }) => id);
};

// 直近60日の会議に、テーマ名の語を含む発言があるかで、関係するテーマを付ける（FR-017）。
// 会議ごとに発言を取ると、会議の数だけ取得が要るため、語ごとに会議の一覧を検索する
export const useMeetingThemes: UseMeetingThemes = () => {
  const results = useQueries({
    queries: THEME_WORDS.map((word) => ({
      // 期間を変えたときに、前の期間で保存した結果を使わないよう、日数で分ける
      queryKey: ["meetingIdsByWord", { word, days: RECENT_DAYS }],
      queryFn: () => fetchMeetingIds(word),
      staleTime: CACHE_POLICY.meetingList.staleTimeMs,
    })),
  });
  const meetingIdsByWord: MeetingIdsByWord = {};
  let isPending = false;
  let isError = false;
  THEME_WORDS.forEach((word, index) => {
    const result = results[index];
    if (result === undefined) return;
    if (result.data !== undefined) meetingIdsByWord[word] = result.data;
    // 取り直しの間は、失敗の表示を残さず読み込み中にする
    const isRetrying = result.isError && result.isRefetching;
    if (result.isPending || isRetrying) isPending = true;
    else if (result.isError) isError = true;
  });
  return {
    themesByMeeting: toThemesByMeeting(meetingIdsByWord, THEMES),
    isPending,
    isError,
    retry: () => {
      for (const result of results) if (result.isError) void result.refetch();
    },
  };
};
