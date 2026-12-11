import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";
import type { Meeting } from "@/types/kokkai";

import meetingSuccess from "../../fixtures/kokkai/meeting/success.json";

const ENDPOINT = "https://kokkai.example.test/api/meeting";
const MEETING_ID = "122204024X00720261106";

const renderMeeting = (queryClient = createQueryClient()) => {
  const router = createAppRouter({
    history: createMemoryHistory({
      initialEntries: [`/meetings/${MEETING_ID}`],
    }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
};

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
