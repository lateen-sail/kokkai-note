import { expect, test } from "./support/test";

test("[1802][11905] APIの取得に失敗すると、その場所だけに取得失敗の表示を出し、ほかの部分は表示を続ける", async ({
  page,
  mockDailyData,
}) => {
  await mockDailyData("themeSpeeches", "error");

  await page.goto("./");

  const latest = page.getByRole("region", { name: "新しい発言" });
  await expect(latest.getByRole("alert")).toContainText(
    "新しい発言を読み込めませんでした",
  );
  await expect(
    latest.getByRole("button", { name: "再読み込みする" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "どのテーマから読む？" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "国会ノート" })).toBeVisible();
});

test("[1803][11905] 再読み込みのボタンを押すと、その部分だけを取得し直して表示する", async ({
  page,
  mockDailyData,
}) => {
  await mockDailyData("themeSpeeches", "error");
  await page.goto("./");
  const latest = page.getByRole("region", { name: "新しい発言" });
  await expect(latest.getByRole("alert")).toBeVisible();

  await mockDailyData("themeSpeeches", "success");
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/data/")) requests.push(request.url());
  });
  await latest.getByRole("button", { name: "再読み込みする" }).click();

  await expect(latest.getByRole("article")).toHaveCount(3);
  await expect(latest.getByRole("alert")).toBeHidden();
  expect(requests).toHaveLength(1);
});
