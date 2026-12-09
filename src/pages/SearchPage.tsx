import { getRouteApi } from "@tanstack/react-router";

import { KeywordSearch } from "@/features/search/components/KeywordSearch";
import { ThemeSearch } from "@/features/search/components/ThemeSearch";
import { SpeakerSearch } from "@/features/speaker/components/SpeakerSearch";
import {
  parseSearchFilter,
  parseSearchParams,
  type SearchFilter,
  toFilterParams,
} from "@/lib/searchParams";
import { THEMES } from "@/lib/themes";

const route = getRouteApi("/search");

export function SearchPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const query = parseSearchParams(search);
  // 絞り込みは URL に持たせ、共有や再読み込みでも保つ（FR-011）
  const filter = parseSearchFilter(search);
  const onFilterChange = (next: SearchFilter) => {
    void navigate({ search: (prev) => ({ ...prev, ...toFilterParams(next) }) });
  };
  const filterProps = { filter, onFilterChange };
  if (query?.kind === "theme") {
    const theme = THEMES.find(({ id }) => id === query.theme);
    // テーマが変わったら、読み込んだ続きの数などの状態を持ち越さない
    if (theme !== undefined)
      return <ThemeSearch key={theme.id} theme={theme} {...filterProps} />;
  }
  if (query?.kind === "keyword") {
    // 検索語が変わったら、折りたたみの開閉などの状態を持ち越さない
    return <KeywordSearch key={query.q} q={query.q} {...filterProps} />;
  }
  if (query?.kind === "speaker") {
    // 発言者が変わったら、読み込んだ続きの数などの状態を持ち越さない
    return (
      <SpeakerSearch
        key={query.speaker}
        speaker={query.speaker}
        {...filterProps}
      />
    );
  }
  return <h1>検索結果</h1>;
}
