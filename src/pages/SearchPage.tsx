import { getRouteApi } from "@tanstack/react-router";

import { KeywordSearch } from "@/features/search/components/KeywordSearch";
import { ThemeSearch } from "@/features/search/components/ThemeSearch";
import { parseSearchParams } from "@/lib/searchParams";
import { THEMES } from "@/lib/themes";

const route = getRouteApi("/search");

// 発言者名の検索結果は #24 で足す
export function SearchPage() {
  const query = parseSearchParams(route.useSearch());
  if (query?.kind === "theme") {
    const theme = THEMES.find(({ id }) => id === query.theme);
    // テーマが変わったら、読み込んだ続きの数などの状態を持ち越さない
    if (theme !== undefined)
      return <ThemeSearch key={theme.id} theme={theme} />;
  }
  if (query?.kind === "keyword") {
    // 検索語が変わったら、折りたたみの開閉などの状態を持ち越さない
    return <KeywordSearch key={query.q} q={query.q} />;
  }
  return <h1>検索結果</h1>;
}
