import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { useThemeCounts } from "@/features/themes/hooks/useThemeCounts";
import { dailyThemeCounts } from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

it("[3201][11902] テーマごとの発言数を、毎日のデータから1回で読む", async () => {
  const counts = { ...dailyThemeCounts.counts, prices: 1, diplomacy: 2 };
  let requestCount = 0;
  server.use(
    http.get(DAILY_ENDPOINTS.themeCounts, () => {
      requestCount++;
      return HttpResponse.json({ counts });
    }),
  );

  const { result } = renderHook(() => useThemeCounts(), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(result.current.counts).toEqual(counts);
  });
  expect(result.current.isError).toBe(false);
  expect(requestCount).toBe(1);
});

it("[3201][11905] 読めないと isError を返し、retry で読み直す", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.themeCounts, () => HttpResponse.error(), {
      once: true,
    }),
  );
  const { result } = renderHook(() => useThemeCounts(), {
    wrapper: createWrapper(),
  });
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  expect(result.current.counts).toBeUndefined();

  result.current.retry();

  await waitFor(() => {
    expect(result.current.counts).toEqual(dailyThemeCounts.counts);
  });
  expect(result.current.isError).toBe(false);
});
