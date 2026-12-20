import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Page } from "@playwright/test";

import { expect, test } from "./support/test";

test("[2101] テーマの検索結果を開くと、テーマの語を含む発言がカードで並ぶ", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");

  const list = page.getByRole("list", { name: "物価・賃金の発言" });
  // 見本の発言は3件で、発言者はどれも大臣
  await expect(list.getByRole("article")).toHaveCount(3);
  await expect(list.getByRole("article").first()).toContainText("答弁");
  await expect(list.locator("mark").first()).toHaveText("物価");
});

test("[2102][11706] 画面の上部に、テーマ名と件数だけが並ぶ", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");

  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: "物価・賃金" }),
  ).toBeVisible();
  await expect(main.getByText("144,750 件の発言")).toBeVisible();
  await expect(main.getByRole("link", { name: "物価・賃金" })).toHaveCount(0);
});

test("[2101] 0件のときは、条件に合う発言がないことを表示する", async ({
  page,
  mockApi,
}) => {
  await mockApi("speech", "empty");
  await page.goto("./search?q=物価");

  await expect(page.getByText("条件に合う発言はありません")).toBeVisible();
  await expect(page.getByText("0 件の発言")).toBeVisible();
});

test("[2201] サイドバーの検索欄で検索すると、検索語を含む発言が並ぶ", async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    "検索欄はモバイルのメニューの中にあり、[1702] で確かめる",
  );
  await page.goto("./");

  const searchbox = page.getByRole("complementary").getByRole("searchbox");
  await searchbox.fill(" 地方創生 ");
  await searchbox.press("Enter");

  await expect(page).toHaveURL(
    new RegExp(`/search\\?q=${encodeURIComponent("地方創生")}$`),
  );
  const list = page.getByRole("list", { name: "地方創生の発言" });
  await expect(list.getByRole("article")).toHaveCount(3);
  await expect(list.locator("mark").first()).toHaveText("地方創生");
});

test("[2202] 検索結果の見出しに、検索語と件数を出す", async ({ page }) => {
  await page.goto("./search?q=地方創生");

  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: "地方創生" }),
  ).toBeVisible();
  await expect(main.getByText("144,750 件の発言")).toBeVisible();
});

test("[2301] 「もっと見る」を押すと続きの発言が末尾に足され、続きがなくなるとボタンが消える", async ({
  page,
}) => {
  const fixture = JSON.parse(
    await readFile(path.resolve("fixtures/kokkai/speech/success.json"), "utf8"),
  ) as { speechRecord: Record<string, unknown>[] };
  const [record] = fixture.speechRecord;
  const total = 25;
  await page.route("https://kokkai.ndl.go.jp/api/speech?*", async (route) => {
    const start = Number(
      new URL(route.request().url()).searchParams.get("startRecord") ?? "1",
    );
    const count = Math.min(20, total - start + 1);
    // 続きの取得中のスケルトンを確かめられるよう、続きだけ遅らせる
    if (start > 1) await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      json: {
        ...fixture,
        numberOfRecords: total,
        numberOfReturn: count,
        startRecord: start,
        nextRecordPosition: start + count > total ? null : start + count,
        speechRecord: Array.from({ length: count }, (_, index) => ({
          ...record,
          speechID: `speech-${String(start + index)}`,
        })),
      },
    });
  });
  await page.goto("./search?q=物価");

  const list = page.getByRole("list", { name: "物価の発言" });
  await expect(list.getByRole("article")).toHaveCount(20);
  await page.getByRole("button", { name: "もっと見る" }).click();

  await expect(
    list.locator('[data-slot="speech-card-skeleton"]').first(),
  ).toBeVisible();
  await expect(list.getByRole("article")).toHaveCount(25);
  await expect(list.locator('[data-slot="speech-card-skeleton"]')).toHaveCount(
    0,
  );
  await expect(page.getByRole("button", { name: "もっと見る" })).toHaveCount(0);
  await expect(list.getByRole("listitem").nth(20)).toBeFocused();
});

test("[11904] テーマの「もっと見る」を押すと、続きが API から足され、同じ発言が2回出ない", async ({
  page,
}) => {
  const fixture = JSON.parse(
    await readFile(path.resolve("fixtures/kokkai/speech/success.json"), "utf8"),
  ) as { speechRecord: Record<string, unknown>[] };
  const starts: (string | null)[] = [];
  await page.route("https://kokkai.ndl.go.jp/api/speech?*", async (route) => {
    starts.push(new URL(route.request().url()).searchParams.get("startRecord"));
    // 毎日のデータの3件と同じ発言に続けて、新しい2件を返す
    await route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      json: {
        ...fixture,
        nextRecordPosition: null,
        speechRecord: [
          ...fixture.speechRecord,
          { ...fixture.speechRecord[0], speechID: "next-1" },
          { ...fixture.speechRecord[0], speechID: "next-2" },
        ],
      },
    });
  });
  await page.goto("./search?theme=prices");
  const list = page.getByRole("list", { name: "物価・賃金の発言" });
  await expect(list.getByRole("article")).toHaveCount(3);

  await page.getByRole("button", { name: "もっと見る" }).click();

  await expect(list.getByRole("article")).toHaveCount(5);
  expect(starts).toEqual(["4"]);
});

