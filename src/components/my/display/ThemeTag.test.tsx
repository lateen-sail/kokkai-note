import { screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { THEMES } from "@/lib/themes";
import { renderWithProviders } from "@/test/render";

import { ThemeTag } from "./ThemeTag";

it("[1701] テーマのタグは、文字の大きさとテーマの面と文字の色をそろえて持つ", async () => {
  const theme = THEMES[0];
  if (!theme) throw new Error("テーマの定義がない");
  renderWithProviders(<ThemeTag theme={theme} />);

  const tag = await screen.findByRole("link", { name: theme.name });

  expect(tag).toHaveClass(
    "text-caption",
    theme.color.surface,
    theme.color.text,
  );
  expect(tag).toHaveAttribute("href", `/search?theme=${theme.id}`);
});
