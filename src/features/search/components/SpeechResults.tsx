import { useEffect, useRef } from "react";

import { SpeechCard } from "@/components/my/display/SpeechCard";
import { FetchError } from "@/components/my/feedback/FetchError";
import { SpeechCardSkeleton } from "@/components/my/feedback/SpeechCardSkeleton";
import { isBusyError } from "@/lib/kokkaiClient";
import { getSpeakerRole } from "@/lib/speakerRole";
import type { Theme } from "@/lib/themes";
import type { Page, Speech } from "@/types/kokkai";

type SpeechResultsProps = {
  listLabel: string;
  highlightWords: string[];
  theme?: Theme;
  data?: Page<Speech>;
  isPending: boolean;
  error: Error | null;
  refetch: () => void;
  isFetchingNextPage: boolean;
  nextPageError: Error | null;
  fetchNextPage: () => void;
};

// 1回に取得する件数と同じ数を並べ、読み込んだ後に一覧の高さが大きく変わらないようにする
const SKELETON_COUNT = 6;

const LIST_CLASS = "grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-4";

const BUTTON_CLASS =
  "inline-flex h-12 items-center gap-2 rounded-full border border-input bg-background px-6 text-label font-bold text-primary shadow-sm transition duration-150 ease-out hover:border-primary hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98]";

const toReason = (error: Error | null): "busy" | undefined =>
  isBusyError(error) ? "busy" : undefined;

type LoadMoreProps = {
  hasNext: boolean;
  isFetching: boolean;
  error: Error | null;
  onLoad: () => void;
};

// 一覧の末尾に、続きの取得の状態を出す。続きがあるときだけ「もっと見る」を出す
function LoadMore({ hasNext, isFetching, error, onLoad }: LoadMoreProps) {
  return (
    <>
      <p role="status" className="sr-only">
        {isFetching ? "発言を読み込んでいます" : ""}
      </p>
      {error !== null ? (
        <FetchError
          subject="続きの発言"
          reason={toReason(error)}
          onRetry={onLoad}
        />
      ) : (
        hasNext && (
          <div className="mt-8 flex justify-center">
            <button type="button" onClick={onLoad} className={BUTTON_CLASS}>
              もっと見る
            </button>
          </div>
        )
      )}
    </>
  );
}

type SpeechListProps = Pick<
  SpeechResultsProps,
  | "listLabel"
  | "highlightWords"
  | "theme"
  | "isFetchingNextPage"
  | "nextPageError"
  | "fetchNextPage"
> & { data: Page<Speech> };

// 取得できた発言を、0件の表示か、カードの一覧で出す。
// 一覧の末尾の「もっと見る」で続きを足す。スクロールでは読み込まない（FR-014）
function SpeechList({
  listLabel,
  highlightWords,
  theme,
  data,
  isFetchingNextPage,
  nextPageError,
  fetchNextPage,
}: SpeechListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  // 続きを求めたときの件数。足した最初のカードへフォーカスを移すために覚える
  const firstNewIndex = useRef<number | null>(null);
  const itemCount = data.items.length;
  // 「もっと見る」は最後の続きで消えるため、フォーカスを失わないよう、足した最初のカードへ移す
  useEffect(() => {
    const index = firstNewIndex.current;
    if (index === null || itemCount <= index) return;
    firstNewIndex.current = null;
    const item = listRef.current?.children.item(index);
    if (item instanceof HTMLElement) item.focus();
  }, [itemCount]);
  const loadMore = () => {
    firstNewIndex.current = itemCount;
    fetchNextPage();
  };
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
      <ul ref={listRef} aria-label={listLabel} className={LIST_CLASS}>
        {data.items.map((speech) => (
          // フォーカスを移したカードが、モバイルの固定したヘッダーに隠れないよう余白を取る
          <li
            key={speech.id}
            tabIndex={-1}
            className="scroll-mt-20 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:scroll-mt-3"
          >
            <SpeechCard
              speech={speech}
              kind={getSpeakerRole(speech)}
              {...(theme === undefined ? {} : { theme })}
              highlightWords={highlightWords}
            />
          </li>
        ))}
        {isFetchingNextPage && <SpeechCardSkeleton count={SKELETON_COUNT} />}
      </ul>
      <LoadMore
        hasNext={data.nextPosition !== undefined}
        isFetching={isFetchingNextPage}
        error={nextPageError}
        onLoad={loadMore}
      />
    </>
  );
}

// 検索した発言を、取得の状態に応じて、読み込み中、失敗、発言で出す。
// 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
// （adr/20261127-show-stale-result-on-fetch-error.md）
export function SpeechResults({
  data,
  isPending,
  error,
  refetch,
  ...listProps
}: SpeechResultsProps) {
  if (data === undefined && isPending) {
    return (
      <>
        <p role="status" className="sr-only">
          発言を読み込んでいます
        </p>
        <ul aria-hidden="true" className={LIST_CLASS}>
          <SpeechCardSkeleton count={SKELETON_COUNT} />
        </ul>
      </>
    );
  }
  if (data === undefined) {
    return (
      <FetchError subject="発言" reason={toReason(error)} onRetry={refetch} />
    );
  }
  // 一覧は長いため、読み込み中と失敗の表示は、気づけるよう一覧の上に出す
  return (
    <>
      {isPending ? (
        <p role="status" className="mb-4 text-center text-body-sm">
          発言を読み込んでいます
        </p>
      ) : null}
      {error === null ? null : (
        <FetchError subject="発言" reason={toReason(error)} onRetry={refetch} />
      )}
      <SpeechList data={data} {...listProps} />
    </>
  );
}