test("[11601] 発言カードの発言者名は、リンクのない文字で表示する", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");

  const list = page.getByRole("list", { name: "物価・賃金の発言" });
  await expect(
    list.getByText("藤井比早之", { exact: true }).first(),
  ).toBeVisible();
  await expect(list.getByRole("link", { name: "藤井比早之" })).toHaveCount(0);
});

test("[11602] 廃止した speaker の URL は、条件のない検索結果の画面を表示する", async ({
  page,
}) => {
  await page.goto("./search?speaker=藤井比早之");

  await expect(
    page
      .getByRole("main")
      .getByRole("heading", { level: 1, name: "検索結果", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("[2502][13102] 絞り込みの条件が URL に入り、再読み込みしても条件と結果が保たれる。period は残らない", async ({
  page,
}) => {
  const requests: URL[] = [];
  page.on("request", (request) => {
    if (request.url().startsWith("https://kokkai.ndl.go.jp/api/speech")) {
      requests.push(new URL(request.url()));
    }
  });
  // 期間の絞り込みがあったころに共有された URL
  await page.goto("./search?theme=prices&period=1year");

  await expect(page.getByRole("combobox", { name: "期間" })).toHaveCount(0);
  await page.getByRole("combobox", { name: "院" }).selectOption("衆議院");
  const meeting = page.getByRole("searchbox", { name: "会議名" });
  await meeting.fill("総務委員会");
  await meeting.press("Enter");

  await expect(page).toHaveURL(/house=/);
  await expect(page).toHaveURL(/meeting=/);
  await expect(page).not.toHaveURL(/period=/);
  // 提供元の負担を抑えるため、条件を変えるたびの取得は3秒ずつ空けて順に行われる（NFR-019）
  await expect(page.getByText("144,750 件の発言", { exact: true })).toBeVisible(
    { timeout: 15_000 },
  );

  requests.length = 0;
  await page.reload();

  await expect(
    page.getByText("144,750 件の発言", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("combobox", { name: "院" })).toHaveValue(
    "衆議院",
  );
  await expect(page.getByRole("searchbox", { name: "会議名" })).toHaveValue(
    "総務委員会",
  );
  await expect(
    page.getByRole("list", { name: "物価・賃金の発言" }).getByRole("article"),
  ).toHaveCount(3);
  // 再読み込みの後の取得は、保存した結果か、同じ条件での取り直しになる
  for (const request of requests) {
    expect(request.searchParams.get("nameOfHouse")).toBe("衆議院");
    expect(request.searchParams.get("nameOfMeeting")).toBe("総務委員会");
    expect(request.searchParams.has("from")).toBe(false);
  }
});

test("[11707][11708] 絞り込みの欄を開く操作なしで表示し、矢印を右端から 8px 空ける", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");

  await expect(page.getByRole("searchbox", { name: "会議名" })).toBeVisible();
  const select = page.getByRole("combobox", { name: "院" });
  await expect(select).toHaveCSS("appearance", "none");
  const selectBox = await select.boundingBox();
  const iconBox = await select
    .locator("xpath=../*[name()='svg']")
    .boundingBox();
  if (!selectBox || !iconBox) throw new Error("絞り込みが表示されていない");
  expect(
    selectBox.x + selectBox.width - (iconBox.x + iconBox.width),
  ).toBeCloseTo(8, 0);
});

test("[13104] 絞り込みの欄は、見た目の高さが 2.25rem、角丸が radius-sm で、押せる領域が 2.75rem 四方以上ある", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");

  for (const [label, field] of [
    ["院", page.getByRole("combobox", { name: "院" })],
    ["会議名", page.getByRole("searchbox", { name: "会議名" })],
  ] as const) {
    const box = await field.boundingBox();
    if (!box) throw new Error("絞り込みが表示されていない");
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    // 見た目の面は、欄を包む要素の ::before に描く。e2e の型の設定に DOM がないため、式を文字列で渡す
    const surface = await page.evaluate(`(() => {
      const field = document.querySelector('[aria-label="${label}"]');
      const style = getComputedStyle(field.parentElement, "::before");
      return { height: style.height, radius: style.borderTopLeftRadius };
    })()`);
    expect(surface).toEqual({ height: "36px", radius: "4px" });
  }
});

test("[13105] 絞り込みを一覧の上に置き、「新しい順」と同じ行に並べる", async ({
  page,
  isMobile,
}) => {
  await page.goto("./search?theme=prices");

  const filters = await page
    .getByRole("group", { name: "発言の絞り込み" })
    .boundingBox();
  const sort = await page.getByText("新しい順").boundingBox();
  const list = await page
    .getByRole("list", { name: "物価・賃金の発言" })
    .boundingBox();
  if (!filters || !sort || !list)
    throw new Error("一覧の上部が表示されていない");
  expect(filters.y + filters.height).toBeLessThanOrEqual(list.y);
  if (isMobile) {
    // 幅が狭いと、並び順は次の行の右に回る
    expect(sort.y).toBeGreaterThanOrEqual(filters.y + filters.height);
  } else {
    expect(
      Math.abs(sort.y + sort.height / 2 - (filters.y + filters.height / 2)),
    ).toBeLessThan(4);
  }
});

test("[11705] 発言カードのどこを押しても会議の画面へ移り、キーボードではフォーカスの枠が見える", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");
  const card = page.getByRole("article").first();
  const link = card.getByRole("link", { name: /の会議を開く$/ });

  await link.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).not.toHaveCSS("box-shadow", "none");

  // 文字の上にはカード全体のリンクが重なるため、重なりを確かめずに、その位置を押す
  await card.getByText("藤井比早之", { exact: true }).click({ force: true });
  await expect(page).toHaveURL(/\/meetings\/[^/]+\?theme=prices$/);
});

const LONG_SPEECH = "長い発言です。".repeat(60);

// 見本の1件目の本文を差し替えて、検索結果を開く
const openWithSpeech = async (page: Page, speech: string) => {
  const fixture = JSON.parse(
    await readFile(path.resolve("fixtures/kokkai/speech/success.json"), "utf8"),
  ) as { speechRecord: Record<string, unknown>[] };
  await page.route("https://kokkai.ndl.go.jp/api/speech?*", (route) =>
    route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      json: {
        ...fixture,
        speechRecord: [{ ...fixture.speechRecord[0], speech }],
      },
    }),
  );
  await page.goto("./search?q=物価");
  return page.getByRole("article");
};

