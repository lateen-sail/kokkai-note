import { expect, test } from "./support/test";

test("[1802] APIの取得に失敗すると、その場所だけに取得失敗の表示を出し、ほかの部分は表示を続ける", async ({
  page,
  mockApi,
}) => {
  await mockApi("speech", "error");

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

test("[1803] 再読み込みのボタンを押すと、その部分だけを取得し直して表示する", async ({
  page,
  mockApi,
}) => {
  await mockApi("speech", "error");
  await page.goto("./");
  const latest = page.getByRole("region", { name: "新しい発言" });
  await expect(latest.getByRole("alert")).toBeVisible();

  await mockApi("speech", "success");
  const requests: string[] = [];
  page.on("request", (request) => {
    // 会議の一覧と、テーマの発言数（from がある）の取得は、失敗とは別に続くため数えない
    const { pathname, searchParams } = new URL(request.url());
    if (pathname === "/api/speech" && !searchParams.has("from"))
      requests.push(request.url());
  });
  await latest.getByRole("button", { name: "再読み込みする" }).click();

  await expect(latest.getByText("藤井比早之", { exact: true })).toBeVisible();
  await expect(latest.getByRole("alert")).toBeHidden();
  expect(requests).toHaveLength(1);
});
