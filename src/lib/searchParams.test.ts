import { expect, it } from "vitest";

import {
  DEFAULT_FILTER,
  parseSearchFilter,
  parseSearchParams,
  toFilterParams,
  toFilterQuery,
  toSearchParams,
} from "./searchParams";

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

it("[2201] テーマと検索語が重なったら、テーマを条件にする", () => {
  expect(parseSearchParams({ theme: "prices", q: "物価" })).toEqual({
    kind: "theme",
    theme: "prices",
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
  ] as const) {
    expect(parseSearchParams(toSearchParams(query))).toEqual(query);
  }
});

it("[2502] URL に絞り込みがなければ、院はすべて、会議名は空にする", () => {
  expect(parseSearchFilter({ q: "物価" })).toEqual(DEFAULT_FILTER);
  expect(DEFAULT_FILTER).toEqual({ house: "all", meeting: "" });
});

it("[2502] URL の house、meeting を絞り込みとして読む。会議名は前後の空白を除く", () => {
  expect(
    parseSearchFilter({ house: "衆議院", meeting: " 総務委員会 " }),
  ).toEqual({ house: "衆議院", meeting: "総務委員会" });
});

it("[2502] 絞り込みを URL に書くとき、すべてと空の条件は消す", () => {
  expect(toFilterParams(DEFAULT_FILTER)).toEqual({
    house: undefined,
    meeting: undefined,
  });
  expect(toFilterParams({ house: "参議院", meeting: " 予算委員会 " })).toEqual({
    house: "参議院",
    meeting: "予算委員会",
  });
});

it("[13102] URL に period があっても、絞り込みに期間を持たず、URL に書き戻さない", () => {
  const filter = parseSearchFilter({
    house: "衆議院",
    ...({ period: "3months" } as object),
  });
  expect(filter).toEqual({ house: "衆議院", meeting: "" });
  expect(toFilterParams(filter)).not.toHaveProperty("period");
});

it("[13102] 絞り込みの条件に開始日（from）を付けない", () => {
  expect(toFilterQuery(DEFAULT_FILTER)).toEqual({});
  expect(toFilterQuery({ house: "衆議院", meeting: "総務委員会" })).toEqual({
    nameOfHouse: "衆議院",
    nameOfMeeting: "総務委員会",
  });
});
