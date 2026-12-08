import { expect, it } from "vitest";

import { parseSearchParams, toSearchParams } from "./searchParams";

it("[2201] 検索語は前後の空白を除いて、URL の q に入れる", () => {
  expect(toSearchParams({ kind: "keyword", q: "  奨学金 " })).toEqual({
    q: "奨学金",
  });
});

it("[2201] URL の q を、キーワードの検索条件として読む", () => {
  expect(parseSearchParams({ q: " 奨学金 " })).toEqual({
    kind: "keyword",
    q: "奨学金",
  });
});

it("[2201] テーマ、検索語、発言者名の順に、先にあるものを条件にする", () => {
  expect(
    parseSearchParams({ theme: "prices", q: "物価", speaker: "山田" }),
  ).toEqual({ kind: "theme", theme: "prices" });
  expect(parseSearchParams({ q: "物価", speaker: "山田" })).toEqual({
    kind: "keyword",
    q: "物価",
  });
  expect(parseSearchParams({ speaker: "山田" })).toEqual({
    kind: "speaker",
    speaker: "山田",
  });
});

it("[2201] 空の検索語や条件のない URL は、条件なしとして読む", () => {
  expect(parseSearchParams({ q: "  " })).toBeNull();
  expect(parseSearchParams({})).toBeNull();
});

it("[2201] 読んだ条件を URL に戻すと、同じ条件になる", () => {
  for (const query of [
    { kind: "theme", theme: "pension" },
    { kind: "keyword", q: "防災 予算" },
    { kind: "speaker", speaker: "徳永エリ" },
  ] as const) {
    expect(parseSearchParams(toSearchParams(query))).toEqual(query);
  }
});
