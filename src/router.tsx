import { createRouter, type RouterHistory } from "@tanstack/react-router";

import { routeTree } from "./routeTree.gen";

type AppRouterOptions = { history?: RouterHistory };

// 単体テストではメモリーの履歴を渡す。省くとブラウザの履歴を使う
export function createAppRouter({ history }: AppRouterOptions = {}) {
  return createRouter({
    routeTree,
    history,
    // /kokkai-note の下で配信する（NFR-006）
    basepath: import.meta.env.BASE_URL,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
