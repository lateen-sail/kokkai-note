import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { DAILY_ENDPOINTS, KOKKAI_API_BASE } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";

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
  server.use(http.get(DAILY_ENDPOINTS.meetings, () => HttpResponse.error()));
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
  server.use(http.get(DAILY_ENDPOINTS.themeCounts, () => HttpResponse.error()));
  renderHome();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "発言数を読み込めませんでした",
  );
  const list = screen.getByRole("list", { name: "テーマの付箋" });
  expect(within(list).getAllByRole("link")).toHaveLength(10);
});

it("[11901][11902] 発言数、新しい発言、最近の会議、最新の開催日を、国会会議録APIに送らずに表示する", async () => {
  const apiRequests: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.url.startsWith(KOKKAI_API_BASE)) apiRequests.push(request.url);
  };
  server.events.on("request:start", onRequest);
  renderHome();

  expect(await screen.findAllByText("144,750")).toHaveLength(10);
  expect(await screen.findAllByRole("article")).toHaveLength(3);
  expect(
    await screen.findByRole("link", { name: /衆議院 議院運営委員会 第7号/ }),
  ).toBeInTheDocument();
  expect(screen.getByText("2026-11-06")).toBeInTheDocument();
  expect(apiRequests).toEqual([]);
  server.events.removeListener("request:start", onRequest);
});

it.each([
  ["発言数", DAILY_ENDPOINTS.themeCounts],
  ["新しい発言", DAILY_ENDPOINTS.speeches],
  ["会議", DAILY_ENDPOINTS.meetings],
])(
  "[11905] %s のファイルだけが読めないと、その部分だけに取得失敗の表示を出し、再読み込みで戻る",
  async (subject, endpoint) => {
    server.use(
      http.get(endpoint, () => HttpResponse.text("<!doctype html>"), {
        once: true,
      }),
    );
    renderHome();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      `${subject}を読み込めませんでした`,
    );
    expect(screen.getAllByRole("alert")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "再読み込みする" }));

    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
    expect(await screen.findAllByRole("article")).toHaveLength(3);
    expect(await screen.findAllByText("144,750")).toHaveLength(10);
    expect(screen.getByText("2026-11-06")).toBeInTheDocument();
  },
);
