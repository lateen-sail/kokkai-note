import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";
import type { Meeting } from "@/types/kokkai";

import meetingSuccess from "../../fixtures/kokkai/meeting/success.json";

const ENDPOINT = "https://kokkai.example.test/api/meeting";
const MEETING_ID = "122204024X00720261106";

const renderMeeting = (queryClient = createQueryClient(), search = "") => {
  const router = createAppRouter({
    history: createMemoryHistory({
      initialEntries: [`/meetings/${MEETING_ID}${search}`],
    }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
};

// 1番目と4番目の発言に「物価」、2番目の発言に「年金」を入れた応答
const respondWithThemes = () => {
  const words = new Map([
    [1, "物価について伺います。"],
    [2, "年金について伺います。"],
    [4, "物価についてお答えします。"],
  ]);
  server.use(
    http.get(ENDPOINT, () =>
      HttpResponse.json({
        ...meetingSuccess,
        meetingRecord: meetingSuccess.meetingRecord.map((record) => ({
          ...record,
          speechRecord: record.speechRecord.map((speech) => ({
            ...speech,
            speech: words.get(speech.speechOrder) ?? "休憩します。",
          })),
        })),
      }),
    ),
  );
};

const findSpeeches = async () =>
  within(await screen.findByRole("list", { name: "発言" }))
    .getAllByRole("listitem")
    .filter((item) => item.dataset.role !== undefined);

it("[3001] 会議の日付、回次、号、院、会議名、発言数を表示する", async () => {
  renderMeeting();

  expect(
    await screen.findByRole("heading", {
      level: 1,
      name: "衆議院 議院運営委員会",
    }),
  ).toBeInTheDocument();
  expect(screen.getByText("2026-11-06")).toBeInTheDocument();
  expect(screen.getByText("第222回国会")).toBeInTheDocument();
  expect(screen.getByText("第7号")).toBeInTheDocument();
  expect(screen.getByText("発言 10 件")).toBeInTheDocument();
});

it("[3005] 会議録の原文を、新しいタブで開く", async () => {
  renderMeeting();

  const link = await screen.findByRole("link", { name: /^会議録の原文/ });
  expect(link).toHaveAttribute(
    "href",
    meetingSuccess.meetingRecord[0]?.meetingURL,
  );
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
});

it("[3001] 読み込み中は、読み込み中であることを伝える", async () => {
  server.use(
    http.get(ENDPOINT, async () => {
      await delay("infinite");
      return HttpResponse.json(meetingSuccess);
    }),
  );
  renderMeeting();

  expect(await screen.findByText("会議を読み込んでいます")).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { level: 1, name: "会議" }),
  ).toBeInTheDocument();
});

it("[3001] 発言がない会議では、表示できる発言がないことを表示する", async () => {
  server.use(
    http.get(ENDPOINT, () =>
      HttpResponse.json({
        ...meetingSuccess,
        meetingRecord: meetingSuccess.meetingRecord.map((record) => ({
          ...record,
          speechRecord: [],
        })),
      }),
    ),
  );
  renderMeeting();

  expect(
    await screen.findByText("表示できる発言はありません"),
  ).toBeInTheDocument();
});

it("[3001] 取得に失敗すると、取得失敗の表示を出す", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.error()));
  renderMeeting();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "会議を読み込めませんでした",
  );
});

it("[12004] 混雑のときは、1分ほど待つよう知らせる", async () => {
  server.use(http.get(ENDPOINT, () => new HttpResponse(null, { status: 503 })));
  renderMeeting();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "混み合っています。1分ほど待ってから、もう一度お試しください。",
  );
});

it("[3001] 保存した会議の取り直しに失敗すると、取得失敗の表示と保存した会議を両方出す", async () => {
  server.use(http.get(ENDPOINT, () => HttpResponse.error()));
  const stored: Meeting = {
    id: MEETING_ID,
    house: "参議院",
    name: "保存した委員会",
    session: 222,
    issue: "第1号",
    date: "2026-10-01",
    url: "https://kokkai.ndl.go.jp/txt/stored",
    speeches: [],
  };
  const queryClient = createQueryClient();
  queryClient.setQueryData(["meeting", MEETING_ID], stored, {
    updatedAt: Date.now() - 31 * 24 * 60 * 60 * 1000,
  });
  renderMeeting(queryClient);

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { level: 1, name: "参議院 保存した委員会" }),
  ).toBeInTheDocument();
});

it("[3101] テーマのチップを選ぶと、その語を含む発言だけを表示し、条件を URL に残す", async () => {
  respondWithThemes();
  const router = renderMeeting();
  expect(await findSpeeches()).toHaveLength(10);
  const chips = within(
    screen.getByRole("group", { name: "テーマの絞り込み" }),
  ).getAllByRole("button");
  expect(chips).toHaveLength(3);

  fireEvent.click(screen.getByRole("button", { name: "物価・賃金" }));

  await waitFor(async () => {
    expect(await findSpeeches()).toHaveLength(2);
  });
  for (const speech of await findSpeeches()) {
    expect(speech).toHaveTextContent("物価");
  }
  expect(router.state.location.search).toEqual({ theme: "prices" });
  expect(
    screen.getByText("発言 10 件のうち、物価・賃金 に関係する 2 件を表示中"),
  ).toBeInTheDocument();
  expect(screen.getByText("間の発言 2 件を省略")).toBeInTheDocument();
});

it("[3102] 「すべての発言」を選ぶと、全発言の表示に戻り、URL から消す", async () => {
  respondWithThemes();
  const router = renderMeeting(createQueryClient(), "?theme=prices");
  expect(await findSpeeches()).toHaveLength(2);

  fireEvent.click(screen.getByRole("button", { name: "すべての発言" }));

  await waitFor(async () => {
    expect(await findSpeeches()).toHaveLength(10);
  });
  expect(router.state.location.search).toEqual({});
  expect(screen.queryByText(/省略/)).toBeNull();
});

it("[3101] URL のテーマが知らない値や、発言のないテーマなら、全発言を表示する", async () => {
  for (const search of ["?theme=unknown", "?theme=disaster"]) {
    respondWithThemes();
    renderMeeting(createQueryClient(), search);
    expect(await findSpeeches()).toHaveLength(10);
    cleanup();
  }
});

it("[3101] 関係するテーマがない会議では、チップを出さない", async () => {
  renderMeeting();

  expect(await findSpeeches()).toHaveLength(10);
  expect(screen.queryByRole("group", { name: "テーマの絞り込み" })).toBeNull();
});
