type FilterChipProps = {
  label: string;
  isSelected: boolean;
  onClick: () => void;
};

// 見た目の高さは 2rem のまま、::after で押せる領域を 2.75rem に広げる（DESIGN.md 6-5）
const CHIP_CLASS =
  "relative inline-flex h-8 items-center rounded-full border px-3.5 text-label transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

const SELECTED_CLASS = "border-primary bg-primary text-primary-foreground";

const UNSELECTED_CLASS =
  "border-input bg-background text-muted-foreground hover:border-primary hover:text-primary focus-visible:border-primary focus-visible:text-primary";

// 絞り込みのチップ
export function FilterChip({ label, isSelected, onClick }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={`${CHIP_CLASS} ${isSelected ? SELECTED_CLASS : UNSELECTED_CLASS}`}
    >
      {label}
    </button>
  );
}
