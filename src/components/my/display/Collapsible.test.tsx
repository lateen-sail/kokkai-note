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

it("[2001] 5行を超える本文は、最初の5行に切って「続きを読む」を表示する", () => {
  stubHeights({ contentLines: 8 });
  render(<Collapsible lines={LINES}>長い本文</Collapsible>);

  const button = screen.getByRole("button", { name: "続きを読む" });
  expect(button).toHaveAttribute("aria-expanded", "false");
  const content = screen.getByText("長い本文").parentElement;
  expect(content).toHaveClass("line-clamp-(--lines)");
  expect(content?.style.getPropertyValue("--lines")).toBe(String(LINES));
  expect(button).toHaveAttribute("aria-controls", content?.id);
});

it("[2001] 5行以内の本文は、切らずに出し「続きを読む」を表示しない", () => {
  stubHeights({ contentLines: 3 });
  render(<Collapsible lines={LINES}>短い本文</Collapsible>);

  expect(screen.getByText("短い本文")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "続きを読む" })).toBeNull();
});

it("[2002] 「続きを読む」を押すと全文を表示し、ボタンを消して本文にフォーカスを移す", () => {
  stubHeights({ contentLines: 8 });
  render(<Collapsible lines={LINES}>長い本文</Collapsible>);

  fireEvent.click(screen.getByRole("button", { name: "続きを読む" }));

  const content = screen.getByText("長い本文").parentElement;
  expect(content).not.toHaveClass("line-clamp-(--lines)");
  expect(screen.queryByRole("button", { name: "続きを読む" })).toBeNull();
  expect(content).toHaveFocus();
});

const renderWithTrailing = () =>
  render(
    <Collapsible lines={LINES} trailing={<a href="/source">原文</a>}>
      本文
    </Collapsible>,
  );

it("[11703] 5行以内の本文では、渡した要素を、離れない文字でつないで文末に続ける", () => {
  stubHeights({ contentLines: 3 });
  const { container } = renderWithTrailing();

  const link = screen.getByRole("link", { name: "原文" });
  expect(container.querySelector("p")).toContainElement(link);
  // U+2060（WORD JOINER）は幅を持たず、前後での改行だけを禁じる
  expect(container.querySelector("p")?.textContent).toBe("本文\u2060原文");
});

it("[11704] 5行を超える本文では、渡した要素を「続きを読む」の横に出し、開くと文末に移す", () => {
  stubHeights({ contentLines: 8 });
  const { container } = renderWithTrailing();

  const button = screen.getByRole("button", { name: "続きを読む" });
  const link = screen.getByRole("link", { name: "原文" });
  expect(button.parentElement).toContainElement(link);
  expect(container.querySelector("p")).not.toContainElement(link);

  fireEvent.click(button);

  expect(container.querySelector("p")).toContainElement(
    screen.getByRole("link", { name: "原文" }),
  );
});
