import path from "node:path";

import type { BrowserContext } from "@playwright/test";

import { expect, test } from "./support/test";

const API_URL = "https://kokkai.ndl.go.jp/api/speech?*";
const INTERVAL_MS = 3000;
const BUSY_MESSAGE =
  "混み合っています。1分ほど待ってから、もう一度お試しください。";

// すべてのタブの、国会会議録APIへの送信の時刻と応答の時刻を残す
const recordRequests = async (context: BrowserContext, status = 200) => {
  const requests: { sentAt: number; settledAt: number }[] = [];
  await context.route(API_URL, async (route) => {
    const sentAt = Date.now();
    // 応答を待つ間も、次を送らないことを確かめる
    await new Promise((resolve) => setTimeout(resolve, 300));
    requests.push({ sentAt, settledAt: Date.now() });
    await route.fulfill({
      status,
      headers: { "Access-Control-Allow-Origin": "*" },
      path: path.resolve("fixtures/kokkai/speech/success.json"),
    });
  });
  return requests;
};

// 1件目の応答から、2件目の送信までの時間
const gapBetween = (requests: { sentAt: number; settledAt: number }[]) => {
  const [first, second] = requests;
  return second.sentAt - first.settledAt;
};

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

test("[12001] 2つのタブで続けて検索しても、1件ずつ、前の応答から3秒以上空けて送る", async ({
  context,
}) => {
  const requests = await recordRequests(context);
  // mockApi の差し替えは page だけに付くため、新しいタブを2つ開く
  const [tabA, tabB] = [await context.newPage(), await context.newPage()];

  await Promise.all([
    tabA.goto("./search?q=物価"),
    tabB.goto("./search?q=防災"),
  ]);
  for (const tab of [tabA, tabB]) {
    await expect(tab.getByRole("article")).toHaveCount(3, { timeout: 15_000 });
  }

  expect(requests).toHaveLength(2);
  expect(gapBetween(requests)).toBeGreaterThanOrEqual(INTERVAL_MS);
});

test("[12002] 検索の直後に読み込み直しても、3秒の間隔を保つ", async ({
  context,
}) => {
  const requests = await recordRequests(context);
  const tab = await context.newPage();
  await tab.goto("./search?q=物価");
  await expect(tab.getByRole("article")).toHaveCount(3);

  // 保存した結果を使わないよう、別の語でページごと読み込み直す
  await tab.goto("./search?q=防災");
  await expect(tab.getByRole("article")).toHaveCount(3, { timeout: 15_000 });

  expect(requests).toHaveLength(2);
  expect(gapBetween(requests)).toBeGreaterThanOrEqual(INTERVAL_MS);
});

test("[12003][12004][12006] 混雑の応答のあとは、どのタブからも送らずに知らせ、毎日のデータは表示する", async ({
  context,
}) => {
  const requests = await recordRequests(context, 503);
  const tabA = await context.newPage();
  await tabA.goto("./search?q=物価");
  await expect(tabA.getByRole("alert")).toContainText(BUSY_MESSAGE);

  const tabB = await context.newPage();
  await tabB.goto("./search?q=防災");
  await expect(tabB.getByRole("alert")).toContainText(BUSY_MESSAGE);
  await tabB.getByRole("button", { name: "再読み込みする" }).click();
  await expect(tabB.getByRole("alert")).toContainText(BUSY_MESSAGE);
  expect(requests).toHaveLength(1);

  await tabB.goto("./search?theme=prices");
  await expect(tabB.getByRole("article")).toHaveCount(3);
  await tabB.goto("./");
  await expect(tabB.getByText("最新の会議 2026-11-06 開催")).toBeVisible();
  expect(requests).toHaveLength(1);
});
