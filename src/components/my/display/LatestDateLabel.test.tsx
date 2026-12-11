import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { LatestDateLabel } from "@/components/my/display/LatestDateLabel";

it("[2801] 最新の開催日を、開催日だと分かる文で表示する", () => {
  const { container } = render(<LatestDateLabel date="2026-11-06" />);

  expect(container).toHaveTextContent("最新の会議 2026-11-06 開催");
  expect(screen.getByText("2026-11-06")).toHaveAttribute(
    "datetime",
    "2026-11-06",
  );
});

it("[2801] 開催日が分からない間は、ラベルを出さない", () => {
  const { container } = render(<LatestDateLabel />);

  expect(container).toHaveTextContent("");
});
