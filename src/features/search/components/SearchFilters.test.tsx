import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { SearchFilters } from "@/features/search/components/SearchFilters";
import { DEFAULT_FILTER } from "@/lib/searchParams";

it("[2501] 「絞り込み」を開くと、期間、院、会議名を指定できる", () => {
  render(<SearchFilters value={DEFAULT_FILTER} onChange={vi.fn()} />);

  const summary = screen.getByText("絞り込み（期間、院、会議名）");
  const details = summary.closest("details");
  expect(details).not.toHaveAttribute("open");
  fireEvent.click(summary);

  const period = screen.getByRole("combobox", { name: "期間" });
  expect(
    [...period.querySelectorAll("option")].map((option) => option.textContent),
  ).toEqual(["すべて", "直近3か月", "直近1年"]);
  const house = screen.getByRole("combobox", { name: "院" });
  expect(
    [...house.querySelectorAll("option")].map((option) => option.textContent),
  ).toEqual(["すべて", "衆議院", "参議院"]);
  expect(screen.getByRole("searchbox", { name: "会議名" })).toHaveAttribute(
    "placeholder",
    "例：予算委員会",
  );
});

it("[2501] 期間と院は、選ぶとすぐに条件を変える", () => {
  const onChange = vi.fn();
  render(<SearchFilters value={DEFAULT_FILTER} onChange={onChange} />);

  fireEvent.change(screen.getByRole("combobox", { name: "期間" }), {
    target: { value: "3months" },
  });
  expect(onChange).toHaveBeenLastCalledWith({
    ...DEFAULT_FILTER,
    period: "3months",
  });

  fireEvent.change(screen.getByRole("combobox", { name: "院" }), {
    target: { value: "参議院" },
  });
  expect(onChange).toHaveBeenLastCalledWith({
    ...DEFAULT_FILTER,
    house: "参議院",
  });
});

it("[2501] 会議名は、Enter で確定したときに条件を変える", () => {
  const onChange = vi.fn();
  render(<SearchFilters value={DEFAULT_FILTER} onChange={onChange} />);

  const meeting = screen.getByRole("searchbox", { name: "会議名" });
  fireEvent.change(meeting, { target: { value: "総務委員会" } });
  expect(onChange).not.toHaveBeenCalled();

  fireEvent.submit(meeting);
  expect(onChange).toHaveBeenLastCalledWith({
    ...DEFAULT_FILTER,
    meeting: "総務委員会",
  });
});

it("[2502] 条件が付いているときは、開いた状態で出し、選んだ値を表示する", () => {
  render(
    <SearchFilters
      value={{ period: "1year", house: "衆議院", meeting: "総務委員会" }}
      onChange={vi.fn()}
    />,
  );

  expect(
    screen.getByText("絞り込み（期間、院、会議名）").closest("details"),
  ).toHaveAttribute("open");
  expect(screen.getByRole("combobox", { name: "期間" })).toHaveValue("1year");
  expect(screen.getByRole("combobox", { name: "院" })).toHaveValue("衆議院");
  expect(screen.getByRole("searchbox", { name: "会議名" })).toHaveValue(
    "総務委員会",
  );
});
