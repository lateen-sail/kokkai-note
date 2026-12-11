import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";

import { useThemeCounts } from "@/features/themes/hooks/useThemeCounts";
import { THEMES } from "@/lib/themes";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

const ENDPOINT = "https://kokkai.example.test/api/speech";

const toResponse = (numberOfRecords: number) =>
  HttpResponse.json({ numberOfRecords, nextRecordPosition: null });

afterEach(() => {
  vi.useRealTimers();
});

it("[3201] テーマごとに、代表の語の直近3か月の発言数を返す", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 29, 0, 30) });
  const requests: URL[] = [];
  server.use(
    http.get(ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return toResponse(requests.length);
    }),
  );

  const { result } = renderHook(() => useThemeCounts(), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(Object.keys(result.current.counts)).toHaveLength(THEMES.length);
  });
  expect(result.current.counts.prices).toBe(1);
  expect(result.current.counts.diplomacy).toBe(THEMES.length);
  expect(requests.map((url) => url.searchParams.get("any"))).toEqual(
    THEMES.map(({ keyword }) => keyword),
  );
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: "物価",
    from: "2026-07-29",
    maximumRecords: "1",
    recordPacking: "json",
  });
});

it("[3202] 同じ日にもう一度開いても、取得し直さない", async () => {
  let requestCount = 0;
  server.use(
    http.get(ENDPOINT, () => {
      requestCount++;
      return toResponse(10);
    }),
  );
  const wrapper = createWrapper();

  const first = renderHook(() => useThemeCounts(), { wrapper });
  await waitFor(() => {
    expect(first.result.current.counts.diplomacy).toBe(10);
  });
  first.unmount();
  const second = renderHook(() => useThemeCounts(), { wrapper });

  await waitFor(() => {
    expect(second.result.current.counts.prices).toBe(10);
  });
  expect(requestCount).toBe(THEMES.length);
});

it("[3201] 取得に失敗したテーマだけを failedIds で返し、retry でそのテーマだけを取り直す", async () => {
  const failing = http.get(ENDPOINT, ({ request }) =>
    new URL(request.url).searchParams.get("any") === "年金"
      ? HttpResponse.error()
      : toResponse(10),
  );
  server.use(failing);
  const { result } = renderHook(() => useThemeCounts(), {
    wrapper: createWrapper(),
  });
  await waitFor(() => {
    expect(result.current.failedIds).toEqual(["pension"]);
    expect(result.current.counts.diplomacy).toBe(10);
  });

  const words: (string | null)[] = [];
  server.use(
    http.get(ENDPOINT, ({ request }) => {
      words.push(new URL(request.url).searchParams.get("any"));
      return toResponse(20);
    }),
  );
  result.current.retry();

  await waitFor(() => {
    expect(result.current.counts.pension).toBe(20);
  });
  expect(result.current.failedIds).toEqual([]);
  expect(words).toEqual(["年金"]);
});
