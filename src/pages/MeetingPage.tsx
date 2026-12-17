import { getRouteApi } from "@tanstack/react-router";

import { FetchError } from "@/components/my/feedback/FetchError";
import { Conversation } from "@/features/meeting/components/Conversation";
import { ConversationSkeleton } from "@/features/meeting/components/ConversationSkeleton";
import { MeetingHeader } from "@/features/meeting/components/MeetingHeader";
import { ThemeChips } from "@/features/meeting/components/ThemeChips";
import { useMeeting } from "@/features/meeting/hooks/useMeeting";
import { detectThemes, hasThemeWord } from "@/lib/detectThemes";
import { type Theme, type ThemeId, THEMES } from "@/lib/themes";
import type { Meeting } from "@/types/kokkai";

const route = getRouteApi("/meetings/$meetingId");

type MeetingContentProps = {
  meeting: Meeting;
  themeId: ThemeId | undefined;
  onThemeSelect: (value: ThemeId | "all") => void;
};

// 会議の情報と、選んだテーマで絞り込んだ発言（FR-012）
function MeetingContent({
  meeting,
  themeId,
  onThemeSelect,
}: MeetingContentProps) {
  const themeIds = detectThemes(meeting.speeches, THEMES);
  const themes = THEMES.filter(({ id }) => themeIds.includes(id));
  // 関係する発言がないテーマの URL では、すべての発言を出す
  const theme: Theme | undefined = themes.find(({ id }) => id === themeId);
  const speeches =
    theme === undefined
      ? meeting.speeches
      : meeting.speeches.filter((speech) => hasThemeWord(speech, theme));
  const total = `発言 ${meeting.speeches.length} 件`;
  return (
    <>
      <MeetingHeader
        meeting={meeting}
        countLabel={
          theme === undefined
            ? total
            : `${total}のうち、${theme.name} に関係する ${speeches.length} 件を表示中`
        }
      />
      {themes.length === 0 ? null : (
        <ThemeChips
          themes={themes}
          selected={theme?.id ?? "all"}
          onSelect={onThemeSelect}
        />
      )}
      {speeches.length === 0 ? (
        <p className="max-w-[44rem] px-5 py-6 text-center text-label font-bold">
          表示できる発言はありません
        </p>
      ) : (
        <div className="mt-8">
          {/* 絞り込みを変えたときに、表示した件数を持ち越さない */}
          <Conversation
            key={theme?.id ?? "all"}
            speeches={speeches}
            theme={theme}
          />
        </div>
      )}
    </>
  );
}

// 1つの会議の発言を、会話の形で読む画面（SCR-004）。
// 取り直しに失敗しても、保存した結果があれば隠さず、失敗の表示と両方を出す
// （adr/20261127-show-stale-result-on-fetch-error.md）
export function MeetingPage() {
  const { meetingId } = route.useParams();
  // 絞り込みは URL に持たせ、共有や再読み込みでも保つ
  const { theme } = route.useSearch();
  const navigate = route.useNavigate();
  const { meeting, isPending, isError, isBusy, retry } = useMeeting(meetingId);
  const onThemeSelect = (value: ThemeId | "all") => {
    void navigate({ search: value === "all" ? {} : { theme: value } });
  };
  return (
    <>
      {meeting === undefined ? (
        <h1 className="mb-4 text-heading-1 font-bold text-primary">会議</h1>
      ) : null}
      {isPending ? (
        <p
          role="status"
          className={meeting === undefined ? "sr-only" : "mb-4 text-body-sm"}
        >
          会議を読み込んでいます
        </p>
      ) : null}
      {isError ? (
        <FetchError
          subject="会議"
          reason={isBusy ? "busy" : undefined}
          onRetry={retry}
        />
      ) : null}
      {meeting === undefined ? null : (
        // 別の会議へ移ったときに、表示した件数を持ち越さない
        <MeetingContent
          key={meeting.id}
          meeting={meeting}
          themeId={theme}
          onThemeSelect={onThemeSelect}
        />
      )}
      {meeting === undefined && isPending ? (
        <div className="mt-8">
          <ConversationSkeleton />
        </div>
      ) : null}
    </>
  );
}
