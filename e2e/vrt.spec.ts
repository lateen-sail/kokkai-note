import { expect, test } from "./support/test";

type VrtPage = { taskId: string; name: string; path: string };

// 画面を完成させる Issue で足す。作っている途中の画面は足さない
const PAGES: VrtPage[] = [
  { taskId: "2503", name: "search-theme", path: "./search?theme=prices" },
  {
    taskId: "3103",
    name: "meeting",
    path: "./meetings/122204024X00720261106",
  },
];

// 期間の絞り込みなど、今日の日付で変わる表示を固定する
const FIXED_NOW = new Date("2026-10-29T09:00:00+09:00");

test.skip(
  !process.env.CI,
  "基準の画像は CI の Linux で作るため、手元では比べない",
);

for (const { taskId, name, path } of PAGES) {
  test(`[${taskId}] ${path} の見た目が基準の画像と同じ @vrt`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(FIXED_NOW);
    await page.goto(path);

    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}