test("[13501] 5行以内の発言には「続きを見る」を出さない", async ({ page }) => {
  const card = await openWithSpeech(page, "短い発言です。");
  await expect(card.getByText("短い発言です。")).toBeVisible();
  await expect(card.getByRole("button", { name: "続きを見る" })).toHaveCount(0);
});

test("[13501][13503] 5行を超える発言は5行に切り、小さな文字の「続きを見る」を出す", async ({
  page,
  isMobile,
}) => {
  const card = await openWithSpeech(page, LONG_SPEECH);
  const more = card.getByRole("button", { name: "続きを見る" });
  await expect(more).toHaveCSS("font-size", "12px");
  // 行の高さ 25.2px の5行分
  const body = await card.locator("p").first().boundingBox();
  expect(body?.height).toBeCloseTo(126, 0);
  // 日付の行と同じ色で、ホバーで下線が付く
  const color = await page.evaluate<string>(
    `getComputedStyle(document.querySelector("article a[target=_blank]")).color`,
  );
  await expect(more).toHaveCSS("color", color);
  await expect(more).toHaveCSS("text-decoration-line", "none");
  // タッチの画面にはホバーがない
  if (isMobile) return;
  await more.hover();
  await expect(more).toHaveCSS("text-decoration-line", "underline");
});

test("[13502] 「続きを見る」を押すと、会議の画面へ移らずに全文を表示し、本文にフォーカスを移す", async ({
  page,
}) => {
  const card = await openWithSpeech(page, LONG_SPEECH);
  const url = page.url();
  const more = card.getByRole("button", { name: "続きを見る" });
  await more.click();

  await expect(more).toHaveCount(0);
  const body = card.locator("p").first();
  await expect(body).toBeFocused();
  await expect(body).toHaveText(LONG_SPEECH);
  expect((await body.boundingBox())?.height).toBeGreaterThan(126);
  expect(page.url()).toBe(url);
});

test("[13504] 日付から会議名までの行を押すと、原文を新しいタブで開く", async ({
  page,
  context,
}) => {
  const card = await openWithSpeech(page, "短い発言です。");
  await context.route("https://kokkai.ndl.go.jp/txt/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "原文" }),
  );
  await expect(card.getByRole("link", { name: /原文/ })).toHaveCount(1);
  const popup = page.waitForEvent("popup");
  await card.locator("time").click();

  expect((await popup).url()).toMatch(/^https:\/\/kokkai\.ndl\.go\.jp\/txt\//);
  await expect(page).toHaveURL(/\/search/);
});

test("[13505] 「続きを見る」と原文へのリンクは、押せる領域が 2.75rem 四方以上ある", async ({
  page,
}) => {
  const card = await openWithSpeech(page, LONG_SPEECH);
  await expect(card.getByRole("button", { name: "続きを見る" })).toBeVisible();

  for (const target of [
    card.getByRole("button", { name: "続きを見る" }),
    card.getByRole("link", { name: /原文/ }),
  ]) {
    const box = await target.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
});

test("[11707] 幅360でも、絞り込みの欄が横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("./search?theme=prices");
  await expect(page.getByRole("article").first()).toBeVisible();

  expect(
    await page.evaluate<number>("document.documentElement.scrollWidth"),
  ).toBe(360);
});
