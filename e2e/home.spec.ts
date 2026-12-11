import { expect, test } from "./support/test";

test("[402] トップの画面を開くとアプリの名前が出る", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "国会ノート" })).toBeVisible();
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

test("[3201] テーマの付箋を選ぶと、そのテーマの検索結果へ移る", async ({
  page,
}) => {
  await page.goto("./");
  const tiles = page.getByRole("list", { name: "テーマの付箋" });
  await expect(tiles.getByRole("link")).toHaveCount(10);

  await tiles.getByRole("link", { name: /^子育て/ }).click();

  await expect(page).toHaveURL(/\/kokkai-note\/search\?theme=parenting$/);
});

test("[3202] 発言数は、取得できるまでスケルトンを表示し、再読み込みしても取得し直さない", async ({
  page,
}) => {
  const words: (string | null)[] = [];
  page.on("request", (request) => {
    const { searchParams } = new URL(request.url());
    if (searchParams.has("from") && searchParams.has("any"))
      words.push(searchParams.get("any"));
  });
  await page.goto("./");
  const prices = page
    .getByRole("list", { name: "テーマの付箋" })
    .getByRole("link", { name: /^物価・賃金/ });
  await expect(prices).toHaveAccessibleName(/発言数を読み込んでいます$/);
  await expect(prices).toHaveAccessibleName(/144,750 件$/, {
    timeout: 20_000,
  });

  // 保存が終わるのを待つ
  await page.waitForTimeout(1500);
  await page.reload();

  await expect(prices).toHaveAccessibleName(/144,750 件$/);
  expect(words.filter((word) => word === "物価")).toHaveLength(1);
});

for (const { reducedMotion, isTilted } of [
  { reducedMotion: "no-preference", isTilted: true },
  { reducedMotion: "reduce", isTilted: false },
] as const) {
  test(`[3201] 動きの設定が ${reducedMotion} のとき、付箋を傾け${isTilted ? "る" : "ない"}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("./");

    const tile = page
      .getByRole("list", { name: "テーマの付箋" })
      .getByRole("link")
      .first();
    await expect(tile).toHaveCSS("rotate", isTilted ? "-1.5deg" : "0deg");
  });
}
