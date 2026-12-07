import { render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { THEME_IDS, THEMES } from "@/lib/themes";

const THEME_COUNT = 10;

describe("THEMES", () => {
  it("[1601] 10のテーマがそろい、id が重ならない", () => {
    expect(THEMES).toHaveLength(THEME_COUNT);
    expect(new Set(THEMES.map((theme) => theme.id)).size).toBe(THEME_COUNT);
    expect(THEMES.map((theme) => theme.id)).toEqual(THEME_IDS);
  });

  it.each(THEMES)(
    "[1601] $name の語はテーマ名を「・」で区切ったもので、代表の語はその1つ",
    (theme) => {
      expect(theme.words).toEqual(theme.name.split("・"));
      expect(theme.words).toContain(theme.keyword);
    },
  );

  it.each(THEMES)(
    "[1601] $name の色は、同じ id のテーマのトークンを指す",
    (theme) => {
      expect(theme.color).toEqual({
        surface: `bg-theme-${theme.id}`,
        text: `text-theme-${theme.id}-foreground`,
      });
    },
  );

  it.each(THEMES)(
    "[1602] $name は、色に加えて表示できるアイコンとテーマ名を持つ",
    (theme) => {
      expect(theme.name).not.toBe("");

      const { container } = render(createElement(theme.icon));

      expect(container.querySelector("svg")).not.toBeNull();
    },
  );

  it("[1602] テーマどうしでアイコンが重ならない", () => {
    expect(new Set(THEMES.map((theme) => theme.icon)).size).toBe(THEME_COUNT);
  });
});
