import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import type { Theme } from "@/lib/themes";

type ThemeTileProps = {
  theme: Theme;
  // 取得中と、取得に失敗したときは省く
  count?: number | undefined;
  isError: boolean;
};

// 傾き（--tilt）は並べる側で決める。ホバーでまっすぐに戻して浮かせ、動きを減らす設定では傾けない（DESIGN.md 6-4、6-5）
const TILE_CLASS =
  "group relative flex aspect-4/3 rotate-(--tilt) flex-col justify-between rounded-sm p-4 shadow-md transition duration-200 ease-out-soft hover:rotate-0 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:hover:-translate-y-1 motion-reduce:rotate-0";

const TAPE_CLASS =
  "absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 -rotate-3 bg-(--theme-accent)/60 shadow-sm";

const ICON_CLASS =
  "size-6 transition-transform duration-200 ease-out-soft motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-6";

function ThemeCount({ count, isError }: Omit<ThemeTileProps, "theme">) {
  if (count !== undefined) {
    const text = count.toLocaleString("ja-JP");
    return (
      <>
        <span aria-hidden="true">{text}</span>
        {/* 見えない文字の前の空白は読み上げで消えるため、1つの文にまとめる */}
        <span className="sr-only">{`${text} 件`}</span>
      </>
    );
  }
  if (isError) {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">発言数は不明です</span>
      </>
    );
  }
  return (
    <>
      <span
        data-slot="count-skeleton"
        aria-hidden="true"
        className="inline-block h-5 w-16 animate-pulse rounded-full bg-background/70 motion-reduce:animate-none"
      />
      <span className="sr-only">発言数を読み込んでいます</span>
    </>
  );
}

// テーマの付箋。選ぶとテーマの検索結果へ移る（FR-001）
export function ThemeTile({ theme, count, isError }: ThemeTileProps) {
  const Icon = theme.icon;
  const accent = {
    "--theme-accent": `var(--theme-${theme.id}-accent)`,
  } as CSSProperties;
  return (
    <Link
      to="/search"
      search={{ theme: theme.id }}
      style={accent}
      className={[TILE_CLASS, theme.color.surface, theme.color.text].join(" ")}
    >
      <span className={TAPE_CLASS} aria-hidden="true" />
      <Icon className={ICON_CLASS} aria-hidden="true" />
      <span>
        <span className="block text-caption font-bold whitespace-nowrap">
          {theme.name}
        </span>{" "}
        <span className="block font-en text-heading-2 font-bold tabular-nums">
          <ThemeCount count={count} isError={isError} />
        </span>
      </span>
    </Link>
  );
}
