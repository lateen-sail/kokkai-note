import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";

import { createAppRouter } from "./router";

const renderAt = (url: string) => {
  const router = createAppRouter({
    history: createMemoryHistory({ initialEntries: [url] }),
  });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
};

for (const { url, heading } of [
  { url: "/", heading: "どのテーマから読む？" },
  // 検索語があると、検索語を見出しにする（#22）
  { url: "/search?q=物価", heading: "物価" },
  { url: "/meetings", heading: "最近の会議" },
  {
    url: "/meetings/122204024X00720261106",
    heading: "衆議院 議院運営委員会",
  },
  { url: "/about", heading: "このアプリについて" },
]) {
  it(`[1501] ${url} で、${heading}の画面を表示する`, async () => {
    renderAt(url);

    expect(
      await screen.findByRole("heading", { level: 1, name: heading }),
    ).toBeInTheDocument();
  });
}

it("[1501] 会議のURLの会議のIDを、ルートのパラメータで受け取る", async () => {
  const router = renderAt("/meetings/122204024X00720261106");

  await screen.findByRole("heading", {
    level: 1,
    name: "衆議院 議院運営委員会",
  });
  expect(router.state.matches.at(-1)?.params).toEqual({
    meetingId: "122204024X00720261106",
  });
});

it("[1501] 検索結果のURLの検索の条件を、ルートの検索の条件で受け取る", async () => {
  const router = renderAt("/search?theme=prices&q=物価&speaker=山田");

  // テーマがあると、テーマ名を見出しにする（#21）
  await screen.findByRole("heading", { level: 1, name: "物価・賃金" });
  expect(router.state.location.search).toEqual({
    theme: "prices",
    q: "物価",
    speaker: "山田",
  });
});

it("[1503] 知らないURLでは、見つからない画面を表示する", async () => {
  renderAt("/no-such-page");

  expect(
    await screen.findByRole("heading", {
      level: 1,
      name: "ページが見つかりません",
    }),
  ).toBeInTheDocument();
});
