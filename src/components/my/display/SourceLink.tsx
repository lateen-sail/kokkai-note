import { SquareArrowUpRightExit } from "lucide-react";

type SourceLinkProps = {
  href: string;
  target: "speech" | "meeting";
};

// 会議録検索システムの原文へのリンク。新しいタブで開く（FR-006）。文字の色は、置く場所の色に合わせる
export function SourceLink({ href, target }: SourceLinkProps) {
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
      className="inline-flex min-h-11 items-center gap-1 rounded-sm text-caption underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      原文
      <SquareArrowUpRightExit className="size-3" aria-hidden="true" />
    </a>
  );
}
