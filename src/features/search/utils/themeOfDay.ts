import { type Theme, THEMES } from "@/lib/themes";

const DAY_MS = 24 * 60 * 60 * 1000;

// その場所の日付で、日ごとにテーマを1つずつ順に選ぶ
export const themeOfDay = (today: Date): Theme => {
  const days =
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / DAY_MS;
  const theme = THEMES[days % THEMES.length];
  if (theme === undefined) throw new Error("テーマの定義がありません");
  return theme;
};
