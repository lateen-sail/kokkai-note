import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { Attribution } from "./Attribution";

it("[1801] 会議録の出典を、国立国会図書館の名前と一緒に表示する", () => {
  render(<Attribution />);

  expect(
    screen.getByText("出典：国立国会図書館『国会会議録検索システム』"),
  ).toBeInTheDocument();
});
