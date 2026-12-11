import { expect, test } from "./support/test";

test("[402] トップの画面を開くとアプリの名前が出る", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "国会ノート" })).toBeVisible();
});

test("[1102] 見本のデータの発言が1件表示される", async ({ page }) => {
  await page.goto("./");

  const latest = page.getByRole("region", { name: "新しい発言" });
  await expect(latest.getByText("藤井比早之", { exact: true })).toBeVisible();
  await expect(latest.getByText(/地方創生を担当する/)).toBeVisible();
  await expect(latest.getByRole("article")).toHaveCount(1);
});

test("[2802] 会議録の最新の開催日を表示し、その取得で新しい発言を待たせない", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    const { hostname, pathname } = new URL(request.url());
    if (hostname === "kokkai.ndl.go.jp") requests.push(pathname);
  });
  await page.goto("./");
  await expect(
    page.getByRole("region", { name: "新しい発言" }).getByRole("article"),
  ).toHaveCount(1);
  expect(requests[0]).toBe("/api/speech");

  await expect(page.getByText("最新の会議 2026-11-06 開催")).toBeVisible({
    timeout: 15_000,
  });
});
