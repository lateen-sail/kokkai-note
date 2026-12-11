import { expect, test } from "./support/test";

const VIEWPORT_WIDTH = 320;

test("[2602] 最近の会議で会議を選ぶと、会議の画面へ移る", async ({ page }) => {
  await page.goto("./meetings");

  await page.getByRole("link", { name: /衆議院 議院運営委員会 第7号/ }).click();

  await expect(page).toHaveURL(
    /\/kokkai-note\/meetings\/122204024X00720261106$/,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "会議" }),
  ).toBeVisible();
});

test("[2601] モバイルの幅でも、会議の一覧が横にはみ出さない", async ({
  page,
}) => {
  await page.setViewportSize({ width: VIEWPORT_WIDTH, height: 640 });
  await page.goto("./meetings");
  await expect(
    page.getByRole("heading", { level: 2, name: "11/06 金曜日" }),
  ).toBeVisible();

  for (const link of await page
    .getByRole("main")
    .getByRole("listitem")
    .getByRole("link")
    .all()) {
    const box = await link.boundingBox();
    if (box === null) throw new Error("会議が表示されていない");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(VIEWPORT_WIDTH);
  }
});
