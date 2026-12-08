import { getRouteApi } from "@tanstack/react-router";

import { ThemeSearch } from "@/features/search/components/ThemeSearch";
import { THEMES } from "@/lib/themes";

const route = getRouteApi("/search");

// キーワードと発言者名の検索結果は #22、#24 で足す
export function SearchPage() {
  const { theme: themeId } = route.useSearch();
  const theme = THEMES.find(({ id }) => id === themeId);
  if (theme === undefined) return <h1>検索結果</h1>;
  return <ThemeSearch theme={theme} />;
}
