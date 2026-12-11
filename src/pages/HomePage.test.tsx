import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";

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

  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  expect(screen.queryByText(/最新の会議/)).toBeNull();
});
