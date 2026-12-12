import type { Theme, ThemeId } from "@/lib/themes";
import { THEMES } from "@/lib/themes";

export type MeetingIdsByWord = Partial<Record<string, string[]>>;

export type ThemesByMeeting = Partial<Record<string, ThemeId[]>>;

// テーマ名の語。会議の一覧を語ごとに検索するため、同じ語は1回だけにする
export const THEME_WORDS: string[] = [
  ...new Set(THEMES.flatMap(({ words }) => words)),
];

// 語を含む会議に、その語のテーマを付ける。テーマはテーマの定義の順に並べる
export const toThemesByMeeting = (
  meetingIdsByWord: MeetingIdsByWord,
  themes: Theme[],
): ThemesByMeeting => {
  const themesByMeeting: ThemesByMeeting = {};
  for (const theme of themes) {
    const meetingIds = new Set(
      theme.words.flatMap((word) => meetingIdsByWord[word] ?? []),
    );
    for (const meetingId of meetingIds) {
      (themesByMeeting[meetingId] ??= []).push(theme.id);
    }
  }
  return themesByMeeting;
};
