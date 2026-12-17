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
      within(sidebar).getByRole("link", { name: "このアプリについて" }),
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

  it("[11701] 「このアプリについて」をテーマのタグより下に置き、開いているときは面を付けずに選択中にする", async () => {
    renderWithProviders(<Sidebar />, { route: "/about" });

    const sidebar = await screen.findByRole("complementary");
    const links = within(sidebar).getAllByRole("link");
    const about = links.at(-1);
    expect(about).toHaveAccessibleName("このアプリについて");
    expect(
      within(sidebar).getByRole("navigation", { name: "アプリの情報" }),
    ).toContainElement(about ?? null);
    expect(about).toHaveAttribute("aria-current", "page");
    expect(about).toHaveClass("aria-[current=page]:font-bold");
    expect(about).not.toHaveClass("aria-[current=page]:bg-primary");
  });

  it("[11702] サイドバーに出典を表示しない", async () => {
    renderWithProviders(<Sidebar />);

    const sidebar = await screen.findByRole("complementary");
    expect(within(sidebar).queryByText(/出典/)).toBeNull();
  });
});
