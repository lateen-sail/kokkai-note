import { describe, expect, it } from "vitest";

import { pageHead } from "@/lib/pageHead";

describe("pageHead", () => {
  it("[12301] 載せる画面には、題と説明文を付け、noindex を付けない", () => {
    expect(
      pageHead({ title: "最近の会議", description: "説明", isIndexed: true }),
    ).toEqual({
      meta: [
        { title: "最近の会議 - 国会ノート" },
        { name: "description", content: "説明" },
      ],
    });
  });

  it("[12301] 題を省くと、ホームの題にする", () => {
    expect(pageHead({ isIndexed: true }).meta).toEqual([
      { title: "国会ノート - 国会の発言をテーマから読む" },
    ]);
  });

  it("[12302] 載せない画面には、noindex を付ける", () => {
    expect(pageHead({ title: "会議", isIndexed: false }).meta).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });
  });
});
