import { expect, test } from "./support/test";

type VrtPage = {
  taskId: string;
  name: string;
  path: string;
  // これが消えるまで待ってから撮る
  waitForHidden?: string;
};

// 画面を完成させる Issue で足す。作っている途中の画面は足さない
const PAGES: VrtPage[] = [
  {
    taskId: "3303",
    name: "home",
    path: "./",
    waitForHidden: '[data-slot="count-skeleton"]',
  },
  { taskId: "2503", name: "search-theme", path: "./search?theme=prices" },
  {
    taskId: "3103",
    name: "meeting",
    path: "./meetings/122204024X00720261106",
  },
  { taskId: "3403", name: "about", path: "./about" },
];

// 3秒ずつ空けて順に取得するため、ホームの発言数がそろうまで40秒ほどかかる
const READY_TIMEOUT_MS = 80_000;

// 期間の絞り込みなど、今日の日付で変わる表示を固定する
const FIXED_NOW = new Date("2026-10-29T09:00:00+09:00");

test.skip(
  !process.env.CI,
  "基準の画像は CI の Linux で作るため、手元では比べない",
);

for (const { taskId, name, path, waitForHidden } of PAGES) {
  test(`[${taskId}] ${path} の見た目が基準の画像と同じ @vrt`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(FIXED_NOW);
    await page.goto(path);
    if (waitForHidden !== undefined) {
      test.setTimeout(READY_TIMEOUT_MS * 2);
      await expect(page.getByRole("article").first()).toBeVisible();
      await expect(page.locator(waitForHidden)).toHaveCount(0, {
        timeout: READY_TIMEOUT_MS,
      });
    }

    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}
