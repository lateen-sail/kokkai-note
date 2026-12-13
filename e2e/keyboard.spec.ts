import { expect, test } from "./support/test";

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

// 1つの画面で Tab を押す回数の上限。会議の画面の発言の数より多くする
const MAX_TABS = 200;

type FocusState = {
  key: string;
  label: string;
  visible: boolean;
};

// e2e の型の設定に DOM がないため、式を文字列で渡す。
// フォーカスの見た目は、要素、::after（カード全体のリンク）、親（入力欄の枠）の
// 輪郭線（outline）か、ring の影（box-shadow）で示す。
// フォーカスを外したときと比べ、どれかが変われば見えるとみなす
const READ_FOCUS = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const look = () => [
    getComputedStyle(el),
    getComputedStyle(el, "::after"),
    getComputedStyle(el.parentElement),
    getComputedStyle(el.parentElement.parentElement),
  ].map((s) => [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow].join(" ")).join("|");
  const focused = look();
  el.blur();
  const blurred = look();
  el.focus({ focusVisible: true });
  const path = [];
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    path.unshift([...node.parentElement.children].indexOf(node));
  }
  return {
    key: path.join("."),
    label: (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40),
    visible: focused !== blurred,
  };
})()`;

// Tab で移れるはずの要素。見えていて、無効でなく、tabindex が -1 でないもの。
// 閉じた details の中身は、summary で開いてから移るので数えない
const COUNT_FOCUSABLE = `[...document.querySelectorAll(
  'a[href], button, input, select, textarea, summary, [tabindex]'
)].filter((el) =>
  !el.disabled &&
  el.getAttribute("tabindex") !== "-1" &&
  !el.closest("[inert], [aria-hidden='true']") &&
  !(el.closest("details:not([open])") && el.tagName !== "SUMMARY") &&
  el.getClientRects().length > 0 &&
  getComputedStyle(el).visibility !== "hidden"
).length`;

for (const { path, heading } of PAGES) {
  test(`[3704] ${path} は、全ての操作に Tab で移れ、フォーカスが見える`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    const visited = new Map<string, FocusState>();
    for (let i = 0; i < MAX_TABS; i += 1) {
      await page.keyboard.press("Tab");
      const state = await page.evaluate<FocusState | null>(READ_FOCUS);
      if (!state) continue;
      if (visited.has(state.key)) break;
      visited.set(state.key, state);
    }

    const invisible = [...visited.values()]
      .filter(({ visible }) => !visible)
      .map(({ label }) => label);
    expect(invisible).toEqual([]);
    expect(visited.size).toBe(await page.evaluate(COUNT_FOCUSABLE));
  });
}
