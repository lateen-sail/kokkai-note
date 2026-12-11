import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";

import { createQueryClient } from "@/lib/queryClient";

type WrapperOptions = { route?: string; queryClient?: QueryClient };

// テストごとに取得の結果を持ち越さないよう、呼ぶたびに QueryClient を作る。
// Link や getRouteApi を使う部品も描けるよう、メモリーの履歴のルーターで包む
export function createWrapper({
  route = "/",
  queryClient = createQueryClient(),
}: WrapperOptions = {}) {
  let current: ReactNode = null;
  const router = createRouter({
    routeTree: createRootRoute({ component: () => current }),
    history: createMemoryHistory({ initialEntries: [route] }),
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    current = children;
    return (
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    );
  };
}

export function renderWithProviders(
  ui: ReactElement,
  { route, queryClient, ...options }: WrapperOptions & RenderOptions = {},
) {
  return render(ui, {
    wrapper: createWrapper({ route, queryClient }),
    ...options,
  });
}
