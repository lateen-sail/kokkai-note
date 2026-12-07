import { expect, test } from "./support/test";

const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 390, height: 844 };

const ATTRIBUTION = "出典：国立国会図書館『国会会議録検索システム』";

const PAGES = ["./", "./meetings", "./search?q=物価", "./about"];

test.describe("デスクトップ", () => {
  test.use({ viewport: DESKTOP });

  for (const url of PAGES) {
    test(`[1801] ${url} のサイドバーの下部に出典を表示する`, async ({
      page,
    }) => {
      await page.goto(url);

      await expect(
        page.getByRole("complementary").getByText(ATTRIBUTION),
      ).toBeVisible();
    });
  }
});

test.describe("モバイル", () => {
  test.use({ viewport: MOBILE });

  test("[1801] メニューのパネルの下部に出典を表示する", async ({ page }) => {
    await page.goto("./");

    await page.getByRole("button", { name: "メニューを開く" }).click();

    await expect(
      page.getByRole("dialog", { name: "メニュー" }).getByText(ATTRIBUTION),
    ).toBeVisible();
  });
});
