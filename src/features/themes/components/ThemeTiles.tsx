import { FetchError } from "@/components/my/feedback/FetchError";
import { ThemeTile } from "@/features/themes/components/ThemeTile";
import { useThemeCounts } from "@/features/themes/hooks/useThemeCounts";
import { THEMES } from "@/lib/themes";

// 10のテーマの付箋。発言数がそろうのを待たずに選べる（FR-001）
export function ThemeTiles() {
  const { counts, isError, retry } = useThemeCounts();
  return (
    <>
      <ul
        aria-label="テーマの付箋"
        className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,11rem))]"
      >
        {THEMES.map((theme) => (
          <li
            key={theme.id}
            className="odd:[--tilt:-1.5deg] even:[--tilt:1.5deg]"
          >
            <ThemeTile
              theme={theme}
              count={counts?.[theme.id]}
              isError={isError}
            />
          </li>
        ))}
      </ul>
      {isError ? <FetchError subject="発言数" onRetry={retry} /> : null}
    </>
  );
}
