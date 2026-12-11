import { screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { ThemeTile } from "@/features/themes/components/ThemeTile";
import { THEMES } from "@/lib/themes";
import { renderWithProviders } from "@/test/render";

const theme = THEMES[0];
if (!theme) throw new Error("テーマの定義がない");

it("[3201] アイコン、テーマ名、発言数を表示し、テーマの検索結果へ移れる", async () => {
  renderWithProviders(<ThemeTile theme={theme} count={3645} isError={false} />);

  const link = await screen.findByRole("link", {
    name: "物価・賃金 3,645 件",
  });
  expect(link).toHaveAttribute("href", "/search?theme=prices");
  expect(link.querySelector("svg")).not.toBeNull();
});

it("[3202] 件数を取得している間は、件数の場所にスケルトンを表示する", async () => {
  renderWithProviders(<ThemeTile theme={theme} isError={false} />);

  const link = await screen.findByRole("link", {
    name: "物価・賃金 発言数を読み込んでいます",
  });
  expect(
    link.querySelector('[data-slot="count-skeleton"]'),
  ).toBeInTheDocument();
});

it("[3202] 件数の取得に失敗したら、スケルトンを出し続けず、付箋は選べるままにする", async () => {
  renderWithProviders(<ThemeTile theme={theme} isError />);

  const link = await screen.findByRole("link", {
    name: "物価・賃金 発言数は不明です",
  });
  expect(link.querySelector('[data-slot="count-skeleton"]')).toBeNull();
});
