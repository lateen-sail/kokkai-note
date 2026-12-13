import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./support/test";

// 全画面。見出しが出たあと、取得した結果の描画を待ってから検査する
const PAGES = [
  { path: "./", heading: "どのテーマから読む？" },
  { path: "./search?theme=prices", heading: "物価・賃金" },
  { path: "./search?q=物価", heading: "物価" },
  { path: "./meetings", heading: "最近の会議" },
  {
    path: "./meetings/122204024X00720261106",
    heading: "衆議院 議院運営委員会",
  },
  { path: "./about", heading: "このアプリについて" },
  { path: "./no-such-page", heading: "ページが見つかりません" },
];

const openPage = async (page: Page, path: string, heading: string) => {
  await page.goto(path);
  await expect(
    page.getByRole("heading", { level: 1, name: heading }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
};

for (const { path, heading } of PAGES) {
  test(`[403] ${path} は WCAG 2.2 AA を満たす @a11y`, async ({ page }) => {
    await openPage(page, path, heading);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test(`[3703] ${path} の文字と背景のコントラスト比が 4.5:1 以上 @a11y`, async ({
    page,
  }) => {
    await openPage(page, path, heading);
    const results = await new AxeBuilder({ page })
      .withRules(["color-contrast"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

// axe は、プレースホルダーと、グラデーションや疑似要素の上の文字を判定しない。
// 色を canvas で sRGB に直し、重ねた色でコントラスト比を計算する
const CONTRAST_HELPERS = `
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (color) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = ([r, g, b, a], [br, bg, bb]) =>
    [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a)];
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (fg, bg) => {
    const base = rgba(bg);
    const [l1, l2] = [luminance(over(rgba(fg), base)), luminance(base)].sort((x, y) => y - x);
    return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
  };
`;

test("[3703] 入力欄のプレースホルダーのコントラスト比が 4.5:1 以上 @a11y", async ({
  page,
}) => {
  await openPage(page, "./search?q=物価", "物価");
  await page.getByText("絞り込み").click();

  const ratios = await page.evaluate<
    { placeholder: string; ratio: number }[]
  >(`(() => {
    ${CONTRAST_HELPERS}
    const backgroundOf = (el) => {
      for (let node = el; node; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor;
        if (rgba(color)[3] > 0) return color;
      }
      return "#ffffff";
    };
    return [...document.querySelectorAll("input[placeholder]")].map((el) => ({
      placeholder: el.placeholder,
      ratio: ratio(getComputedStyle(el, "::placeholder").color, backgroundOf(el)),
    }));
  })()`);

  expect(ratios.length).toBeGreaterThan(0);
  expect(ratios.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
});

test("[3703] 補足の文字色が、使う背景の全てで 4.5:1 以上 @a11y", async ({
  page,
}) => {
  await openPage(page, "./", "どのテーマから読む？");

  // 補足の文字を置く背景：ページ、方眼の線、入力欄、ホバーとフォーカスの行
  const ratios = await page.evaluate<{ bg: string; ratio: number }[]>(`(() => {
    ${CONTRAST_HELPERS}
    const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return ["--color-background", "--color-grid-line", "--color-muted", "--color-subtle"].map((bg) => ({
      bg,
      ratio: ratio(token("--color-subtle-foreground"), token(bg)),
    }));
  })()`);

  expect(ratios.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
});
