import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { ThemeChips } from "@/features/meeting/components/ThemeChips";
import { THEMES } from "@/lib/themes";

const themes = THEMES.filter(({ id }) => id === "prices" || id === "parenting");

it("[3101] テーマと「すべての発言」のチップを並べ、選ぶとその値を伝える", () => {
  const onSelect = vi.fn();
  render(<ThemeChips themes={themes} selected="all" onSelect={onSelect} />);

  expect(screen.getAllByRole("button").map((chip) => chip.textContent)).toEqual(
    ["すべての発言", "物価・賃金 だけ", "子育て だけ"],
  );

  fireEvent.click(screen.getByRole("button", { name: "子育て だけ" }));
  expect(onSelect).toHaveBeenCalledWith("parenting");
});

it("[3102] 「すべての発言」を選ぶと all を伝え、選んでいるチップだけを押された状態にする", () => {
  const onSelect = vi.fn();
  render(<ThemeChips themes={themes} selected="prices" onSelect={onSelect} />);

  expect(
    screen
      .getAllByRole("button", { pressed: true })
      .map((chip) => chip.textContent),
  ).toEqual(["物価・賃金 だけ"]);

  fireEvent.click(screen.getByRole("button", { name: "すべての発言" }));
  expect(onSelect).toHaveBeenCalledWith("all");
});
