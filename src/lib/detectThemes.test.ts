import { expect, it } from "vitest";

import { detectThemes } from "@/lib/detectThemes";
import { THEMES } from "@/lib/themes";
import type { Speech } from "@/types/kokkai";

const createSpeech = (text: string): Speech => ({
  id: text,
  meetingId: "m",
  house: "衆議院",
  meetingName: "予算委員会",
  date: "2026-10-08",
  order: 1,
  speaker: "山田花子",
  text,
  url: "https://kokkai.ndl.go.jp/",
});

it("[3101] 発言にテーマ名の語があるテーマを、テーマの並び順で重ねずに返す", () => {
  expect(
    detectThemes(
      [
        createSpeech("年金と賃金について伺います。"),
        createSpeech("物価についてお答えします。"),
      ],
      THEMES,
    ),
  ).toEqual(["prices", "pension"]);
});

it("[3101] どの語もなければ、空の配列を返す", () => {
  expect(detectThemes([createSpeech("休憩します。")], THEMES)).toEqual([]);
});
