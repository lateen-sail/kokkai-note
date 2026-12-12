import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

const renderMeetings = (
  queryClient = createQueryClient(),
  url = "/meetings",
) => {
  const router = createAppRouter({
    history: createMemoryHistory({ initialEntries: [url] }),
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
  queryClient.setQueryData(["recentMeetings", { days: 60 }], [STORED_MEETING], {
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
    await screen.findByRole("heading", {
      level: 1,
      name: "衆議院 議院運営委員会",
    }),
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

it("[2701] チップを選ぶと一覧を絞り込み、条件を URL に残す。すべてを選ぶと URL から消す", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.json(success)));
  const router = renderMeetings();
  expect(await screen.findAllByRole("heading", { level: 2 })).toHaveLength(3);

  fireEvent.click(screen.getByRole("button", { name: "参議院" }));

  await waitFor(() => {
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });
  expect(screen.getByText("1 件の会議")).toBeInTheDocument();
  expect(router.state.location.search).toEqual({ filter: "参議院" });

  fireEvent.click(screen.getByRole("button", { name: "すべて" }));

  await waitFor(() => {
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(3);
  });
  expect(router.state.location.search).toEqual({});
});

it("[2701] URL の条件で、初めから絞り込む", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.json(success)));
  renderMeetings(createQueryClient(), "/meetings?filter=衆議院");

  expect(await screen.findAllByRole("heading", { level: 2 })).toHaveLength(2);
  expect(screen.getByRole("button", { name: "衆議院" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("[2701] URL の条件が知らない値なら、すべてを表示する", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.json(success)));
  renderMeetings(createQueryClient(), "/meetings?filter=unknown");

  expect(await screen.findAllByRole("heading", { level: 2 })).toHaveLength(3);
  expect(screen.getByRole("button", { name: "すべて" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("[2701] 条件に合う会議がないと、条件を変えるよう伝える", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.json(success)));
  renderMeetings(createQueryClient(), "/meetings?filter=plenary");

  expect(
    await screen.findByText("条件に合う会議はありません"),
  ).toBeInTheDocument();
  expect(screen.getByText("絞り込みを変えてください")).toBeInTheDocument();
});

it("[2801] 会議録の最新の開催日を、絞り込みにかかわらず表示する", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.json(success)));
  renderMeetings(createQueryClient(), "/meetings?filter=参議院");

  expect(await screen.findByText("2026-11-06")).toBeInTheDocument();
});

it("[2801] 会議が0件のときは、最新の開催日を出さない", async () => {
  server.use(
    http.get(ENDPOINT, () =>
      HttpResponse.json({ numberOfRecords: 0, nextRecordPosition: null }),
    ),
  );
  renderMeetings();

  await screen.findByText("表示できる会議はありません");
  expect(screen.queryByText(/最新の会議/)).toBeNull();
});

it("[2903] 会議の行に、テーマのタグを表示し、判定中はそれを伝える", async () => {
  server.use(
    http.get(ENDPOINT, async ({ request }) => {
      // テーマの判定の取得だけを遅らせ、判定中の表示を確かめる
      if (new URL(request.url).searchParams.has("any")) await delay(50);
      return HttpResponse.json(success);
    }),
  );
  renderMeetings();

  expect(
    await screen.findByText("会議のテーマを読み込んでいます"),
  ).toBeInTheDocument();
  const link = await screen.findByRole("link", {
    name: /衆議院 議院運営委員会 第7号 物価・賃金 子育て 奨学金・教育 ほか 7/,
  });
  expect(link).toBeInTheDocument();
  expect(screen.queryByText("会議のテーマを読み込んでいます")).toBeNull();
});

it("[2903] テーマの判定の取得に失敗すると、会議の一覧と取得失敗の表示を両方出す", async () => {
  server.use(
    http.get(ENDPOINT, ({ request }) =>
      new URL(request.url).searchParams.has("any")
        ? HttpResponse.error()
        : HttpResponse.json(success),
    ),
  );
  renderMeetings();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "会議のテーマを読み込めませんでした",
  );
  expect(
    screen.getByRole("link", { name: /衆議院 議院運営委員会 第7号/ }),
  ).toBeInTheDocument();
});
