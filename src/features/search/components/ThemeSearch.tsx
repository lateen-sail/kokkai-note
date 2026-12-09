import { ThemeTag } from "@/components/my/display/ThemeTag";
import { SearchHeader } from "@/features/search/components/SearchHeader";
import { SpeechResults } from "@/features/search/components/SpeechResults";
import { useSpeechSearch } from "@/features/search/hooks/useSpeechSearch";
import type { SearchFilter } from "@/lib/searchParams";
import type { Theme } from "@/lib/themes";

type ThemeSearchProps = {
  theme: Theme;
  filter: SearchFilter;
  onFilterChange: (filter: SearchFilter) => void;
};

// テーマの代表の語を含む発言を、新しい順に並べる（FR-002）
export function ThemeSearch({
  theme,
  filter,
  onFilterChange,
}: ThemeSearchProps) {
  const result = useSpeechSearch({ kind: "theme", theme: theme.id }, filter);
  const Icon = theme.icon;
  return (
    <>
      <SearchHeader
        label="テーマ"
        total={result.data?.total}
        filter={filter}
        onFilterChange={onFilterChange}
        title={
          <h1
            className={`mb-1 flex items-center gap-3 text-heading-1 font-bold ${theme.color.text}`}
          >
            <Icon className="size-8 shrink-0" aria-hidden="true" />
            <span className="text-primary">{theme.name}</span>
          </h1>
        }
      >
        <div className="mb-4 flex flex-wrap gap-1.5">
          <ThemeTag theme={theme} />
        </div>
      </SearchHeader>
      <SpeechResults
        listLabel={`${theme.name}の発言`}
        highlightWords={theme.words}
        theme={theme}
        {...result}
      />
    </>
  );
}
