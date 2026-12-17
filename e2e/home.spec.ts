import { expect, test } from "./support/test";

test("[402] トップの画面を開くとアプリの名前が出る", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "国会ノート" })).toBeVisible();
});

test("[3301] 新しい発言が、発言カードで表示される", async ({ page }) => {
  await page.goto("./");

  const latest = page.getByRole("region", { name: "新しい発言" });
  // 見本の発言は3件
  await expect(latest.getByRole("article")).toHaveCount(3);
  await expect(latest.getByText(/地方創生を担当する/).first()).toBeVisible();
});

for (const { path, ready } of [
  { path: "./", ready: "最新の会議 2026-11-06 開催" },
  { path: "./meetings", ready: "最新の会議 2026-11-06 開催" },
  { path: "./search?theme=prices", ready: "144,750 件の発言" },
]) {
  test(`[11901] ${path} を開いただけでは、国会会議録APIに送らない`, async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).hostname === "kokkai.ndl.go.jp")
        requests.push(request.url());
    });
    await page.goto(path);

    await expect(page.getByText(ready)).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(requests).toEqual([]);
  });
}

test("[11902] 発言数、日替わりのテーマの発言、最近の会議、最新の開催日を表示する", async ({
  page,
}) => {
  await page.goto("./");

  await expect(page.getByText("最新の会議 2026-11-06 開催")).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "テーマの付箋" })
      .getByRole("link", { name: /144,750 件$/ }),
  ).toHaveCount(10);
  await expect(
    page.getByRole("region", { name: "新しい発言" }).getByRole("article"),
  ).toHaveCount(3);
  await expect(
    page
      .getByRole("region", { name: "最近の会議", exact: true })
      .getByRole("link", { name: /発言 .* 件/ }),
  ).toHaveCount(3);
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

test("[3202] 発言数は、読めるまでスケルトンを表示する", async ({ page }) => {
  let release = () => {};
  const isReleased = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/data/theme-counts.json", async (route) => {
    await isReleased;
    await route.continue();
  });
  await page.goto("./");
  const prices = page
    .getByRole("list", { name: "テーマの付箋" })
    .getByRole("link", { name: /^物価・賃金/ });
  await expect(prices).toHaveAccessibleName(/発言数を読み込んでいます$/);

  release();

  await expect(prices).toHaveAccessibleName(/144,750 件$/);
});

test("[11906] 翌日に開くと、保存した前の日のデータではなく、新しいデータを表示する", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.getByText("最新の会議 2026-11-06 開催")).toBeVisible();
  // 保存は1秒ごとにまとめて書くため、終わるのを待つ
  await page.waitForTimeout(1500);

  await page.route("**/data/meetings.json", async (route) => {
    const response = await route.fetch();
    const daily = (await response.json()) as { meetings: { date: string }[] };
    const [latest, ...rest] = daily.meetings;
    await route.fulfill({
      json: {
        ...daily,
        meetings: [{ ...latest, date: "2026-11-07" }, ...rest],
      },
    });
  });
  await page.reload();

  await expect(page.getByText("最新の会議 2026-11-07 開催")).toBeVisible();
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

test("[3302] 最近の会議を選ぶと、会議の画面へ移る", async ({ page }) => {
  await page.goto("./");

  await page
    .getByRole("region", { name: "最近の会議", exact: true })
    .getByRole("link", { name: /衆議院 議院運営委員会 第7号/ })
    .click();

  await expect(page).toHaveURL(/\/meetings\/122204024X00720261106$/);
});

test("[3301] モバイルの幅でも、ホームが横にはみ出さない", async ({ page }) => {
  const width = 320;
  await page.setViewportSize({ width, height: 800 });
  await page.goto("./");
  await expect(page.getByRole("article").first()).toBeVisible();

  for (const item of await page.getByRole("main").getByRole("listitem").all()) {
    const box = await item.boundingBox();
    if (box === null) throw new Error("表示されていない");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  }
});
