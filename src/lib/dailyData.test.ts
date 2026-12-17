import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import {
  fetchDailyMeetings,
  fetchThemeCounts,
  fetchThemeSpeeches,
} from "@/lib/dailyData";
import {
  dailyMeetings,
  dailySpeeches,
  dailyThemeCounts,
} from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";

it("[11902] 発言数、テーマの発言、会議のファイルを読む", async () => {
  await expect(fetchThemeCounts()).resolves.toEqual(dailyThemeCounts);
  await expect(fetchThemeSpeeches("prices")).resolves.toEqual(dailySpeeches);
  await expect(fetchDailyMeetings()).resolves.toEqual(dailyMeetings);
});

it.each([
  ["つながらない", "network", () => HttpResponse.error()],
  ["404", "response", () => new HttpResponse(null, { status: 404 })],
  [
    "ファイルがなく、画面の HTML が返った",
    "response",
    () => HttpResponse.html("<!doctype html>"),
  ],
  ["形が違う", "response", () => HttpResponse.json({ counts: { prices: 1 } })],
])("[11905] %s とき、失敗にする", async (_, kind, respond) => {
  server.use(http.get(DAILY_ENDPOINTS.themeCounts, respond));

  await expect(fetchThemeCounts()).rejects.toMatchObject({
    name: "DailyDataError",
    kind,
  });
});
