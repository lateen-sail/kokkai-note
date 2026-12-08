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
