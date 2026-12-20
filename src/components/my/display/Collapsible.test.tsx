import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { Collapsible } from "./Collapsible";

const LINE_HEIGHT_PX = 20;
const LINES = 5;

// jsdom はレイアウトを計算しないため、本文の高さと見えている高さを決めて渡す
function stubHeights({ contentLines }: { contentLines: number }) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
    contentLines * LINE_HEIGHT_PX,
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
    Math.min(contentLines, LINES) * LINE_HEIGHT_PX,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

it("[13501] 5行を超える本文は、最初の5行に切って「続きを見る」を表示する", () => {
  stubHeights({ contentLines: 8 });
  render(<Collapsible lines={LINES}>長い本文</Collapsible>);

  const button = screen.getByRole("button", { name: "続きを見る" });
  expect(button).toHaveAttribute("aria-expanded", "false");
  const content = screen.getByText("長い本文");
  expect(content).toHaveClass("line-clamp-(--lines)");
  expect(content.style.getPropertyValue("--lines")).toBe(String(LINES));
  expect(button).toHaveAttribute("aria-controls", content.id);
});

it("[13501] 5行以内の本文は、切らずに出し「続きを見る」を表示しない", () => {
  stubHeights({ contentLines: 3 });
  render(<Collapsible lines={LINES}>短い本文</Collapsible>);

  expect(screen.getByText("短い本文")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "続きを見る" })).toBeNull();
});

it("[13502] 「続きを見る」を押すと全文を表示し、ボタンを消して本文にフォーカスを移す", () => {
  stubHeights({ contentLines: 8 });
  render(<Collapsible lines={LINES}>長い本文</Collapsible>);

  fireEvent.click(screen.getByRole("button", { name: "続きを見る" }));

  const content = screen.getByText("長い本文");
  expect(content).not.toHaveClass("line-clamp-(--lines)");
  expect(screen.queryByRole("button", { name: "続きを見る" })).toBeNull();
  expect(content).toHaveFocus();
});
