import type { MeetingFilterValue } from "@/features/meeting/utils/meetingFilter";

type MeetingFiltersProps = {
  value: MeetingFilterValue;
  onChange: (value: MeetingFilterValue) => void;
};

const CHIPS: { value: MeetingFilterValue; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "衆議院", label: "衆議院" },
  { value: "参議院", label: "参議院" },
  { value: "plenary", label: "本会議" },
  { value: "committee", label: "委員会" },
];

// 見た目の高さは 2rem のまま、::after で押せる領域を 2.75rem に広げる（DESIGN.md 6-5）
const CHIP_CLASS =
  "relative inline-flex h-8 items-center rounded-full border px-3.5 text-label transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

const SELECTED_CLASS = "border-primary bg-primary text-primary-foreground";

const UNSELECTED_CLASS =
  "border-input bg-background text-muted-foreground hover:border-primary hover:text-primary focus-visible:border-primary focus-visible:text-primary";

// 院と種類のチップ。1つだけ選べる（FR-009）
export function MeetingFilters({ value, onChange }: MeetingFiltersProps) {
  return (
    <div
      role="group"
      aria-label="会議の絞り込み"
      className="flex flex-wrap gap-x-2 gap-y-3"
    >
      {CHIPS.map((chip) => {
        const isSelected = chip.value === value;
        return (
          <button
            key={chip.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => {
              onChange(chip.value);
            }}
            className={`${CHIP_CLASS} ${isSelected ? SELECTED_CLASS : UNSELECTED_CLASS}`}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
