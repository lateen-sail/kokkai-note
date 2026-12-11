import { FilterChip } from "@/features/meeting/components/FilterChip";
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

// 院と種類のチップ。1つだけ選べる（FR-009）
export function MeetingFilters({ value, onChange }: MeetingFiltersProps) {
  return (
    <div
      role="group"
      aria-label="会議の絞り込み"
      className="flex flex-wrap gap-x-2 gap-y-3"
    >
      {CHIPS.map((chip) => (
        <FilterChip
          key={chip.value}
          label={chip.label}
          isSelected={chip.value === value}
          onClick={() => {
            onChange(chip.value);
          }}
        />
      ))}
    </div>
  );
}
