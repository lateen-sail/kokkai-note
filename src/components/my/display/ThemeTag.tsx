import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import type { Theme } from "@/lib/themes";

// text-caption（大きさ）とテーマの文字色を同じ種類とみなして消さないよう、cn でまとめない
const TAG_CLASS =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-bold inset-ring-[1.5px] inset-ring-transparent transition-shadow duration-150 ease-out hover:inset-ring-(--theme-accent) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

type ThemeTagProps = {
  theme: Theme;
};

// テーマの検索結果へのリンク。色だけで区別しないよう、アイコンとテーマ名を必ず添える（NFR-015）
export function ThemeTag({ theme }: ThemeTagProps) {
  const Icon = theme.icon;
  // ホバーの縁の差し色。クラスを組み立てると Tailwind が拾えないため、変数で渡す。
  // --color-* は @theme inline で CSS の変数として出力されないため、variables.css の値を参照する
  const accent = {
    "--theme-accent": `var(--theme-${theme.id}-accent)`,
  } as CSSProperties;

  return (
    <Link
      to="/search"
      search={{ theme: theme.id }}
      style={accent}
      className={[TAG_CLASS, theme.color.surface, theme.color.text].join(" ")}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {theme.name}
    </Link>
  );
}
