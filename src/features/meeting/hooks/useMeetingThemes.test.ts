import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";

import { useMeetingThemes } from "@/features/meeting/hooks/useMeetingThemes";
import { THEME_WORDS } from "@/features/meeting/utils/meetingThemes";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

import meetingListSuccess from "../../../../fixtures/kokkai/meeting-list/success.json";

const ENDPOINT = "https://kokkai.example.test/api/meeting_list";

const [firstRecord] = meetingListSuccess.meetingRecord;
if (firstRecord === undefined) throw new Error("見本の会議がない");

// 語ごとに、その語を含む会議を返す
const toResponse = (issueIDs: string[]) =>
  HttpResponse.json({
    ...meetingListSuccess,
    nextRecordPosition: null,
    meetingRecord: issueIDs.map((issueID) => ({ ...firstRecord, issueID })),
  });

const MEETINGS_BY_WORD: Partial<Record<string, string[]>> = {
  物価: ["a"],
  年金: ["a", "b"],
  外交: ["b"],
};

const respondByWord = (requests: URL[] = []) =>
  http.get(ENDPOINT, ({ request }) => {
    const url = new URL(request.url);
    requests.push(url);
    return toResponse(
      MEETINGS_BY_WORD[url.searchParams.get("any") ?? ""] ?? [],
    );
  });

afterEach(() => {
  vi.useRealTimers();
});

it("[2901] テーマ名の語ごとに、直近60日の語を含む会議を取り、会議ごとのテーマを返す", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 29, 0, 30) });
  const requests: URL[] = [];
  server.use(respondByWord(requests));

  const { result } = renderHook(() => useMeetingThemes(), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(result.current.themesByMeeting).toEqual({
    a: ["prices", "pension"],
    b: ["pension", "diplomacy"],
  });
  expect(result.current.isError).toBe(false);
  expect(requests.map((url) => url.searchParams.get("any"))).toEqual(
    THEME_WORDS,
  );
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: "物価",
    from: "2026-08-30",
    maximumRecords: "100",
    recordPacking: "json",
  });
});

it("[2901] 100件を超える語は、続きも取る", async () => {
  const starts: (string | null)[] = [];
  server.use(
    http.get(ENDPOINT, ({ request }) => {
      const url = new URL(request.url);
      if (url.searchParams.get("any") !== "物価") return toResponse([]);
      const start = url.searchParams.get("startRecord");
      starts.push(start);
      return HttpResponse.json({
        ...meetingListSuccess,
        nextRecordPosition: start === null ? 101 : null,
        meetingRecord: [{ ...firstRecord, issueID: start ?? "first" }],
      });
    }),
  );

  const { result } = renderHook(() => useMeetingThemes(), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(starts).toEqual([null, "101"]);
  expect(result.current.themesByMeeting).toEqual({
    first: ["prices"],
    "101": ["prices"],
  });
});

it("[2902] 同じ日にもう一度開いても、取得し直さず保存した判定を使う", async () => {
  const requests: URL[] = [];
  server.use(respondByWord(requests));
  const wrapper = createWrapper();

  const first = renderHook(() => useMeetingThemes(), { wrapper });
  await waitFor(() => {
    expect(first.result.current.isPending).toBe(false);
  });
  first.unmount();
  const second = renderHook(() => useMeetingThemes(), { wrapper });

  expect(second.result.current.isPending).toBe(false);
  expect(second.result.current.themesByMeeting.b).toEqual([
    "pension",
    "diplomacy",
  ]);
  expect(requests).toHaveLength(THEME_WORDS.length);
});

it("[2903] 取得に失敗した語があれば isError を返し、retry でその語だけを取り直す", async () => {
  server.use(
    http.get(ENDPOINT, ({ request }) =>
      new URL(request.url).searchParams.get("any") === "外交"
        ? HttpResponse.error()
        : toResponse(
            MEETINGS_BY_WORD[
              new URL(request.url).searchParams.get("any") ?? ""
            ] ?? [],
          ),
    ),
  );
  const { result } = renderHook(() => useMeetingThemes(), {
    wrapper: createWrapper(),
  });
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  expect(result.current.isPending).toBe(false);
  expect(result.current.themesByMeeting.b).toEqual(["pension"]);

  const words: (string | null)[] = [];
  server.use(
    http.get(ENDPOINT, ({ request }) => {
      words.push(new URL(request.url).searchParams.get("any"));
      return toResponse(["b"]);
    }),
  );
  result.current.retry();

  await waitFor(() => {
    expect(result.current.themesByMeeting.b).toEqual(["pension", "diplomacy"]);
  });
  expect(result.current.isError).toBe(false);
  expect(words).toEqual(["外交"]);
});
