import { Link } from "@tanstack/react-router";
import { SquareArrowUpRightExit } from "lucide-react";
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

// 長い発言は最初の5行だけを見せる（FR-020）
const COLLAPSED_LINES = 5;

// 幅を持たず、前後での改行だけを禁じる文字。会議名の末尾とアイコンを同じ行に置く
const WORD_JOINER = "\u2060";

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

// 日付、院、会議名の行を、会議録検索システムの原文へのリンクにする（FR-006）。
// 押せる領域を 2.75rem 以上にし、広げた分は負の余白で戻して見た目の間隔を保つ（DESIGN.md 6-5）。
// すぐ上の発言者名に重ならないよう、主に下へ広げ、フォーカスの枠は ::after で文字の周りに描く
function MeetingSourceLink({ speech }: { speech: Speech }) {
  const { date, house, meetingName, url } = speech;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${date} ${house} ${meetingName}の原文（新しいタブで開きます）`}
      className="relative z-10 -mx-1 -mt-2 -mb-4.5 flex w-fit flex-wrap gap-x-3 px-1 pt-2 pb-4.5 text-caption text-subtle-foreground underline-offset-4 after:absolute after:inset-x-0 after:top-2 after:bottom-4 after:rounded-sm hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
    >
      <time dateTime={date} className="font-en">
        {date}
      </time>
      <span>{house}</span>
      <span>
        {meetingName}
        {/* 会議名をコピーしたときに、見えない文字が混ざらないようにする */}
        <span className="select-none">{WORD_JOINER}</span>
        <SquareArrowUpRightExit
          className="ml-1 inline-block size-3 align-[-0.125em]"
          aria-hidden="true"
        />
      </span>
    </a>
  );
}

// 検索結果とホームで使う発言のカード。本文は原文のまま出す（FR-004）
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
      <div className="mb-4 flex-1 text-speech wrap-break-word whitespace-pre-line">
        <Collapsible lines={COLLAPSED_LINES}>
          {/* 文末の改行も1行に数えられるため、取り除く */}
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
      <MeetingSourceLink speech={speech} />
    </article>
  );
}
