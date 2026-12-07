import type { CSSProperties } from "react";

import type { Theme } from "@/lib/themes";

// 0% から 100% へ伸ばして線を引く。ホバーできない端末では最初から引いておく（DESIGN.md 6-4）
const MARK_CLASS =
  "bg-transparent bg-linear-to-r from-(--marker-color) to-(--marker-color) bg-size-[100%_45%] bg-bottom-left bg-no-repeat text-inherit transition-[background-size] duration-300 ease-out-soft [@media(hover:hover)]:bg-size-[0%_45%] group-hover:bg-size-[100%_45%] group-focus-within:bg-size-[100%_45%]";

type HighlightProps = {
  text: string;
  words: string[];
  theme?: Theme;
};

type TextPart = { text: string; isMatch: boolean };

function escapeRegExp(word: string) {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// 長い語から探し、「最低賃金」の中の「賃金」で短く区切らないようにする
function splitByWords(text: string, words: string[]): TextPart[] {
  const targets = [...new Set(words.filter((word) => word !== ""))]
    .toSorted((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (targets.length === 0) return [{ text, isMatch: false }];

  const pattern = new RegExp(`(${targets.join("|")})`, "g");
  // 区切りの丸括弧で捕まえた語は、奇数番目に入る
  return text
    .split(pattern)
    .map((part, index) => ({ text: part, isMatch: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}

// 本文は原文のまま出し、一致した語にだけマーカーを引く
export function Highlight({ text, words, theme }: HighlightProps) {
  const color = {
    "--marker-color": theme
      ? `var(--color-theme-${theme.id})`
      : "var(--color-highlight)",
  } as CSSProperties;

  return splitByWords(text, words).map((part, index) =>
    part.isMatch ? (
      <mark key={index} style={color} className={MARK_CLASS}>
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
