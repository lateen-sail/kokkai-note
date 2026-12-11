import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { MeetingFilters } from "@/features/meeting/components/MeetingFilters";

it("[2701] 5つのチップを並べ、選ぶとその値を伝える", () => {
  const onChange = vi.fn();
  render(<MeetingFilters value="all" onChange={onChange} />);

  const group = screen.getByRole("group", { name: "会議の絞り込み" });
  expect(
    within(group)
      .getAllByRole("button")
      .map((chip) => chip.textContent),
  ).toEqual(["すべて", "衆議院", "参議院", "本会議", "委員会"]);

  fireEvent.click(screen.getByRole("button", { name: "本会議" }));
  expect(onChange).toHaveBeenCalledWith("plenary");
});

it("[2702] 選んでいるチップだけを、押された状態にする", () => {
  render(<MeetingFilters value="参議院" onChange={vi.fn()} />);

  const pressed = screen.getAllByRole("button", { pressed: true });
  expect(pressed.map((chip) => chip.textContent)).toEqual(["参議院"]);
});
