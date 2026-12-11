import { ExternalLink } from "lucide-react";

type SourceLinkProps = {
  href: string;
  label: string;
};

// 会議録検索システムの原文へのリンク。新しいタブで開く（FR-006）
export function SourceLink({ href, label }: SourceLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1 rounded-sm text-caption text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {label}
      <ExternalLink className="size-3" aria-hidden="true" />
      <span className="sr-only">（新しいタブで開きます）</span>
    </a>
  );
}
