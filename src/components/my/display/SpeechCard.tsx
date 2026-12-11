import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import type { CSSProperties } from "react";

import { Collapsible } from "@/components/my/display/Collapsible";
import { Highlight } from "@/components/my/display/Highlight";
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

// カード全体を押せるよう、会議へのリンクの ::after をカードに広げる。ほかのリンクは z-10 で上に出す
const MEETING_LINK_CLASS =
  "-m-3 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-subtle-foreground after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset";

const ARROW_CLASS =
  "size-5 transition duration-200 ease-out-soft group-hover:text-(--card-arrow) group-focus-within:text-(--card-arrow) motion-safe:group-hover:translate-x-1 motion-safe:group-focus-within:translate-x-1";

const INNER_LINK_CLASS =
  "relative z-10 rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

function cardColors(theme?: Theme) {
  return {
    "--card-accent": theme
      ? `var(--theme-${theme.id}-accent)`
      : "var(--primary)",
    "--card-arrow": theme
      ? `var(--theme-${theme.id}-foreground)`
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
      <div className="mb-3 flex items-center justify-between gap-2">
        {theme ? <CardThemeTag theme={theme} /> : null}
        <span className="ml-auto inline-flex items-center rounded-full border border-input px-2 py-0.5 text-caption text-subtle-foreground">
          {KIND_LABELS[kind]}
        </span>
      </div>
      <div className="mb-4 flex-1">
        <Collapsible lines={COLLAPSED_LINES}>
          <p className="text-body-lg wrap-break-word whitespace-pre-line">
            <Highlight
              text={speech.text}
              words={highlightWords}
              theme={theme}
            />
          </p>
        </Collapsible>
      </div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-label font-bold">
            <Link
              to="/search"
              search={{ speaker: speech.speaker }}
              className={INNER_LINK_CLASS}
            >
              {speech.speaker}
            </Link>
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
            <a
              href={speech.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 ${INNER_LINK_CLASS}`}
            >
              原文を見る
              <ExternalLink className="size-3" aria-hidden="true" />
              <span className="sr-only">（新しいタブで開きます）</span>
            </a>
          </p>
        </div>
        <Link
          to="/meetings/$meetingId"
          params={{ meetingId: speech.meetingId }}
          search={theme ? { theme: theme.id } : {}}
          aria-label={`${speech.meetingName}の会議を開く`}
          className={MEETING_LINK_CLASS}
        >
          <ArrowRight className={ARROW_CLASS} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
