import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";

import speechSuccess from "../../fixtures/kokkai/speech/success.json";

const API_BASE = "https://kokkai.example.test/api";

const renderHome = () => {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider
        router={createAppRouter({
          history: createMemoryHistory({ initialEntries: ["/"] }),
        })}
      />
    </QueryClientProvider>,
  );
};

it("[2802] 会議録の最新の開催日を表示する", async () => {
  renderHome();

  // 見本は会議名の順のため、先頭ではなく、いちばん新しい開催日を出す
  expect(await screen.findByText("2026-11-06")).toBeInTheDocument();
});

it("[2802] 会議の一覧の取得に失敗しても、新しい発言は表示する", async () => {
  server.use(http.get(`${API_BASE}/meeting_list`, () => HttpResponse.error()));
  renderHome();

  expect(await screen.findAllByRole("article")).toHaveLength(3);
  expect(screen.queryByText(/最新の会議/)).toBeNull();
});

it("[3201] 10のテーマを、直近3か月の発言数付きの付箋で表示する", async () => {
  renderHome();

  const list = await screen.findByRole("list", { name: "テーマの付箋" });
  const links = await within(list).findAllByRole("link", {
    name: /144,750 件$/,
  });
  expect(links).toHaveLength(10);
});

it("[3201] 発言数の取得に失敗しても、付箋は選べて、取得失敗の表示を出す", async () => {
  server.use(
    http.get(`${API_BASE}/speech`, ({ request }) =>
      new URL(request.url).searchParams.has("from")
        ? HttpResponse.error()
        : HttpResponse.json(speechSuccess),
    ),
  );
  renderHome();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "発言数を読み込めませんでした",
  );
  const list = screen.getByRole("list", { name: "テーマの付箋" });
  expect(within(list).getAllByRole("link")).toHaveLength(10);
});
