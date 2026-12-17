import { afterEach, describe, expect, it, vi } from "vitest";

import { daysBefore, monthsBefore } from "./japanDate";

afterEach(() => {
  vi.unstubAllEnvs();
});

// ビルド環境（UTC）、日本、日本より日付が遅れる場所
describe.each(["UTC", "Asia/Tokyo", "America/Los_Angeles"])(
  "時刻帯が %s のとき",
  (timeZone) => {
    it("[11805] 開始日を、日本の日付から数える", () => {
      vi.stubEnv("TZ", timeZone);
      // 日本では12月17日の5時、UTC では12月16日の20時
      const today = new Date("2026-12-16T20:00:00Z");

      expect(daysBefore(today, 60)).toBe("2026-10-18");
      expect(monthsBefore(today, 3)).toBe("2026-09-17");
      expect(monthsBefore(today, 12)).toBe("2025-12-17");
    });

    it("[11805] 日本の日付は、0時に変わる", () => {
      vi.stubEnv("TZ", timeZone);

      expect(daysBefore(new Date("2026-12-16T14:59:59Z"), 0)).toBe(
        "2026-12-16",
      );
      expect(daysBefore(new Date("2026-12-16T15:00:00Z"), 0)).toBe(
        "2026-12-17",
      );
    });

    it("[11805] 月の日数が足りないときは、その月の末日にする", () => {
      vi.stubEnv("TZ", timeZone);

      expect(monthsBefore(new Date("2026-05-30T20:00:00Z"), 3)).toBe(
        "2026-02-28",
      );
    });
  },
);
