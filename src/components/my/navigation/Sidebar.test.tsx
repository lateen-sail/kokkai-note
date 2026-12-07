import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { THEMES } from "@/lib/themes";
import { renderWithProviders } from "@/test/render";

import { Sidebar } from "./Sidebar";

describe("Sidebar", () => {
  it("[1701] ロゴ、検索欄、メニューを表示し、開いているページのメニューを選択中にする", async () => {
    renderWithProviders(<Sidebar />, { route: "/meetings/123" });

    const sidebar = await screen.findByRole("complementary");
    expect(
      within(sidebar).getByRole("link", { name: "国会ノート" }),
    ).toHaveAttribute("href", "/");
    expect(within(sidebar).getByRole("search")).toBeInTheDocument();

    const menu = within(sidebar).getByRole("navigation", { name: "メニュー" });
    expect(
      within(menu).getByRole("link", { name: "ホーム" }),
    ).not.toHaveAttribute("aria-current");
    expect(
      within(menu).getByRole("link", { name: "最近の会議" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(menu).getByRole("link", { name: "このアプリについて" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("[1701] テーマのアコーディオンは開いた状態で始まり、10のテーマのタグから検索結果へ移れる", async () => {
    renderWithProviders(<Sidebar />);

    const toggle = await screen.findByRole("button", { name: "テーマ" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    for (const theme of THEMES) {
      expect(screen.getByRole("link", { name: theme.name })).toHaveAttribute(
        "href",
        `/search?theme=${theme.id}`,
      );
    }

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("link", { name: "物価・賃金" }),
    ).not.toBeInTheDocument();
  });

  it("[1801] サイドバーの下部に出典を表示する", async () => {
    renderWithProviders(<Sidebar />);

    const sidebar = await screen.findByRole("complementary");
    expect(
      within(sidebar).getByText(
        "出典：国立国会図書館『国会会議録検索システム』",
      ),
    ).toBeInTheDocument();
  });
});
