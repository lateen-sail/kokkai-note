import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./support/test";

const MEETING_URL = "./meetings/122204024X00720261106";

for (const width of [1280, 320]) {
  test(`[3002] 幅${width}で、議事進行を中央、答弁を右に置き、横にはみ出さない`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(MEETING_URL);
    const list = page.getByRole("list", { name: "発言" });
    await expect(list.getByRole("listitem")).toHaveCount(10);

    const listBox = await list.boundingBox();
    const answerBox = await list.locator('[data-role="answer"]').boundingBox();
    const chairBox = await list
      .locator('[data-role="chair"]')
      .nth(1)
      .boundingBox();
    if (!listBox || !answerBox || !chairBox)
      throw new Error("発言が表示されていない");
    const right = listBox.x + listBox.width;
    expect(right).toBeLessThanOrEqual(width);
    expect(answerBox.x + answerBox.width).toBeCloseTo(right, 0);
    expect(answerBox.x).toBeGreaterThan(listBox.x + 16);
    expect(chairBox.x - listBox.x).toBeCloseTo(
      right - (chairBox.x + chairBox.width),
      0,
    );
  });
}

test("[3003] 発言者名を選ぶと、発言者名の検索結果へ移る", async ({ page }) => {
  await page.goto(MEETING_URL);

  await page.getByRole("link", { name: "築山信彦", exact: true }).click();

  await expect(page).toHaveURL(/\/kokkai-note\/search\?speaker=/);
});

test("[3004] 長い発言は折りたたみ、「続きを読む」で全文を表示する", async ({
  page,
}) => {
  await page.goto(MEETING_URL);
  const answer = page.locator('[data-role="answer"]');
  const more = answer.getByRole("button", { name: "続きを読む" });
  const before = await answer.boundingBox();

  await more.click();

  await expect(more).toBeHidden();
  const after = await answer.boundingBox();
  expect(after?.height ?? 0).toBeGreaterThan(before?.height ?? 0);
});

test("[3005] 発言と会議録の原文を、新しいタブで開くリンクがある", async ({
  page,
}) => {
  await page.goto(MEETING_URL);
  const links = page.getByRole("main").getByRole("link", { name: /原文/ });

  await expect(links).toHaveCount(11);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
});

test("[3002] 会議の画面は WCAG 2.2 AA を満たす @a11y", async ({ page }) => {
  await page.goto(MEETING_URL);
  await expect(page.getByRole("list", { name: "発言" })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  expect(results.violations).toEqual([]);
});
