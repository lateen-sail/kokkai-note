import { expect, test } from "./support/test";

// 全画面。playwright.config.ts の全てのブラウザで動かす
const PAGES = [
  { path: "./", heading: "どのテーマから読む？" },
  { path: "./search?theme=prices", heading: "物価・賃金" },
  { path: "./search?q=物価", heading: "物価" },
  { path: "./meetings", heading: "最近の会議" },
  {
    path: "./meetings/122204024X00720261106",
    heading: "衆議院 議院運営委員会",
  },
  { path: "./about", heading: "このアプリについて" },
  { path: "./no-such-page", heading: "ページが見つかりません" },
];

// NFR-011 の最も狭い幅
const NARROW_VIEWPORT = { width: 360, height: 740 };

for (const { path, heading } of PAGES) {
  test(`[3701] ${path} は、エラーを出さずに${heading}の画面を表示する`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto(path);

    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await expect(page.getByRole("main")).not.toBeEmpty();
    expect(errors).toEqual([]);
  });

  test(`[3702] ${path} は、幅 360px で横にはみ出さない`, async ({ page }) => {
    await page.setViewportSize(NARROW_VIEWPORT);
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    // 取得した結果の描画を待つ
    await page.waitForLoadState("networkidle");

    // e2e の型の設定に DOM がないため、式を文字列で渡す
    const scrollWidth = await page.evaluate(
      "document.documentElement.scrollWidth",
    );
    expect(scrollWidth).toBeLessThanOrEqual(NARROW_VIEWPORT.width);
  });
}
