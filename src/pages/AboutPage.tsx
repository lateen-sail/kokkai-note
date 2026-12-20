import {
  BookOpen,
  CodeXml,
  Copyright,
  Info,
  Lightbulb,
  type LucideIcon,
  RefreshCw,
  SquareArrowUpRightExit,
} from "lucide-react";
import { type ReactNode, useId } from "react";

import { StickyNote } from "@/components/my/display/StickyNote";

const PANEL_CLASS =
  "rounded-lg border border-border bg-background p-6 shadow-sm";

type ExternalAnchorProps = { href: string; children: string };

function ExternalAnchor({ href, children }: ExternalAnchorProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-primary underline decoration-highlight decoration-4 underline-offset-2 hover:decoration-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {children}
      <SquareArrowUpRightExit
        className="size-3.5 shrink-0"
        aria-hidden="true"
      />
      <span className="sr-only">（新しいタブで開きます）</span>
    </a>
  );
}

type PanelProps = { title: string; icon: LucideIcon; children: ReactNode };

function Panel({ title, icon: Icon, children }: PanelProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={PANEL_CLASS}>
      <h2
        id={headingId}
        className="mb-2 flex items-center gap-2 text-body-lg font-bold text-primary"
      >
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        {title}
      </h2>
      <div className="text-speech text-muted-foreground">{children}</div>
    </section>
  );
}

function HowToUse() {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="mb-10 max-w-[36rem]">
      <StickyNote>
        <div className="p-6">
          <h2 id={headingId} className="mb-1 text-label font-bold">
            使い方
          </h2>
          <p>
            気になるテーマの付箋を選ぶと、そのテーマの発言が新しい順に並びます。発言のカードを選ぶと、その会議を会話の形で読めます。
          </p>
        </div>
      </StickyNote>
    </section>
  );
}

type PolicyItemProps = { title: string; children: ReactNode };

function PolicyItem({ title, children }: PolicyItemProps) {
  return (
    <div>
      <h3 className="mb-1 text-label font-bold text-primary">{title}</h3>
      <ul className="list-disc space-y-1 pl-5">{children}</ul>
    </div>
  );
}

// 保存する情報や送る先を変えたときは、文と最終更新日も直す
function PrivacyPolicy() {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={`mt-4 max-w-[44rem] ${PANEL_CLASS}`}
    >
      <h2 id={headingId} className="mb-2 text-body-lg font-bold text-primary">
        プライバシーポリシー
      </h2>
      <div className="grid gap-5 text-speech text-muted-foreground">
        <p>
          国会ノートは、名前やメールアドレスなどの入力を求めません。扱う情報は次のとおりです。
        </p>
        <PolicyItem title="ブラウザに保存する情報">
          <li>
            表示を速くするため、取得した会議録と検索結果を、お使いのブラウザに保存します。検索した言葉や、開いた会議も含まれます。
          </li>
          <li>
            検索などの問い合わせを3秒以上空けて送るため、次に送れる時刻も保存します。
          </li>
          <li>
            会議録と検索結果は、取得から30日を過ぎると、次にアプリを開いたときに消えます。ブラウザでこのサイトのデータを消すと、すぐに消せます。
          </li>
        </PolicyItem>
        <PolicyItem title="外部に送る情報">
          <li>
            国立国会図書館：キーワードの検索、絞り込み、続きの表示、会議の表示のため、お使いのブラウザから検索の条件を送ります。IPアドレスやブラウザの情報も伝わります。
          </li>
          <li>
            Vercel（このアプリの配信に使っているサービス）：IPアドレス、ブラウザの情報、開いたページのURLが、アクセスの記録として自動で残ります。検索結果のURLには、検索した言葉が入ります。IPアドレスは、海外からのアクセスと大量のアクセスを断るためにも使います。
          </li>
        </PolicyItem>
        <PolicyItem title="使っていないもの">
          <li>アクセス解析と広告は使っていません。</li>
        </PolicyItem>
        <p className="text-caption">
          最終更新日：
          <time dateTime="2026-12-17">2026年12月17日</time>
        </p>
      </div>
    </section>
  );
}

// アプリの説明と、法務で決めた表記を置く画面（SCR-005、FR-018）
export function AboutPage() {
  return (
    <>
      <header className="mb-8">
        <h1 className="mb-1 text-heading-1 font-bold text-primary">
          このアプリについて
        </h1>
        <p className="text-body-sm text-muted-foreground">
          国会ノートは、国会の会議録をテーマから読むための個人開発のアプリです。
        </p>
      </header>
      <HowToUse />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Panel title="目的" icon={Lightbulb}>
          <p>
            国会でいま何が話されているかを、短い時間でつかむためのアプリです。発言は要約せず、原文のまま表示します。
          </p>
        </Panel>
        <Panel title="データの出典" icon={BookOpen}>
          <p>出典：国立国会図書館『国会会議録検索システム』</p>
          <p>検索用APIを利用しています。各発言から原文へ移動できます。</p>
          <p>
            発言数とテーマの分類は、検索結果をもとに国会ノートが作成しています。
          </p>
          <ExternalAnchor href="https://kokkai.ndl.go.jp/">
            国会会議録検索システムを開く
          </ExternalAnchor>
        </Panel>
        <Panel title="データの更新" icon={RefreshCw}>
          <p>
            ホーム、最近の会議、テーマごとの新しい発言は、1日1回、朝に更新します。
          </p>
          <p>
            会議録が公開されるまで、委員会は数日から5週間ほど、本会議は1〜2か月ほどかかります。当日の審議はまだ表示されません。
          </p>
        </Panel>
        <Panel title="発言の著作権" icon={Copyright}>
          <p>
            発言の著作権は各発言者に帰属します。本アプリは著作権法第40条1項に基づき、国会での発言を原文のまま表示しています
          </p>
        </Panel>
        <Panel title="非公式のアプリです" icon={Info}>
          <p>
            本アプリは個人が開発したもので、国立国会図書館、衆議院、参議院とは関係ありません
          </p>
        </Panel>
        <Panel title="開発者" icon={CodeXml}>
          <p>国会ノートは、lateen-sail が個人で開発しています。</p>
          <ExternalAnchor href="https://github.com/lateen-sail">
            GitHub を開く
          </ExternalAnchor>
        </Panel>
      </div>
      <PrivacyPolicy />
    </>
  );
}
