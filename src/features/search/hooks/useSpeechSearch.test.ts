import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";

import { useSpeechSearch } from "@/features/search/hooks/useSpeechSearch";
import { dailySpeeches } from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

import speechSuccess from "../../../../fixtures/kokkai/speech/success.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";

it("[2101][11901] 絞り込みのないテーマの検索は、毎日のデータから読み、API に送らない", async () => {
  const requests: URL[] = [];
  const files: unknown[] = [];
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, ({ params }) => {
      files.push(params.file);
      return HttpResponse.json(dailySpeeches);
    }),
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "theme", theme: "prices" }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(result.current.error).toBeNull();
  expect(result.current.data).toEqual(dailySpeeches);
  expect(files).toEqual(["prices.json"]);
  expect(requests).toHaveLength(0);
});

it("[11901] テーマの代表の語と同じ語のキーワード検索は、毎日のデータを使い回さず API から取得する", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
    }),
  );
  const wrapper = createWrapper();
  const theme = renderHook(
    () => useSpeechSearch({ kind: "theme", theme: "prices" }),
    { wrapper },
  );
  await waitFor(() => {
    expect(theme.result.current.data).toBeDefined();
  });

  renderHook(() => useSpeechSearch({ kind: "keyword", q: "物価" }), {
    wrapper,
  });

  await waitFor(() => {
    expect(requests).toHaveLength(1);
  });
});

it("[2101] 取得に失敗すると error を返し、取り直すと読み込み中に戻る", async () => {
  server.use(http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error()));

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "theme", theme: "prices" }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.error).not.toBeNull();
  });

  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.json(dailySpeeches)),
  );
  result.current.refetch();

  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(
      speechSuccess.speechRecord.length,
    );
  });
  expect(result.current.error).toBeNull();
});

it("[2201][11604] 検索語で、本文に含む発言を20件取得する。speaker は付けない", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "keyword", q: "奨学金" }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: "奨学金",
    maximumRecords: "20",
    recordPacking: "json",
  });
});

const [firstRecord] = speechSuccess.speechRecord;
if (firstRecord === undefined) throw new Error("見本の発言がない");

// startRecord から20件を返し、total を超えたら続きを返さない見本
const pagedResponse = (startRecord: number, total: number) => {
  const count = Math.min(20, total - startRecord + 1);
  const next = startRecord + count;
  return {
    ...speechSuccess,
    numberOfRecords: total,
    numberOfReturn: count,
    startRecord,
    nextRecordPosition: next > total ? null : next,
    speechRecord: Array.from({ length: count }, (_, index) => ({
      ...firstRecord,
      speechID: `speech-${String(startRecord + index)}`,
    })),
  };
};

it("[2301] 続きを求めると、前の応答の続きの位置から20件を取得し、末尾に足す", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      const url = new URL(request.url);
      requests.push(url);
      const start = Number(url.searchParams.get("startRecord") ?? "1");
      return HttpResponse.json(pagedResponse(start, 45));
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "keyword", q: "物価" }),
    { wrapper: createWrapper() },
  );
  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(20);
  });

  result.current.fetchNextPage();
  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(40);
  });
  expect(result.current.isFetchingNextPage).toBe(false);
  expect(result.current.data?.total).toBe(45);
  expect(result.current.data?.items.at(20)?.id).toBe("speech-21");
  expect(Object.fromEntries(requests[1]?.searchParams ?? [])).toEqual({
    any: "物価",
    startRecord: "21",
    maximumRecords: "20",
    recordPacking: "json",
  });
});

it("[2303] 続きがなくなると、続きの位置を返さない", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      const start = Number(
        new URL(request.url).searchParams.get("startRecord") ?? "1",
      );
      return HttpResponse.json(pagedResponse(start, 25));
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "keyword", q: "物価" }),
    { wrapper: createWrapper() },
  );
  await waitFor(() => {
    expect(result.current.data?.nextPosition).toBe(21);
  });

  result.current.fetchNextPage();
  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(25);
  });
  expect(result.current.data?.nextPosition).toBeUndefined();
});

it("[2301] 取得の間に新しい発言が増えて同じ発言が続きに入っても、重ねて足さない", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      const start = Number(
        new URL(request.url).searchParams.get("startRecord") ?? "1",
      );
      // 2回目は、新しい発言が1件増えて1つずれた位置から返る
      return HttpResponse.json(pagedResponse(start === 1 ? 1 : start - 1, 60));
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "keyword", q: "物価" }),
    { wrapper: createWrapper() },
  );
  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(20);
  });

  result.current.fetchNextPage();
  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(39);
  });
  const ids = result.current.data?.items.map(({ id }) => id) ?? [];
  expect(new Set(ids).size).toBe(ids.length);
});

it("[2301] 続きの取得に失敗しても、取得済みの発言を残し、続きの失敗として返す", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      const start = Number(
        new URL(request.url).searchParams.get("startRecord") ?? "1",
      );
      return start === 1
        ? HttpResponse.json(pagedResponse(1, 45))
        : HttpResponse.error();
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "keyword", q: "物価" }),
    { wrapper: createWrapper() },
  );
  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(20);
  });

  result.current.fetchNextPage();
  await waitFor(() => {
    expect(result.current.nextPageError).not.toBeNull();
  });
  expect(result.current.error).toBeNull();
  expect(result.current.data?.items).toHaveLength(20);
});

it("[2501] 絞り込みの期間、院、会議名を、from、nameOfHouse、nameOfMeeting にして取得する", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 29) });
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
    }),
  );

  const { result } = renderHook(
    () =>
      useSpeechSearch(
        { kind: "keyword", q: "物価" },
        { period: "3months", house: "衆議院", meeting: "総務委員会" },
      ),
    { wrapper: createWrapper() },
  );
  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  vi.useRealTimers();
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: "物価",
    from: "2026-07-29",
    nameOfHouse: "衆議院",
    nameOfMeeting: "総務委員会",
    maximumRecords: "20",
    recordPacking: "json",
  });
});
