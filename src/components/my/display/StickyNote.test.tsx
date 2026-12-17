import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { StickyNote } from "./StickyNote";

it("[11712] 付箋は少し傾け、動きを減らす設定では傾けない", () => {
  render(<StickyNote>付箋の文</StickyNote>);

  expect(screen.getByText("付箋の文")).toHaveClass(
    "-rotate-1",
    "motion-reduce:rotate-0",
  );
});
