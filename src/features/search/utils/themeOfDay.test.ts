import { expect, it } from "vitest";

import { themeOfDay } from "@/features/search/utils/themeOfDay";
import { THEMES } from "@/lib/themes";

it("[3301] 日ごとに、10のテーマを1つずつ順に選ぶ", () => {
  const ids = Array.from(
    { length: 11 },
    (_, index) => themeOfDay(new Date(2026, 9, 25 + index)).id,
  );

  expect(new Set(ids).size).toBe(THEMES.length);
  expect(ids[10]).toBe(ids[0]);
});

it("[3301] 同じ日のうちは、時刻が変わっても同じテーマを選ぶ", () => {
  expect(themeOfDay(new Date(2026, 9, 29, 0, 0))).toBe(
    themeOfDay(new Date(2026, 9, 29, 23, 59)),
  );
});
