import { describe, expect, it, vi } from "vitest";

import { KOKKAI_ENDPOINTS } from "@/mocks/handlers";
import {
  handleUnhandledFrame,
  UnhandledApiRequestError,
} from "@/mocks/handleUnhandledFrame";

type UnhandledFrameArgs = Parameters<typeof handleUnhandledFrame>[0];

const createArgs = (url: string): UnhandledFrameArgs =>
  ({
    frame: { protocol: "http", data: { request: new Request(url) } },
    defaults: { warn: vi.fn(), error: vi.fn() },
  }) as unknown as UnhandledFrameArgs;

describe("handleUnhandledFrame", () => {
  it("[5801] 画面そのものの読み込みは、エラーにせずそのまま通す", () => {
    const args = createArgs(`${location.origin}/kokkai-note/`);

    expect(() => handleUnhandledFrame(args)).not.toThrow();
    expect(args.defaults.error).not.toHaveBeenCalled();
  });

  it("[5802] ハンドラーのない国会会議録APIへのリクエストは、エラーにする", () => {
    const args = createArgs(`${KOKKAI_ENDPOINTS.speech}/unknown`);

    expect(() => handleUnhandledFrame(args)).toThrow(UnhandledApiRequestError);
    expect(args.defaults.error).toHaveBeenCalledOnce();
  });
});
