import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { SearchFilters } from "@/features/search/components/SearchFilters";
import { DEFAULT_FILTER } from "@/lib/searchParams";

it("[13101] 期間の欄がなく、院と会議名の2つの欄を指定できる", () => {
  render(<SearchFilters value={DEFAULT_FILTER} onChange={vi.fn()} />);

  expect(screen.queryByRole("combobox", { name: "期間" })).toBeNull();
  expect(screen.getAllByRole("combobox")).toHaveLength(1);
  const house = screen.getByRole("combobox", { name: "院" });
  expect(
    [...house.querySelectorAll("option")].map((option) => option.value),
  ).toEqual(["all", "衆議院", "参議院"]);
  expect(screen.getByRole("searchbox", { name: "会議名" })).toBeInTheDocument();
});

it("[13103] 見えるラベルがなく、院を選択、会議名を入力のプレースホルダーで示す", () => {
  render(<SearchFilters value={DEFAULT_FILTER} onChange={vi.fn()} />);

  expect(screen.queryByText("院", { exact: true })).toBeNull();
  expect(screen.queryByText("会議名", { exact: true })).toBeNull();
  const house = screen.getByRole("combobox", { name: "院" });
  expect(house).toHaveDisplayValue("院を選択");
  expect(screen.getByRole("searchbox", { name: "会議名" })).toHaveAttribute(
    "placeholder",
    "会議名を入力",
  );
});

it("[2501] 院は、選ぶとすぐに条件を変える", () => {
  const onChange = vi.fn();
  render(<SearchFilters value={DEFAULT_FILTER} onChange={onChange} />);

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

it("[2502] 条件が付いているときは、選んだ値を表示する", () => {
  render(
    <SearchFilters
      value={{ house: "衆議院", meeting: "総務委員会" }}
      onChange={vi.fn()}
    />,
  );

  expect(screen.getByRole("combobox", { name: "院" })).toHaveValue("衆議院");
  expect(screen.getByRole("searchbox", { name: "会議名" })).toHaveValue(
    "総務委員会",
  );
});
