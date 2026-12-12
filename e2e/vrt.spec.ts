import { expect, test } from "./support/test";

type VrtPage = {
  taskId: string;
  name: string;
  path: string;
  // 取得が終わるのを待つ画面は、visible が出てから hidden が消えるまで待って撮る
  ready?: { visible: string; hidden: string };
};

// 画面を完成させる Issue で足す。作っている途中の画面は足さない
const PAGES: VrtPage[] = [
  {
    taskId: "3303",
    name: "home",
    path: "./",
    ready: { visible: "article", hidden: '[data-slot="count-skeleton"]' },
  },
  { taskId: "2503", name: "search-theme", path: "./search?theme=prices" },
  {
    taskId: "3103",
    name: "meeting",
    path: "./meetings/122204024X00720261106",
  },
  { taskId: "3403", name: "about", path: "./about" },
  {
    taskId: "2904",
    name: "meetings",
    path: "./meetings",
    ready: {
      visible: '[data-testid="meeting-theme"]',
      hidden: '[data-slot="theme-skeleton"]',
    },
  },
];

// 3秒ずつ空けて順に取得するため、ホームの発言数は40秒ほどでそろう。
// 会議のテーマは、見本が続きのある応答で1語に2回取るため、90秒ほどかかる
const READY_TIMEOUT_MS = 150_000;

// 期間の絞り込みなど、今日の日付で変わる表示を固定する
const FIXED_NOW = new Date("2026-10-29T09:00:00+09:00");

test.skip(
  !process.env.CI,
  "基準の画像は CI の Linux で作るため、手元では比べない",
);

for (const { taskId, name, path, ready } of PAGES) {
  test(`[${taskId}] ${path} の見た目が基準の画像と同じ @vrt`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(FIXED_NOW);
    await page.goto(path);
    if (ready !== undefined) {
      test.setTimeout(READY_TIMEOUT_MS * 2);
      await expect(page.locator(ready.visible).first()).toBeVisible({
        timeout: READY_TIMEOUT_MS,
      });
      await expect(page.locator(ready.hidden)).toHaveCount(0, {
        timeout: READY_TIMEOUT_MS,
      });
    }

    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}
