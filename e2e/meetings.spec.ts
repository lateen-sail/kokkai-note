import meetingListSuccess from "../fixtures/kokkai/meeting-list/success.json" with { type: "json" };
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
    page.getByRole("heading", { level: 2, name: "11/06 金曜日" }),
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
    "10/28 水曜日",
  ]);
});

test("[2902] テーマのタグは、判定中はスケルトンを表示し、再読み込みしても取得し直さない", async ({
  page,
}) => {
  // 14語を3秒ずつ空けて順に取得するため、そろうまで50秒ほどかかる
  test.setTimeout(150_000);
  const words: (string | null)[] = [];
  // 見本は続きがある応答のため、語の検索は続きのない応答にして、取得を1語1回にする
  await page.route(
    (url) =>
      url.pathname.endsWith("/meeting_list") && url.searchParams.has("any"),
    async (route) => {
      words.push(new URL(route.request().url()).searchParams.get("any"));
      await route.fulfill({
        json: { ...meetingListSuccess, nextRecordPosition: null },
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    },
  );
  await page.goto("./meetings");
  const link = page.getByRole("link", { name: /衆議院 議院運営委員会 第7号/ });
  const skeleton = link.locator('[data-slot="theme-skeleton"]');
  await expect(skeleton).toBeVisible();
  await expect(skeleton).toHaveCount(0, { timeout: 80_000 });
  await expect(link).toHaveAccessibleName(/第7号 物価・賃金 子育て/);
  expect(words).toHaveLength(14);

  // 保存が終わるのを待つ
  await page.waitForTimeout(1500);
  await page.reload();

  await expect(link).toHaveAccessibleName(/第7号 物価・賃金 子育て/);
  await expect(skeleton).toHaveCount(0);
  expect(words).toHaveLength(14);
});
