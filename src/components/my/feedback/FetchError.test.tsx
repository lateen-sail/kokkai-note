import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FetchError } from "./FetchError";

describe("FetchError", () => {
  it("[1802] 何が読み込めなかったかと、どうすればよいかを、再読み込みのボタンと一緒に知らせる", () => {
    render(<FetchError subject="新しい発言" onRetry={() => {}} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "新しい発言を読み込めませんでした。時間をおいて、もう一度お試しください。",
    );
    expect(
      screen.getByRole("button", { name: "再読み込みする" }),
    ).toBeInTheDocument();
  });

  it("[12004] 混雑のときは、1分ほど待つよう知らせる", () => {
    render(<FetchError subject="発言" reason="busy" onRetry={() => {}} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      /^混み合っています。1分ほど待ってから、もう一度お試しください。/,
    );
    expect(
      screen.getByRole("button", { name: "再読み込みする" }),
    ).toBeInTheDocument();
  });

  it("[1803] 再読み込みのボタンを押すと、onRetry を呼ぶ", () => {
    const onRetry = vi.fn();
    render(<FetchError subject="新しい発言" onRetry={onRetry} />);

    fireEvent.click(screen.getByRole("button", { name: "再読み込みする" }));

    expect(onRetry).toHaveBeenCalledOnce();
  });
});
