import type { CSSProperties, ReactNode } from "react";

type StickyNoteProps = {
  children: ReactNode;
};

// テーマの色のうち、黄色に近い年金の色を借りる
const NOTE_COLORS = {
  "--note-accent": "var(--theme-pension-accent)",
} as CSSProperties;

// テープの付いた付箋。幅と余白は置く側で決める。動きを減らす設定では傾けない（DESIGN.md 6-5）。
// 回すと、長い文では高さに応じて左右にずれて画面からはみ出すため、縦だけをずらして傾ける
export function StickyNote({ children }: StickyNoteProps) {
  return (
    <div
      data-slot="sticky-note"
      style={NOTE_COLORS}
      className="relative rounded-sm bg-theme-pension text-theme-pension-foreground shadow-md motion-safe:-skew-y-1"
    >
      <span
        className="absolute -top-2 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-3 bg-(--note-accent)/60 shadow-sm"
        aria-hidden="true"
      />
      {children}
    </div>
  );
}
