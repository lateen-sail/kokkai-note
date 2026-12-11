import { expect, test } from "./support/test";

const PAGES = [
  { path: "./", heading: "どのテーマから読む？" },
  { path: "./search?q=物価", heading: "物価" },
  { path: "./meetings", heading: "最近の会議" },
  {
    path: "./meetings/122204024X00720261106",
    heading: "衆議院 議院運営委員会",
  },
  { path: "./about", heading: "このアプリについて" },
];

for (const { path, heading } of PAGES) {
  test(`[1502] ${path} を直接開いても、再読み込みしても、${heading}の画面を表示する`, async ({
    page,
  }) => {
    await page.goto(path);
    const h1 = page.getByRole("heading", { level: 1, name: heading });
    await expect(h1).toBeVisible();
    await expect(page).toHaveURL(/\/kokkai-note\//);

    await page.reload();
    await expect(h1).toBeVisible();
  });
}

test("[1503] 知らないURLでは、見つからない画面からホームに戻れる", async ({
  page,
}) => {
  await page.goto("./no-such-page");
  await expect(
    page.getByRole("heading", { level: 1, name: "ページが見つかりません" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "ホームに戻る" }).click();

  await expect(page).toHaveURL(/\/kokkai-note\/$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "どのテーマから読む？" }),
  ).toBeVisible();
});
