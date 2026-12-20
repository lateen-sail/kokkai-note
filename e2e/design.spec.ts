import type { Locator } from "@playwright/test";

import { expect, test } from "./support/test";

test("[801] Noto Sans JP を自分のオリジンから読み込んで本文に使う", async ({
  page,
  baseURL,
}) => {
  const fontResponse = page.waitForResponse(
    (response) =>
      /noto-sans-jp-.*\.woff2$/.test(response.url()) &&
      response.url().startsWith(new URL(baseURL ?? "").origin),
  );
  await page.goto("/");

  expect((await fontResponse).ok()).toBe(true);
  const body = page.locator("body");
  await expect(body).toHaveCSS("font-family", /^"Noto Sans JP"/);
  await expect(body).toHaveCSS("color", "rgb(47, 53, 64)");
});

test("[802] 画面の背景に方眼が表示される", async ({ page }) => {
  await page.goto("/");

  const body = page.locator("body");
  await expect(body).toHaveCSS("background-image", /linear-gradient/);
  await expect(body).toHaveCSS("background-size", /^24px 24px/);
});

test("[13201] 発言カード、会話、このアプリについての本文を、同じ小さな文字で表示する", async ({
  page,
}) => {
  const expectSpeechText = async (text: Locator) => {
    await expect(text).toHaveCSS("font-size", "14px");
    await expect(text).toHaveCSS("line-height", "25.2px");
    await expect(text).toHaveCSS("letter-spacing", "0.14px");
  };

  await page.goto("./search?theme=prices");
  await expectSpeechText(
    page.getByRole("article").first().locator("p").first(),
  );

  await page.goto("./meetings/122204024X00720261106");
  for (const role of ["chair", "answer"]) {
    await expectSpeechText(
      page.locator(`[data-role="${role}"]`).first().getByText(/^○/),
    );
  }

  await page.goto("./about");
  await expectSpeechText(
    page.getByRole("region", { name: "目的" }).locator("p"),
  );
  await expectSpeechText(page.getByRole("link", { name: /GitHub を開く/ }));
  await expectSpeechText(
    page
      .getByRole("region", { name: "プライバシーポリシー" })
      .getByRole("listitem")
      .first(),
  );
});

for (const { reducedMotion, isTilted } of [
  { reducedMotion: "no-preference", isTilted: true },
  { reducedMotion: "reduce", isTilted: false },
] as const) {
  test(`[11712] 動きの設定が ${reducedMotion} のとき、付箋を傾け${isTilted ? "る" : "ない"}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("./about");

    await expect(page.locator('[data-slot="sticky-note"]')).toHaveCSS(
      "transform",
      // skewY(-1deg)
      isTilted ? /^matrix\(1, -0\.0174/ : "none",
    );
  });
}
