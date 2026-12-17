import { expect, test } from "./support/test";

const ATTRIBUTION = "出典：国立国会図書館『国会会議録検索システム』";

test("[11702] 「このアプリについて」に出典を表示する", async ({ page }) => {
  await page.goto("./about");

  await expect(page.getByRole("main").getByText(ATTRIBUTION)).toBeVisible();
});

test.describe("デスクトップ", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("[11702] サイドバーに出典を表示しない", async ({ page }) => {
    await page.goto("./");

    const sidebar = page.getByRole("complementary");
    await expect(sidebar.getByRole("search")).toBeVisible();
    await expect(sidebar.getByText(/出典/)).toHaveCount(0);
  });
});

test.describe("モバイル", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("[11702] メニューのパネルに出典を表示しない", async ({ page }) => {
    await page.goto("./");

    await page.getByRole("button", { name: "メニューを開く" }).click();

    const panel = page.getByRole("dialog", { name: "メニュー" });
    await expect(panel.getByRole("search")).toBeVisible();
    await expect(panel.getByText(/出典/)).toHaveCount(0);
  });
});
