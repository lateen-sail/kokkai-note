import { expect, it } from "vitest";

import {
  THEME_WORDS,
  toThemesByMeeting,
} from "@/features/meeting/utils/meetingThemes";
import { THEMES } from "@/lib/themes";

it("[2901] テーマ名の語を、重なりなく並べる", () => {
  expect(THEME_WORDS).toEqual([
    "物価",
    "賃金",
    "子育て",
    "奨学金",
    "教育",
    "働き方",
    "住まい",
    "年金",
    "防災",
    "気候",
    "エネルギー",
    "デジタル",
    "外交",
    "安全保障",
  ]);
});

it("[2901] 語を含む会議に、その語のテーマを、テーマの順に1つずつ付ける", () => {
  expect(
    toThemesByMeeting(
      {
        年金: ["a"],
        賃金: ["a", "b"],
        物価: ["a"],
        安全保障: ["b"],
      },
      THEMES,
    ),
  ).toEqual({ a: ["prices", "pension"], b: ["prices", "diplomacy"] });
});
