import { SquareArrowUpRightExit } from "lucide-react";

type SourceLinkProps = {
  href: string;
  target: "speech" | "meeting";
  layout?: "inline" | "block";
};

const BASE_CLASS =
  "rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

// inline は文の中に置くため、見た目の高さは変えず、::after で押せる領域を広げる（DESIGN.md 6-5）。
// 下に広げると、本文の高さが増えて折りたたみの判定（Collapsible）が狂うため、上に広げる。
// 発言カードの中では、カード全体のリンクより上に出す
const LAYOUT_CLASSES = {
  inline:
    "relative z-10 py-1 whitespace-nowrap after:absolute after:-inset-x-1 after:-top-5 after:bottom-0",
  block: "inline-flex min-h-11 items-center gap-1",
};

// 会議録検索システムの原文へのリンク。新しいタブで開く（FR-006）。文字の色は、置く場所の色に合わせる
export function SourceLink({
  href,
  target,
  layout = "block",
}: SourceLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={
        target === "meeting"
          ? "会議録の原文（新しいタブで開きます）"
          : "原文（新しいタブで開きます）"
      }
      className={`text-caption ${BASE_CLASS} ${LAYOUT_CLASSES[layout]}`}
    >
      原文
      <SquareArrowUpRightExit
        className={`size-3 ${layout === "inline" ? "ml-1 inline-block align-[-0.125em]" : ""}`}
        aria-hidden="true"
      />
    </a>
  );
}
