import { expect, test } from "./support/test";

const VIEWPORT_WIDTH = 320;

test("[2602] 最近の会議で会議を選ぶと、会議の画面へ移る", async ({ page }) => {
  await page.goto("./meetings");

  await page.getByRole("link", { name: /衆議院 議院運営委員会 第7号/ }).click();

  await expect(page).toHaveURL(
    /\/kokkai-note\/meetings\/122204024X00720261106$/,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "衆議院 議院運営委員会" }),
  ).toBeVisible();
});

test("[2601] モバイルの幅でも、会議の一覧が横にはみ出さない", async ({
  page,
}) => {
  await page.setViewportSize({ width: VIEWPORT_WIDTH, height: 640 });
  await page.goto("./meetings");
  await expect(
    page.getByRole("heading", { level: 2, name: "11/06（金）" }),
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

test("[2702] 選んでいるチップを、ネイビーの面に白い文字で示す", async ({
  page,
}) => {
  await page.goto("./meetings");
  const chip = page.getByRole("button", { name: "参議院" });

  await chip.click();

  await expect(chip).toHaveCSS("background-color", "rgb(35, 57, 91)");
  await expect(chip).toHaveCSS("color", "rgb(255, 255, 255)");
});

test("[2701] 絞り込みの条件は、再読み込みしても保つ", async ({ page }) => {
  await page.goto("./meetings");
  await page.getByRole("button", { name: "参議院" }).click();
  await expect(page).toHaveURL(/\/kokkai-note\/meetings\?filter=/);

  await page.reload();

  await expect(page.getByRole("button", { name: "参議院" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "10/28（水）",
  ]);
});

test("[11903] テーマのタグを、会議の一覧と同時に表示する", async ({ page }) => {
  await page.goto("./meetings");

  const link = page.getByRole("link", { name: /衆議院 議院運営委員会 第7号/ });
  await expect(link).toBeVisible();
  // 一覧が出た時点でそろっているため、待たずに確かめる
  expect(await link.locator('[data-slot="meeting-theme"]').count()).toBe(3);
});
