import AxeBuilder from "@axe-core/playwright";

import meetingSuccess from "../fixtures/kokkai/meeting/success.json" with { type: "json" };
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

test("[11601] 会話の発言者名は、リンクのない文字で表示する", async ({
  page,
}) => {
  await page.goto(MEETING_URL);

  const name = page.getByText("築山信彦", { exact: true });
  await expect(name).toBeVisible();
  await expect(
    page.getByRole("link", { name: "築山信彦", exact: true }),
  ).toHaveCount(0);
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

test("[3101] テーマの検索結果から会議を開くと、そのテーマの発言だけを表示し、すべての発言に戻せる", async ({
  page,
}) => {
  // 見本の会議にはテーマの語がないため、1つの発言にだけ足す
  await page.route("https://kokkai.ndl.go.jp/api/meeting?*", async (route) => {
    const body = JSON.stringify(meetingSuccess).replace(
      "○築山事務総長　",
      "○築山事務総長　物価について、",
    );
    await route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      contentType: "application/json",
      body,
    });
  });
  await page.goto("./search?theme=prices");
  await page
    .getByRole("link", { name: /の会議を開く$/ })
    .first()
    .click();

  await expect(page).toHaveURL(/\/meetings\/[^/]+\?theme=prices$/);
  const speeches = page.locator("li[data-role]");
  await expect(speeches).toHaveCount(1);
  await expect(speeches.locator("mark")).toHaveText(["物価"]);

  await page.reload();
  await expect(speeches).toHaveCount(1);

  await page.getByRole("button", { name: "すべての発言" }).click();
  await expect(speeches).toHaveCount(10);
});
