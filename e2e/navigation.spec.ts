import type { Locator } from "@playwright/test";

import { expect, test } from "./support/test";

const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 390, height: 844 };

// 右から入る動きが終わり、パネルが画面の右端にそろうまで待つ
async function expectPanelAtRightEdge(panel: Locator) {
  await expect(panel).toBeVisible();
  await expect
    .poll(async () => {
      const box = await panel.boundingBox();
      return box && Math.round(box.x + box.width);
    })
    .toBe(MOBILE.width);
}

test.describe("デスクトップ", () => {
  test.use({ viewport: DESKTOP });

  test("[1701] サイドバーに検索欄、メニュー、テーマのタグを表示する", async ({
    page,
  }) => {
    await page.goto("./");

    const sidebar = page.getByRole("complementary");
    await expect(sidebar.getByRole("search")).toBeVisible();
    await expect(
      sidebar.getByRole("navigation", { name: "メニュー" }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole("link", { name: "物価・賃金" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "メニューを開く" }),
    ).toBeHidden();
  });

  test("[1701] 検索欄とテーマのタグから検索結果へ移る", async ({ page }) => {
    await page.goto("./");
    const sidebar = page.getByRole("complementary");

    await sidebar.getByRole("searchbox").fill("物価");
    await sidebar.getByRole("searchbox").press("Enter");
    await expect(page).toHaveURL(/\/kokkai-note\/search\?q=/);
    await expect(
      page.getByRole("heading", { level: 1, name: "物価" }),
    ).toBeVisible();

    await sidebar.getByRole("link", { name: "防災" }).click();
    await expect(page).toHaveURL(/\/kokkai-note\/search\?theme=disaster$/);
  });

  test("[11701] 「このアプリについて」を一番下に置き、開いているときは面の色を変えずに太字にする", async ({
    page,
  }) => {
    await page.goto("./about");
    const sidebar = page.getByRole("complementary");
    const about = sidebar.getByRole("link", { name: "このアプリについて" });

    await expect(about).toHaveAttribute("aria-current", "page");
    await expect(about).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(about).toHaveCSS("font-weight", "700");
    const aboutBox = await about.boundingBox();
    const tagBox = await sidebar
      .getByRole("link", { name: "外交・安全保障" })
      .boundingBox();
    const sidebarBox = await sidebar.boundingBox();
    if (!aboutBox || !tagBox || !sidebarBox)
      throw new Error("サイドバーが表示されていない");
    expect(aboutBox.y).toBeGreaterThan(tagBox.y + tagBox.height);
    // サイドバーの下の余白（24px）と枠線（1px）だけを空ける
    expect(
      sidebarBox.y + sidebarBox.height - (aboutBox.y + aboutBox.height),
    ).toBeCloseTo(25, 0);
  });

  test("[8402] テーマのタグにホバーすると、大きさと位置を変えずに差し色の縁が付く", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "タッチの端末ではホバーの動きを付けない");
    await page.goto("./");
    const tag = page
      .getByRole("complementary")
      .getByRole("link", { name: "物価・賃金" });
    const before = await tag.boundingBox();

    await tag.hover();

    // 物価・賃金の差し色（--ref-color-orange-400: #f38230）
    await expect(tag).toHaveCSS(
      "box-shadow",
      /rgb\(243, 130, 48\) 0px 0px 0px 1\.5px inset/,
    );
    expect(await tag.boundingBox()).toEqual(before);
  });
});

test.describe("モバイル", () => {
  test.use({ viewport: MOBILE });

  test("[1702] 上部のボタンで右からメニューが開き、閉じるボタンと外側で閉じる", async ({
    page,
  }) => {
    await page.goto("./");
    await expect(page.getByRole("complementary")).toBeHidden();

    const openButton = page.getByRole("button", { name: "メニューを開く" });
    const panel = page.getByRole("dialog", { name: "メニュー" });

    await openButton.click();
    await expectPanelAtRightEdge(panel);

    await panel.getByRole("button", { name: "閉じる" }).click();
    await expect(panel).toBeHidden();
    await expect(openButton).toBeFocused();

    await openButton.click();
    await expectPanelAtRightEdge(panel);
    await page.mouse.click(10, MOBILE.height / 2);
    await expect(panel).toBeHidden();
  });

  test("[1702] メニューのリンクで移ると、パネルが閉じる", async ({ page }) => {
    await page.goto("./");

    await page.getByRole("button", { name: "メニューを開く" }).click();
    await page
      .getByRole("dialog", { name: "メニュー" })
      .getByRole("link", { name: "最近の会議" })
      .click();

    await expect(page).toHaveURL(/\/kokkai-note\/meetings$/);
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test.describe("動きを減らす設定", () => {
  test.use({ viewport: DESKTOP });

  test("[1703] メニューのアイコンは傾かず、パネルは動かずに開く", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./about");

    const link = page
      .getByRole("navigation", { name: "メニュー" })
      .getByRole("link", { name: "ホーム" });
    await link.hover();
    const icon = link.locator("svg");
    await expect(icon).toHaveCSS("rotate", "none");
    await expect(icon).toHaveCSS("scale", "none");

    await page.setViewportSize(MOBILE);
    await page.getByRole("button", { name: "メニューを開く" }).click();
    const panel = page.getByRole("dialog", { name: "メニュー" });
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS("animation-name", "none");
  });

  test("[1703] 動きを減らさないときは、メニューのアイコンが傾く", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "タッチの端末ではホバーの動きを付けない");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("./about");

    const link = page
      .getByRole("navigation", { name: "メニュー" })
      .getByRole("link", { name: "ホーム" });
    await link.hover();

    await expect(link.locator("svg")).not.toHaveCSS("rotate", "none");
  });
});
