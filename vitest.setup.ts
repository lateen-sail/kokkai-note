import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";

import { server } from "./src/mocks/server";

// 順番待ちの間隔は、テストごとに3秒の待ちが積み重なるため素通りさせる。順番待ちのテストでは本物に戻す
vi.mock("./src/lib/requestQueue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./src/lib/requestQueue")>()),
  createRequestQueue: () => ({
    enqueue: <T>(task: () => Promise<T>): Promise<T> => task(),
  }),
}));

// jsdom には ResizeObserver がないため、何もしない代わりを置く。高さで振る舞いが変わる部品のテストでは、高さを決めて渡す
class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", NoopResizeObserver);

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
