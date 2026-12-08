import type { Speech } from "@/types/kokkai";

export type SpeakerRole = "question" | "answer" | "chair";

// 本文の冒頭の「○委員長（山田太郎君）」の、名前の前の肩書き
const HEADING_TITLE = /^○([^（\s]+)（/;

// 議事進行をする肩書き。役職（speakerPosition）は空のため、本文の冒頭で見分ける
const CHAIR_TITLES = new Set([
  "議長",
  "副議長",
  "仮議長",
  "委員長",
  "委員長代理",
  "小委員長",
  "会長",
  "会長代理",
  "主査",
  "分科会長",
]);

// 役職のある発言者（大臣、政府参考人、参考人など）は答弁、ない発言者は質問にする（adr/20261208-classify-speaker-role-in-lib.md）
export function getSpeakerRole(speech: Speech): SpeakerRole {
  const title = HEADING_TITLE.exec(speech.text)?.[1];
  if (title !== undefined && CHAIR_TITLES.has(title)) return "chair";
  return speech.position === undefined ? "question" : "answer";
}
