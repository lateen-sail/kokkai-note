import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";

import { useLatestSpeeches } from "@/features/search/hooks/useLatestSpeeches";
import { themeOfDay } from "@/features/search/utils/themeOfDay";
import { dailySpeeches } from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

afterEach(() => {
  vi.useRealTimers();
});

it("[3301][11902] 今日のテーマの新しい発言を、毎日のデータから読む", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 29, 9) });
  const theme = themeOfDay(new Date());
  const files: unknown[] = [];
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, ({ params }) => {
      files.push(params.file);
      return HttpResponse.json(dailySpeeches);
    }),
  );

  const { result } = renderHook(() => useLatestSpeeches(), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(result.current.isError).toBe(false);
  expect(result.current.theme).toBe(theme);
  expect(result.current.speeches).toEqual(dailySpeeches.items);
  expect(files).toEqual([`${theme.id}.json`]);
});

it("[1101] 取得に失敗すると isError になる", async () => {
  server.use(http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error()));

  const { result } = renderHook(() => useLatestSpeeches(), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  expect(result.current.speeches).toBeUndefined();
});
