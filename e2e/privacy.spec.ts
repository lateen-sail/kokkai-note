import type { Page, Request } from "@playwright/test";

import { expect, test } from "./support/test";

// 外部で問い合わせてよい先は、国立国会図書館の国会会議録APIだけ（NFR-009）
const KOKKAI_API = "https://kokkai.ndl.go.jp/api/";

// 検索語。アプリのサーバーへ送られていないことを確かめるため、ほかの画面に出ない語にする
const KEYWORD = "地方創生";

// 国会会議録APIへの問い合わせは、前の応答から3秒空けて送る（NFR-019）
const TIMEOUT_MS = 90_000;

const searchFrom = async (page: Page, isMobile: boolean) => {
  const scope = isMobile
    ? page.getByRole("dialog")
    : page.getByRole("complementary");
  if (isMobile)
    await page.getByRole("button", { name: "メニューを開く" }).click();
  const searchbox = scope.getByRole("searchbox");
  await searchbox.fill(KEYWORD);
  await searchbox.press("Enter");
};

test(`[3801] 全画面を移っても、外部へは国会会議録APIにだけ問い合わせ、検索語と閲覧履歴をアプリのサーバーへ送らない`, async ({
  page,
  context,
  baseURL,
  isMobile,
}) => {
  test.setTimeout(TIMEOUT_MS);
  const appOrigin = new URL(baseURL ?? "").origin;
  const requests: Request[] = [];
  page.on("request", (request) => requests.push(request));

  // ホーム → テーマ → キーワードの検索 → 会議 → 最近の会議 → このアプリについて
  await page.goto("./");
  await page
    .getByRole("list", { name: "テーマの付箋" })
    .getByRole("link", { name: /^物価・賃金/ })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "物価・賃金" }),
  ).toBeVisible();

  await searchFrom(page, isMobile);
  await expect(
    page.getByRole("heading", { level: 1, name: KEYWORD }),
  ).toBeVisible();

  await page
    .getByRole("list", { name: `${KEYWORD}の発言` })
    .getByRole("link", { name: /の会議を開く$/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/meetings\/\w+/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("./meetings");
  await expect(
    page.getByRole("heading", { level: 1, name: "最近の会議" }),
  ).toBeVisible();
  await page.goto("./about");
  await expect(
    page.getByRole("heading", { level: 1, name: "このアプリについて" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const urls = requests.map((request) => request.url());
  const external = requests.filter(
    (request) => new URL(request.url()).origin !== appOrigin,
  );

  // 外部への通信は、国会会議録APIへの GET だけ。本文も Cookie も送らない
  expect(external.length).toBeGreaterThan(0);
  expect(
    external
      .filter((request) => !request.url().startsWith(KOKKAI_API))
      .map((request) => request.url()),
  ).toEqual([]);
  for (const request of external) {
    expect(request.method()).toBe("GET");
    expect(request.postData()).toBeNull();
    expect(await request.headerValue("cookie")).toBeNull();
  }

  // 検索語は国会会議録APIにだけ送り、アプリのサーバーへは送らない
  const encoded = encodeURIComponent(KEYWORD);
  expect(
    urls.filter(
      (url) =>
        !url.startsWith(KOKKAI_API) &&
        (url.includes(KEYWORD) || url.includes(encoded)),
    ),
  ).toEqual([]);

  // 利用者を見分ける Cookie を作らない
  expect(await context.cookies()).toEqual([]);
});
