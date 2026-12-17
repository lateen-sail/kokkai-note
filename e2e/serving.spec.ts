import { expect, test } from "./support/test";

test("[701][12201] 配信先の直下でアプリが開く", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveURL("./");
  await expect(
    page.getByRole("heading", { name: "どのテーマから読む？" }),
  ).toBeVisible();
});

test("[12204] 毎日のデータのファイルが 404 のとき、取得失敗を表示する", async ({
  page,
}) => {
  await page.route("**/data/meetings.json", (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.goto("./meetings");

  await expect(page.getByRole("alert")).toContainText(
    "会議を読み込めませんでした",
  );
});
