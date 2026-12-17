import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import { Collapsible } from "@/components/my/display/Collapsible";
import { Highlight } from "@/components/my/display/Highlight";
import { SourceLink } from "@/components/my/display/SourceLink";
import type { SpeakerRole } from "@/lib/speakerRole";
import type { Theme } from "@/lib/themes";
import type { Speech } from "@/types/kokkai";

type SpeechCardProps = {
  speech: Speech;
  kind: SpeakerRole;
  theme?: Theme;
  highlightWords?: string[];
};

const KIND_LABELS: Record<SpeakerRole, string> = {
  question: "質問",
  answer: "答弁",
  chair: "議事進行",
};

// 長い発言は最初の5行だけを見せる（FR-013）
const COLLAPSED_LINES = 5;

// 既定の値を毎回作り直さないよう、外に置く
const NO_WORDS: string[] = [];

// 上端の線はテーマの差し色で左から伸ばす。動きを減らす設定では伸ばさずに出す（DESIGN.md 6-4、6-5）
const CARD_CLASS =
  "group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-background p-5 shadow-sm transition-shadow duration-300 ease-out-soft before:absolute before:inset-x-0 before:top-0 before:h-1 before:origin-left before:scale-x-0 before:bg-(--card-accent) before:transition-transform before:duration-300 before:ease-out-soft hover:shadow-lg hover:before:scale-x-100 focus-within:shadow-lg focus-within:before:scale-x-100 motion-reduce:before:transition-none";

// カード全体を押せるよう、会議へのリンクを広げる。ほかの操作は z-10 で上に出す
const MEETING_LINK_CLASS =
  "absolute inset-0 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset";

function cardColors(theme?: Theme) {
  return {
    "--card-accent": theme
      ? `var(--theme-${theme.id}-accent)`
      : "var(--primary)",
  } as CSSProperties;
}

// カードの中はリンクにできないため、テーマのタグはリンクのない形で出す。色だけで区別しないようアイコンと名前を添える（NFR-015）
function CardThemeTag({ theme }: { theme: Theme }) {
  const Icon = theme.icon;
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-bold",
        theme.color.surface,
        theme.color.text,
      ].join(" ")}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {theme.name}
    </span>
  );
}

// 検索結果とホームで使う発言のカード。本文は原文のまま出し、原文へのリンクを添える（FR-004）
export function SpeechCard({
  speech,
  kind,
  theme,
  highlightWords = NO_WORDS,
}: SpeechCardProps) {
  return (
    <article style={cardColors(theme)} className={CARD_CLASS}>
      <Link
        to="/meetings/$meetingId"
        params={{ meetingId: speech.meetingId }}
        search={theme ? { theme: theme.id } : {}}
        aria-label={`${speech.meetingName}の会議を開く`}
        className={MEETING_LINK_CLASS}
      />
      <div className="mb-3 flex items-center justify-between gap-2">
        {theme ? <CardThemeTag theme={theme} /> : null}
        <span className="ml-auto inline-flex items-center rounded-full border border-input px-2 py-0.5 text-caption text-subtle-foreground">
          {KIND_LABELS[kind]}
        </span>
      </div>
      <div className="mb-4 flex-1 text-body-lg wrap-break-word whitespace-pre-line">
        <Collapsible
          lines={COLLAPSED_LINES}
          trailing={
            <span className="text-subtle-foreground">
              <SourceLink href={speech.url} target="speech" layout="inline" />
            </span>
          }
        >
          {/* 文末の改行が残ると、原文へのリンクだけが次の行に出るため、取り除く */}
          <Highlight
            text={speech.text.trimEnd()}
            words={highlightWords}
            theme={theme}
          />
        </Collapsible>
      </div>
      <p className="text-label font-bold">
        <span>{speech.speaker}</span>
        {speech.faction ? (
          <span className="ml-2 font-normal text-subtle-foreground">
            {speech.faction}
          </span>
        ) : null}
      </p>
      <p className="flex flex-wrap gap-x-3 text-caption text-subtle-foreground">
        <time dateTime={speech.date} className="font-en">
          {speech.date}
        </time>
        <span>{speech.house}</span>
        <span>{speech.meetingName}</span>
      </p>
    </article>
  );
}
