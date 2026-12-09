import { readFile } from "node:fs/promises";
import path from "node:path";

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

test("[2102] 画面の上部に、テーマ名、件数、テーマのタグが並ぶ", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");

  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: "物価・賃金" }),
  ).toBeVisible();
  await expect(main.getByText("144,750 件の発言")).toBeVisible();
  await expect(main.getByRole("link", { name: "物価・賃金" })).toBeVisible();
});

test("[2101] 0件のときは、条件に合う発言がないことを表示する", async ({
  page,
  mockApi,
}) => {
  await mockApi("speech", "empty");
  await page.goto("./search?theme=prices");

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
    new RegExp(`/kokkai-note/search\\?q=${encodeURIComponent("地方創生")}$`),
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

test("[2401] 発言カードの発言者名を押すと、見出しが「発言者：<名前>」の検索結果へ移る", async ({
  page,
}) => {
  await page.goto("./search?theme=prices");

  const list = page.getByRole("list", { name: "物価・賃金の発言" });
  const speakerLink = list.getByRole("link", { name: "藤井比早之" }).first();
  await speakerLink.click();

  await expect(page).toHaveURL(/\/search\?speaker=/);
  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: "発言者：藤井比早之" }),
  ).toBeVisible();
  await expect(
    page.getByRole("list", { name: "藤井比早之の発言" }).getByRole("article"),
  ).toHaveCount(3);
});
