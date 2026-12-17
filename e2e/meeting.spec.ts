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

test("[11711] すべての発言を全文で表示し、「続きを読む」を出さない", async ({
  page,
}) => {
  await page.goto(MEETING_URL);
  await expect(page.locator("li[data-role]")).toHaveCount(10);

  await expect(page.getByRole("button", { name: "続きを読む" })).toHaveCount(0);
  const lastSpeech = meetingSuccess.meetingRecord[0]?.speechRecord.at(-1);
  if (lastSpeech === undefined) throw new Error("見本の発言がない");
  await expect(page.locator("li[data-role]").last()).toContainText(
    lastSpeech.speech.slice(-10).trim(),
  );
});

for (const { reducedMotion, isTilted } of [
  { reducedMotion: "no-preference", isTilted: true },
  { reducedMotion: "reduce", isTilted: false },
] as const) {
  test(`[11712] 動きの設定が ${reducedMotion} のとき、議事進行の付箋を傾け${isTilted ? "る" : "ない"}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(MEETING_URL);

    const chair = page.locator('[data-role="chair"]').first();
    await expect(chair.locator('[data-slot="sticky-note"]')).toHaveCSS(
      "transform",
      // skewY(-1deg)
      isTilted ? /^matrix\(1, -0\.0174/ : "none",
    );
  });
}

test("[11712] 議事進行を会話の幅いっぱいに出し、「原文」を右に寄せる", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(MEETING_URL);
  const list = page.getByRole("list", { name: "発言" });
  const chair = list.locator('[data-role="chair"]').first();
  await expect(chair).toBeVisible();

  const listBox = await list.boundingBox();
  const chairBox = await chair.boundingBox();
  const sourceBox = await chair
    .getByRole("link", { name: /^原文/ })
    .boundingBox();
  if (!listBox || !chairBox || !sourceBox)
    throw new Error("発言が表示されていない");
  expect(chairBox.width).toBeCloseTo(listBox.width, 0);
  // 付箋の右の余白は 24px
  expect(
    chairBox.x + chairBox.width - (sourceBox.x + sourceBox.width),
  ).toBeCloseTo(24, 0);
});

test("[11712] 幅360で議事進行が長くても、傾いた付箋が画面からはみ出さない", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("https://kokkai.ndl.go.jp/api/meeting?*", async (route) => {
    const body = JSON.stringify(meetingSuccess).replace(
      "これより会議を開きます。",
      "これより会議を開きます。".repeat(300),
    );
    await route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      contentType: "application/json",
      body,
    });
  });
  await page.goto(MEETING_URL);
  const chairBox = await page
    .locator('[data-role="chair"]')
    .first()
    .boundingBox();
  expect(chairBox?.height ?? 0).toBeGreaterThan(2000);
  // 長くても左右にずれず、文字が切れない
  expect(chairBox?.x).toBeCloseTo(16, 0);
  const note = await page
    .locator('[data-slot="sticky-note"]')
    .first()
    .boundingBox();
  expect(note?.x).toBeCloseTo(16, 0);
  expect(note?.width).toBeCloseTo(328, 0);

  expect(
    await page.evaluate<number>("document.documentElement.scrollWidth"),
  ).toBe(360);
});

test("[11713] 会議名の横に「原文」を出し、幅が足りないときは見出しの下に折り返す", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(MEETING_URL);
  const heading = page.getByRole("heading", { level: 1 });
  const source = page.getByRole("link", { name: /^会議録の原文/ });
  await expect(source).toBeVisible();

  const wideHeading = await heading.boundingBox();
  const wideSource = await source.boundingBox();
  if (!wideHeading || !wideSource) throw new Error("見出しが表示されていない");
  expect(wideSource.x).toBeGreaterThan(wideHeading.x + wideHeading.width);
  expect(wideSource.y).toBeLessThan(wideHeading.y + wideHeading.height);

  await page.setViewportSize({ width: 360, height: 800 });
  const narrowHeading = await heading.boundingBox();
  const narrowSource = await source.boundingBox();
  if (!narrowHeading || !narrowSource)
    throw new Error("見出しが表示されていない");
  expect(narrowSource.y).toBeGreaterThanOrEqual(
    narrowHeading.y + narrowHeading.height,
  );
});

test("[11714] テーマの切り替えと最初の発言の間に線を出さず、32px 空ける", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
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
  await page.goto(MEETING_URL);
  const list = page.getByRole("list", { name: "発言" });
  await expect(list).toHaveCSS("border-top-width", "0px");

  const chips = await page
    .getByRole("group", { name: "テーマの絞り込み" })
    .boundingBox();
  const first = await page.locator("li[data-role]").first().boundingBox();
  if (!chips || !first) throw new Error("会議が表示されていない");
  expect(first.y - (chips.y + chips.height)).toBeCloseTo(32, 0);
});

test("[3005][11715] 発言と会議録の原文を、新しいタブで開くリンクがある", async ({
  page,
}) => {
  await page.goto(MEETING_URL);
  const links = page.getByRole("main").getByRole("link", { name: /原文/ });

  await expect(links).toHaveCount(11);
  for (const link of await links.all()) {
    await expect(
      link.locator(".lucide-square-arrow-up-right-exit"),
    ).toHaveCount(1);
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
