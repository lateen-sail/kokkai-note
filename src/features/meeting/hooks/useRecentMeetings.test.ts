import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";

import { useRecentMeetings } from "@/features/meeting/hooks/useRecentMeetings";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

import meetingListSuccess from "../../../../fixtures/kokkai/meeting-list/success.json";

const ENDPOINT = "https://kokkai.example.test/api/meeting_list";

const [firstRecord] = meetingListSuccess.meetingRecord;
if (firstRecord === undefined) throw new Error("見本の会議がない");

const toRecord = (issueID: string, date: string) => ({
  ...firstRecord,
  issueID,
  date,
});

const toResponse = (
  meetingRecord: ReturnType<typeof toRecord>[],
  nextRecordPosition: number | null = null,
) => ({ ...meetingListSuccess, nextRecordPosition, meetingRecord });

const renderRecentMeetings = () =>
  renderHook(() => useRecentMeetings(), { wrapper: createWrapper() });

afterEach(() => {
  vi.useRealTimers();
});

it("[2601] 直近30日の会議を取得し、開催日の新しい順に並べる", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 29, 0, 30) });
  const requests: URL[] = [];
  server.use(
    http.get(ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      // API は会議名の順に返すため、開催日は並んでいない
      return HttpResponse.json(
        toResponse([
          toRecord("a", "2026-10-20"),
          toRecord("b", "2026-10-28"),
          toRecord("c", "2026-10-20"),
          toRecord("d", "2026-10-22"),
        ]),
      );
    }),
  );

  const { result } = renderRecentMeetings();

  await waitFor(() => {
    expect(result.current.meetings?.map(({ id }) => id)).toEqual([
      "b",
      "d",
      "a",
      "c",
    ]);
  });
  expect(requests).toHaveLength(1);
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    from: "2026-09-29",
    maximumRecords: "100",
    recordPacking: "json",
  });
});

it("[2601] 100件を超えると、続きも取得してから並べる", async () => {
  server.use(
    http.get(ENDPOINT, ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get("startRecord") === "101"
          ? toResponse([toRecord("newer", "2026-10-28")])
          : toResponse([toRecord("older", "2026-10-20")], 101),
      ),
    ),
  );

  const { result } = renderRecentMeetings();

  await waitFor(() => {
    expect(result.current.meetings?.map(({ id }) => id)).toEqual([
      "newer",
      "older",
    ]);
  });
});

it("[2601] 続きの位置が進まない応答では、取得を繰り返さない", async () => {
  let requestCount = 0;
  server.use(
    http.get(ENDPOINT, () => {
      requestCount++;
      return HttpResponse.json(
        toResponse([toRecord("same", "2026-10-20")], 101),
      );
    }),
  );

  const { result } = renderRecentMeetings();

  await waitFor(() => {
    expect(result.current.meetings).toHaveLength(1);
  });
  expect(requestCount).toBe(2);
});

it("[2601] 取得に失敗すると isError を返し、取り直すと会議を返す", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.error()));
  const { result } = renderRecentMeetings();
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });

  server.use(
    http.get(ENDPOINT, () =>
      HttpResponse.json(toResponse([toRecord("a", "2026-10-20")])),
    ),
  );
  result.current.retry();

  await waitFor(() => {
    expect(result.current.meetings).toHaveLength(1);
  });
  expect(result.current.isError).toBe(false);
});
