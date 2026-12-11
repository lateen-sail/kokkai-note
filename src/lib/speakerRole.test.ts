import { expect, it } from "vitest";

import type { Speech } from "@/types/kokkai";

import { getSpeakerRole } from "./speakerRole";

const base: Speech = {
  id: "1",
  meetingId: "m",
  house: "参議院",
  meetingName: "予算委員会",
  date: "2026-10-19",
  order: 1,
  speaker: "山田花子",
  text: "",
  url: "https://kokkai.ndl.go.jp/",
};

it("[2101] 役職のない発言者は質問にする", () => {
  expect(
    getSpeakerRole({ ...base, text: "○徳永エリ君　物価について伺います。" }),
  ).toBe("question");
});

it("[2101] 大臣や参考人など、役職のある発言者は答弁にする", () => {
  for (const [position, text] of [
    ["外務大臣", "○国務大臣（茂木敏充君）　お答えします。"],
    ["財務副大臣", "○副大臣（進藤金日子君）　お答えします。"],
    ["日本銀行総裁", "○参考人（植田和男君）　お答えします。"],
    ["財務省主税局長", "○政府参考人（青木孝徳君）　お答えします。"],
  ] as const) {
    expect(getSpeakerRole({ ...base, position, text })).toBe("answer");
  }
});

it("[2101] 委員長や議長など、議事進行の発言は議事進行にする", () => {
  for (const text of [
    "○委員長（藤川政人君）　これより会議を開きます。",
    "○委員長代理（山田太郎君）　速記を止めてください。",
    "○議長（関口昌一君）　これより会議を開きます。",
    "○副議長（長浜博行君）　休憩いたします。",
    "○主査（鈴木一郎君）　これより分科会を開きます。",
  ]) {
    expect(getSpeakerRole({ ...base, text })).toBe("chair");
  }
});

it("[3002] 衆議院の会議録で、姓の付いた委員長や会長などの発言も議事進行にする", () => {
  for (const [speaker, text] of [
    ["坂本哲志", "○坂本委員長　これより会議を開きます。"],
    ["坂本哲志", "○坂本小委員長　これより会議を開きます。"],
    ["坂本哲志", "○坂本（哲）委員長代理　速記を止めてください。"],
    ["古屋圭司", "○古屋会長　これより会議を開きます。"],
    ["牧島かれん", "○牧島主査　これより会議を開きます。"],
  ] as const) {
    expect(getSpeakerRole({ ...base, house: "衆議院", speaker, text })).toBe(
      "chair",
    );
  }
});

it("[3002] 衆議院の会議録で、委員、大臣、参考人などの発言は議事進行にしない", () => {
  expect(
    getSpeakerRole({ ...base, text: "○山田（花）委員　会長に伺います。" }),
  ).toBe("question");
  expect(
    getSpeakerRole({
      ...base,
      speaker: "築山信彦",
      position: "衆議院事務総長",
      text: "○築山事務総長　御説明します。",
    }),
  ).toBe("answer");
  // ほかの委員会の委員長の報告は、この会議の議事進行ではない
  expect(
    getSpeakerRole({
      ...base,
      speaker: "菅家一郎",
      text: "○菅家環境委員長　御報告します。",
    }),
  ).toBe("question");
});

it("[2101] 役職に委員長を含む大臣は、議事進行ではなく答弁にする", () => {
  expect(
    getSpeakerRole({
      ...base,
      position: "国家公安委員会委員長",
      text: "○国務大臣（葉梨康弘君）　お答えします。",
    }),
  ).toBe("answer");
});
