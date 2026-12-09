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

it("[2502] URL に絞り込みがなければ、期間と院はすべて、会議名は空にする", () => {
  expect(parseSearchFilter({ q: "物価" })).toEqual(DEFAULT_FILTER);
  expect(DEFAULT_FILTER).toEqual({ period: "all", house: "all", meeting: "" });
});

it("[2502] URL の period、house、meeting を絞り込みとして読む。会議名は前後の空白を除く", () => {
  expect(
    parseSearchFilter({
      period: "3months",
      house: "衆議院",
      meeting: " 総務委員会 ",
    }),
  ).toEqual({ period: "3months", house: "衆議院", meeting: "総務委員会" });
});

it("[2502] 絞り込みを URL に書くとき、すべてと空の条件は消す", () => {
  expect(toFilterParams(DEFAULT_FILTER)).toEqual({
    period: undefined,
    house: undefined,
    meeting: undefined,
  });
  expect(
    toFilterParams({
      period: "1year",
      house: "参議院",
      meeting: " 予算委員会 ",
    }),
  ).toEqual({ period: "1year", house: "参議院", meeting: "予算委員会" });
});

it("[2501] 期間は今日から数えた開始日にし、終わりの日は付けない", () => {
  const today = new Date(2026, 9, 29);
  expect(
    toFilterQuery({ ...DEFAULT_FILTER, period: "3months" }, today),
  ).toEqual({
    from: "2026-07-29",
  });
  expect(toFilterQuery({ ...DEFAULT_FILTER, period: "1year" }, today)).toEqual({
    from: "2025-10-29",
  });
});

it("[2501] 月の日数が足りないときは、その月の末日から数える", () => {
  expect(
    toFilterQuery(
      { ...DEFAULT_FILTER, period: "3months" },
      new Date(2026, 4, 31),
    ),
  ).toEqual({ from: "2026-02-28" });
});

it("[2501] 院がすべてのときは nameOfHouse を付けず、両院も結果に含める", () => {
  const today = new Date(2026, 9, 29);
  expect(toFilterQuery(DEFAULT_FILTER, today)).toEqual({});
  expect(
    toFilterQuery(
      { period: "all", house: "衆議院", meeting: "総務委員会" },
      today,
    ),
  ).toEqual({ nameOfHouse: "衆議院", nameOfMeeting: "総務委員会" });
});
