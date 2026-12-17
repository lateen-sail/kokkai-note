import { Fragment, useEffect, useRef, useState } from "react";

import { Highlight } from "@/components/my/display/Highlight";
import { SourceLink } from "@/components/my/display/SourceLink";
import { StickyNote } from "@/components/my/display/StickyNote";
import { getSpeakerRole, type SpeakerRole } from "@/lib/speakerRole";
import type { Theme, ThemeId } from "@/lib/themes";
import type { Speech } from "@/types/kokkai";

type ConversationProps = {
  speeches: Speech[];
  // 絞り込んでいるテーマ。その語にマーカーを引く
  theme?: Theme;
};

type Align = "left" | "right" | "center";

const ROLES: Record<SpeakerRole, { label: string; align: Align }> = {
  question: { label: "質問", align: "left" },
  answer: { label: "答弁", align: "right" },
  chair: { label: "議事進行", align: "center" },
};

// 発言はすべて取得済みだが、100件を超える会議があるため、一度に描く件数を抑える
const PAGE_SIZE = 50;

// 幅の狭い画面でも左右の別が分かるよう、反対側を必ず空ける
const ALIGN_CLASSES: Record<Align, string> = {
  left: "w-fit max-w-[min(36rem,calc(100%-2rem))]",
  right: "ml-auto w-fit max-w-[min(36rem,calc(100%-2rem))]",
  center: "",
};

// 既定の値を毎回作り直さないよう、外に置く
const NO_WORDS: string[] = [];

type SpeakerNameProps = { speech: Speech; affiliationClass?: string };

function SpeakerName({ speech, affiliationClass = "" }: SpeakerNameProps) {
  return (
    <>
      <span className="font-bold">{speech.speaker}</span>
      {[speech.faction, speech.position].map((text) =>
        text === undefined ? null : (
          <span key={text} className={`ml-2 text-caption ${affiliationClass}`}>
            {text}
          </span>
        ),
      )}
    </>
  );
}

type SpeechTextProps = SpeechProps & {
  // 本文を置く面と同じ色のテーマ。面と同じ色のマーカーは見えないため、蛍光ペンの色で引く
  surface?: ThemeId;
};

type SpeechProps = { speech: Speech; theme?: Theme };

// 本文は原文のまま、改行も残して全文を出す（FR-005）
function SpeechText({ speech, theme, surface }: SpeechTextProps) {
  return (
    <p className="wrap-break-word whitespace-pre-line">
      <Highlight
        text={speech.text}
        words={theme?.words ?? NO_WORDS}
        theme={theme?.id === surface ? undefined : theme}
      />
    </p>
  );
}

function ChairSpeech({ speech, theme }: SpeechProps) {
  return (
    <StickyNote>
      <div className="px-6 pt-5 pb-1 text-caption">
        <p>
          <SpeakerName speech={speech} />
        </p>
        {/* 小さい文字の行が長くなりすぎないよう、幅を抑える */}
        <div className="max-w-[34rem]">
          <SpeechText speech={speech} theme={theme} surface="pension" />
        </div>
        <p className="text-right">
          <SourceLink href={speech.url} target="speech" />
        </p>
      </div>
    </StickyNote>
  );
}

function Bubble({
  speech,
  theme,
  isAnswer,
}: SpeechProps & { isAnswer: boolean }) {
  return (
    <>
      <div
        className={`mb-2 flex items-center gap-2 ${isAnswer ? "flex-row-reverse text-right" : ""}`}
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-caption font-bold text-primary"
        >
          {Array.from(speech.speaker)[0]}
        </span>
        <p className="min-w-0 text-label text-primary">
          <SpeakerName
            speech={speech}
            affiliationClass="text-muted-foreground"
          />
        </p>
      </div>
      <div
        className={`rounded-lg border px-5 pt-5 pb-2 text-body-lg shadow-sm ${isAnswer ? "border-transparent bg-secondary" : "border-border bg-background"}`}
      >
        <SpeechText
          speech={speech}
          theme={theme}
          surface={isAnswer ? "diplomacy" : undefined}
        />
        <p className="text-right text-muted-foreground">
          <SourceLink href={speech.url} target="speech" />
        </p>
      </div>
    </>
  );
}

// 発言を会話の形で並べる。質問は左、答弁は右、議事進行は幅いっぱいの付箋で出す（FR-005）
export function Conversation({ speeches, theme }: ConversationProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // 「もっと見る」は最後の続きで消えるため、フォーカスを失わないよう、足した最初の発言へ移す
  useEffect(() => {
    if (visibleCount === PAGE_SIZE) return;
    const items = listRef.current?.querySelectorAll<HTMLElement>("[data-role]");
    items?.item(visibleCount - PAGE_SIZE).focus();
  }, [visibleCount]);

  return (
    <div className="max-w-[44rem]">
      <ol ref={listRef} aria-label="発言" className="grid grid-cols-1 gap-8">
        {speeches.slice(0, visibleCount).map((speech, index) => {
          const role = getSpeakerRole(speech);
          const { label, align } = ROLES[role];
          // 絞り込むと質問と答弁の間が抜けるため、続いていないことが分かるようにする
          const previous = speeches[index - 1];
          const skipped =
            theme === undefined || previous === undefined
              ? 0
              : speech.order - previous.order - 1;
          return (
            <Fragment key={speech.id}>
              {skipped > 0 ? (
                <li className="text-center text-caption text-muted-foreground">{`間の発言 ${skipped} 件を省略`}</li>
              ) : null}
              {/* フォーカスを移した発言が、モバイルの固定したヘッダーに隠れないよう余白を取る */}
              <li
                tabIndex={-1}
                data-role={role}
                data-align={align}
                className={`group scroll-mt-20 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:scroll-mt-3 ${ALIGN_CLASSES[align]}`}
              >
                {/* 左右の位置と色だけで区別しないよう、読み上げでも伝える（NFR-015） */}
                <span className="sr-only">{label}</span>
                {role === "chair" ? (
                  <ChairSpeech speech={speech} theme={theme} />
                ) : (
                  <Bubble
                    speech={speech}
                    theme={theme}
                    isAnswer={role === "answer"}
                  />
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
      {visibleCount < speeches.length ? (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => {
              setVisibleCount((count) => count + PAGE_SIZE);
            }}
            className="inline-flex h-12 items-center gap-2 rounded-full border border-input bg-background px-6 text-label font-bold text-primary shadow-sm transition duration-150 ease-out hover:border-primary hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98]"
          >
            もっと見る
          </button>
        </div>
      ) : null}
    </div>
  );
}
