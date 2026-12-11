import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { useMeeting } from "@/features/meeting/hooks/useMeeting";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

import meetingSuccess from "../../../../fixtures/kokkai/meeting/success.json";

const ENDPOINT = "https://kokkai.example.test/api/meeting";
const MEETING_ID = "122204024X00720261106";

const renderMeeting = () =>
  renderHook(() => useMeeting(MEETING_ID), { wrapper: createWrapper() });

it("[3001] 会議の ID で1回だけ取得し、会議の情報と順番どおりの発言を返す", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(meetingSuccess);
    }),
  );

  const { result } = renderMeeting();

  await waitFor(() => {
    expect(result.current.meeting).toMatchObject({
      house: "衆議院",
      name: "議院運営委員会",
      session: 222,
      issue: "第7号",
      date: "2026-11-06",
    });
  });
  expect(result.current.meeting?.speeches.map(({ order }) => order)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  ]);
  expect(requests).toHaveLength(1);
  expect(requests[0]?.searchParams.get("issueID")).toBe(MEETING_ID);
});

it("[3001] 取得に失敗すると isError を返し、取り直すと会議を返す", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.error()));
  const { result } = renderMeeting();
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });

  server.use(http.get(ENDPOINT, () => HttpResponse.json(meetingSuccess)));
  result.current.retry();

  await waitFor(() => {
    expect(result.current.meeting).toBeDefined();
  });
  expect(result.current.isError).toBe(false);
});
