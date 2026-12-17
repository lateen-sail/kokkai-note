import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import { dailyMeetings } from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

const renderRecentMeetings = () =>
  renderHook(() => useRecentMeetings(), { wrapper: createWrapper() });

it("[2601][11903] 会議と、会議ごとのテーマを、毎日のデータから同時に読む", async () => {
  const { result } = renderRecentMeetings();

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(result.current.meetings).toEqual(dailyMeetings.meetings);
  expect(result.current.themesByMeeting).toEqual(dailyMeetings.themesByMeeting);
  expect(result.current.isError).toBe(false);
});

it("[2601] 取得に失敗すると isError を返し、取り直すと会議を返す", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.meetings, () => HttpResponse.error(), {
      once: true,
    }),
  );
  const { result } = renderRecentMeetings();
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });

  result.current.retry();

  await waitFor(() => {
    expect(result.current.meetings).toEqual(dailyMeetings.meetings);
  });
  expect(result.current.isError).toBe(false);
});
