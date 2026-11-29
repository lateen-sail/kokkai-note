import type { UnhandledFrameHandle } from "msw";

import { KOKKAI_API_BASE } from "@/mocks/handlers";

type UnhandledFrameCallback = Extract<
  UnhandledFrameHandle,
  (...args: never[]) => unknown
>;

export class UnhandledApiRequestError extends Error {
  readonly kind = "unhandledApiRequest";

  constructor(url: string) {
    super(`モックのハンドラーがない国会会議録APIへのリクエスト：${url}`);
    this.name = "UnhandledApiRequestError";
  }
}

const getRequestUrl = (data: unknown): string | null =>
  data instanceof Object && "request" in data && data.request instanceof Request
    ? data.request.url
    : null;

// "error" の指定では、再読み込みのときの画面そのものの読み込みまでエラーになる。
// ハンドラーの漏れに気づけるよう、国会会議録APIへのリクエストだけをエラーにする
export const handleUnhandledFrame: UnhandledFrameCallback = ({
  frame,
  defaults,
}) => {
  const url = getRequestUrl(frame.data);
  if (url === null || !url.startsWith(KOKKAI_API_BASE)) return;

  defaults.error();
  throw new UnhandledApiRequestError(url);
};
