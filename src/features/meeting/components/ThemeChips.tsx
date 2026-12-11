import { FilterChip } from "@/features/meeting/components/FilterChip";
import type { Theme, ThemeId } from "@/lib/themes";

type ThemeChipsProps = {
  themes: Theme[];
  selected: ThemeId | "all";
  onSelect: (value: ThemeId | "all") => void;
};

// 会議に関係するテーマのチップ。1つだけ選べる（FR-012）
export function ThemeChips({ themes, selected, onSelect }: ThemeChipsProps) {
  const chips: { value: ThemeId | "all"; label: string }[] = [
    { value: "all", label: "すべての発言" },
    ...themes.map(({ id, name }) => ({ value: id, label: `${name} だけ` })),
  ];
  return (
    <div
      role="group"
      aria-label="テーマの絞り込み"
      className="flex flex-wrap gap-x-2 gap-y-3"
    >
      {chips.map(({ value, label }) => (
        <FilterChip
          key={value}
          label={label}
          isSelected={value === selected}
          onClick={() => {
            onSelect(value);
          }}
        />
      ))}
    </div>
  );
}
