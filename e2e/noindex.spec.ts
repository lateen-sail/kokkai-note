import type { Page } from "@playwright/test";

import { expect, test } from "./support/test";

const ORIGIN = "https://kokkai-note.lateen-sail.dev";

const INDEXED_PAGES = [
  { path: "./", title: "国会ノート - 国会の発言をテーマから読む" },
  { path: "./meetings", title: "最近の会議 - 国会ノート" },
  { path: "./about", title: "このアプリについて - 国会ノート" },
];

const HIDDEN_PAGES = [
  { path: "./search?q=物価", title: "検索結果 - 国会ノート" },
  {
    path: "./meetings/122204024X00720261106",
    title: "会議 - 国会ノート",
  },
  { path: "./no-such-page", title: "ページが見つかりません - 国会ノート" },
];

const robots = (page: Page) => page.locator('meta[name="robots"]');

for (const { path, title } of INDEXED_PAGES) {
  test(`[12301] ${path} に、題と説明文があり、noindex がない`, async ({
    page,
  }) => {
    await page.goto(path);

    await expect(page).toHaveTitle(title);
    await expect(page.locator("title")).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /。$/,
    );
    await expect(robots(page)).toHaveCount(0);
  });
}

test("[12301] 説明文は、載せる画面ごとに違う", async ({ page }) => {
  const descriptions = new Set<string | null>();
  for (const { path, title } of INDEXED_PAGES) {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    descriptions.add(
      await page.locator('meta[name="description"]').getAttribute("content"),
    );
  }
  expect(descriptions.size).toBe(INDEXED_PAGES.length);
});

for (const { path, title } of HIDDEN_PAGES) {
  test(`[12302] ${path} に、題と noindex がある`, async ({ page }) => {
    await page.goto(path);

    await expect(page).toHaveTitle(title);
    await expect(page.locator("title")).toHaveCount(1);
    await expect(robots(page)).toHaveAttribute("content", "noindex, nofollow");
  });
}

test("[12302] 載せない画面からホームに戻ると、noindex がなくなる", async ({
  page,
}) => {
  await page.goto("./no-such-page");
  await expect(robots(page)).toHaveCount(1);

  await page.getByRole("link", { name: "ホームに戻る" }).click();

  await expect(page).toHaveTitle("国会ノート - 国会の発言をテーマから読む");
  await expect(robots(page)).toHaveCount(0);
});

test("[12303] robots.txt からサイトマップをたどれ、載せる3画面だけが並ぶ", async ({
  request,
}) => {
  const robotsTxt = await (await request.get("/robots.txt")).text();
  expect(robotsTxt).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  expect(robotsTxt).not.toContain("Disallow");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, url]) => url,
  );
  expect(urls).toEqual([`${ORIGIN}/`, `${ORIGIN}/meetings`, `${ORIGIN}/about`]);
});

test("[12301] JavaScript が動く前も、題がある", async ({ request }) => {
  expect(await (await request.get("/")).text()).toContain(
    "<title>国会ノート</title>",
  );
});
