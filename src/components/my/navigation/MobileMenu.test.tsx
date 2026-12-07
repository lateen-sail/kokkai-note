import { fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test/render";

import { MobileMenu } from "./MobileMenu";

function ControlledMobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  return <MobileMenu isOpen={isOpen} onOpenChange={setIsOpen} />;
}

describe("MobileMenu", () => {
  it("[1702] 上部にはロゴとメニューのボタンだけを表示する", async () => {
    renderWithProviders(<ControlledMobileMenu />);

    const banner = await screen.findByRole("banner");
    expect(within(banner).getAllByRole("link")).toHaveLength(1);
    expect(
      within(banner).getByRole("link", { name: "国会ノート" }),
    ).toBeInTheDocument();
    expect(within(banner).getAllByRole("button")).toHaveLength(1);
    expect(
      within(banner).getByRole("button", { name: "メニューを開く" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("[1702] ボタンでサイドバーと同じ内容のパネルが開き、閉じるボタンで閉じる", async () => {
    renderWithProviders(<ControlledMobileMenu />);

    fireEvent.click(
      await screen.findByRole("button", { name: "メニューを開く" }),
    );

    const panel = screen.getByRole("dialog", { name: "メニュー" });
    expect(within(panel).getByRole("search")).toBeInTheDocument();
    expect(
      within(panel).getByRole("navigation", { name: "メニュー" }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "テーマ" }),
    ).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(within(panel).getByRole("button", { name: "閉じる" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("[1702] パネルのリンクを選ぶとパネルを閉じる", async () => {
    renderWithProviders(<ControlledMobileMenu />);

    fireEvent.click(
      await screen.findByRole("button", { name: "メニューを開く" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("link", { name: "ホーム" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
