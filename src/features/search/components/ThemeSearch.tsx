import { SpeechCard } from "@/components/my/display/SpeechCard";
import { ThemeTag } from "@/components/my/display/ThemeTag";
import { FetchError } from "@/components/my/feedback/FetchError";
import { useSpeechSearch } from "@/features/search/hooks/useSpeechSearch";
import { getSpeakerRole } from "@/lib/speakerRole";
import type { Theme } from "@/lib/themes";
import type { Page, Speech } from "@/types/kokkai";

const countFormat = new Intl.NumberFormat("ja-JP");

type ThemeProps = { theme: Theme };

function ThemeSearchHeader({ theme, total }: ThemeProps & { total?: number }) {
  const Icon = theme.icon;
  return (
    <section className="mb-8">
      <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-highlight px-3 py-1 text-caption font-bold text-primary">
        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
        テーマ
      </p>
      <h1
        className={`mb-1 flex items-center gap-3 text-heading-1 font-bold ${theme.color.text}`}
      >
        <Icon className="size-8 shrink-0" aria-hidden="true" />
        <span className="text-primary">{theme.name}</span>
      </h1>
      {/* 件数が分かるまでも高さを保ち、結果が出たときに下の要素が動かないようにする */}
      <p className="mb-6 min-h-[1lh] text-body-sm text-muted-foreground">
        {total === undefined ? null : `${countFormat.format(total)} 件の発言`}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <ThemeTag theme={theme} />
      </div>
    </section>
  );
}

type ThemeSearchBodyProps = ThemeProps & {
  data?: Page<Speech>;
  isPending: boolean;
  error: Error | null;
  refetch: () => void;
};

function ThemeSearchBody({
  theme,
  data,
  isPending,
  error,
  refetch,
}: ThemeSearchBodyProps) {
  if (isPending) return <p role="status">発言を読み込んでいます</p>;
  if (error !== null || data === undefined) {
    return <FetchError subject="発言" onRetry={refetch} />;
  }
  if (data.items.length === 0) {
    return (
      <div className="rounded-lg px-5 py-6 text-center">
        <p className="text-label font-bold">条件に合う発言はありません</p>
        <p className="text-body-sm text-muted-foreground">
          検索条件を変えてください
        </p>
      </div>
    );
  }
  return (
    <>
      <p className="mb-4 text-right text-caption text-subtle-foreground">
        新しい順
      </p>
      <ul
        aria-label={`${theme.name}の発言`}
        className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-4"
      >
        {data.items.map((speech) => (
          <li key={speech.id}>
            <SpeechCard
              speech={speech}
              kind={getSpeakerRole(speech)}
              theme={theme}
              highlightWords={theme.words}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

// テーマの代表の語を含む発言を、新しい順に並べる（FR-002）
export function ThemeSearch({ theme }: ThemeProps) {
  const result = useSpeechSearch({ kind: "theme", theme: theme.id });
  return (
    <>
      <ThemeSearchHeader theme={theme} total={result.data?.total} />
      <ThemeSearchBody theme={theme} {...result} />
    </>
  );
}
