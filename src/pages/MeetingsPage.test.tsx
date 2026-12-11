import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";
import type { MeetingSummary } from "@/types/kokkai";

import meetingListSuccess from "../../fixtures/kokkai/meeting-list/success.json";

const ENDPOINT = "https://kokkai.example.test/api/meeting_list";

const success = { ...meetingListSuccess, nextRecordPosition: null };

const STORED_MEETING: MeetingSummary = {
  id: "stored-1",
  house: "衆議院",
  name: "保存した委員会",
  issue: "第1号",
  date: "2026-10-01",
  url: "https://kokkai.ndl.go.jp/txt/stored-1",
  speechCount: 3,
};

const renderMeetings = (queryClient = createQueryClient()) => {
  const router = createAppRouter({
    history: createMemoryHistory({ initialEntries: ["/meetings"] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
};

// 1日を過ぎた、保存から復元した会議を持つ QueryClient
const createStaleQueryClient = () => {
  const queryClient = createQueryClient();
  queryClient.setQueryData(["recentMeetings"], [STORED_MEETING], {
    updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
  });
  return queryClient;
};

it("[2601] 会議を、開催日ごとにまとめて新しい順に表示する", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.json(success)));
  renderMeetings();

  expect(
    (await screen.findAllByRole("heading", { level: 2 })).map(
      (heading) => heading.textContent,
    ),
  ).toEqual(["11/06 金曜日", "10/30 金曜日", "10/28 水曜日"]);
});

it("[2602] 会議を選ぶと、会議の画面へ移る", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.json(success)));
  const router = renderMeetings();

  fireEvent.click(
    await screen.findByRole("link", { name: /衆議院 議院運営委員会 第7号/ }),
  );

  expect(
    await screen.findByRole("heading", { level: 1, name: "会議" }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(
    "/meetings/122204024X00720261106",
  );
});

it("[2601] 読み込み中は、読み込み中であることを伝える", async () => {
  server.use(
    http.get(ENDPOINT, async () => {
      await delay("infinite");
      return HttpResponse.json(success);
    }),
  );
  renderMeetings();

  expect(await screen.findByText("会議を読み込んでいます")).toBeInTheDocument();
});

it("[2601] 会議が0件のときは、表示できる会議がないことを表示する", async () => {
  server.use(
    http.get(ENDPOINT, () =>
      HttpResponse.json({ numberOfRecords: 0, nextRecordPosition: null }),
    ),
  );
  renderMeetings();

  expect(
    await screen.findByText("表示できる会議はありません"),
  ).toBeInTheDocument();
});

it("[2601] 取得に失敗すると、取得失敗の表示を出す", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.error()));
  renderMeetings();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "会議を読み込めませんでした",
  );
  expect(screen.queryByText("表示できる会議はありません")).toBeNull();
});

it("[2601] 保存した会議の取り直しに失敗すると、取得失敗の表示と保存した会議を両方出す", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.error()));
  renderMeetings(createStaleQueryClient());

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /保存した委員会/ }),
  ).toBeInTheDocument();
});
