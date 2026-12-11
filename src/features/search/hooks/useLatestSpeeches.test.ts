import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";

import { useLatestSpeeches } from "@/features/search/hooks/useLatestSpeeches";
import { themeOfDay } from "@/features/search/utils/themeOfDay";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

import speechSuccess from "../../../../fixtures/kokkai/speech/success.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";

afterEach(() => {
  vi.useRealTimers();
});

it("[3301] 今日のテーマの新しい発言を4件、1回で取得する", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 29, 9) });
  const theme = themeOfDay(new Date());
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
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
  expect(result.current.speeches?.map(({ id }) => id)).toEqual(
    speechSuccess.speechRecord.map(({ speechID }) => speechID),
  );
  expect(requests).toHaveLength(1);
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: theme.keyword,
    maximumRecords: "4",
    recordPacking: "json",
  });
});

it("[1101] 取得に失敗すると isError になる", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));

  const { result } = renderHook(() => useLatestSpeeches(), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  expect(result.current.speeches).toBeUndefined();
});
