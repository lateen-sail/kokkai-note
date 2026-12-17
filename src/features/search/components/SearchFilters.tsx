import { ChevronDown } from "lucide-react";
import type { ComponentProps, SubmitEvent } from "react";

import {
  FILTER_HOUSES,
  PERIOD_LABELS,
  PERIODS,
  type SearchFilter,
} from "@/lib/searchParams";

type SearchFiltersProps = {
  value: SearchFilter;
  onChange: (value: SearchFilter) => void;
};

// タップできる領域を 2.75rem 四方以上にする（DESIGN.md 6-5）
const FIELD_CLASS =
  "h-11 w-full min-w-0 rounded-full bg-muted px-4 text-body-sm text-foreground placeholder:text-subtle-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

const LABEL_CLASS = "grid gap-1 text-caption text-subtle-foreground";

const isPeriod = (value: string): value is SearchFilter["period"] =>
  Object.hasOwn(PERIOD_LABELS, value);

const isHouse = (value: string): value is SearchFilter["house"] =>
  value === "all" || (FILTER_HOUSES as readonly string[]).includes(value);

// ブラウザの矢印は右端に寄りすぎるため、消してアイコンを重ねる
function Select({ children, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select {...props} className={`appearance-none pr-8 ${FIELD_CLASS}`}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </span>
  );
}

// 検索結果を期間、院、会議名で絞り込む。期間と院は選ぶとすぐに、会議名は Enter で確定したときに変える（FR-011）
export function SearchFilters({ value, onChange }: SearchFiltersProps) {
  const submitMeeting = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const meeting = new FormData(event.currentTarget).get("meeting");
    onChange({
      ...value,
      meeting: typeof meeting === "string" ? meeting.trim() : "",
    });
  };
  return (
    <div
      role="group"
      aria-label="発言の絞り込み"
      className="grid gap-4 rounded-lg border border-border bg-background p-4 shadow-sm sm:grid-cols-3"
    >
      <label className={LABEL_CLASS}>
        期間
        <Select
          value={value.period}
          onChange={(event) => {
            const period = event.currentTarget.value;
            if (isPeriod(period)) onChange({ ...value, period });
          }}
        >
          {(["all", ...PERIODS] as const).map((period) => (
            <option key={period} value={period}>
              {PERIOD_LABELS[period]}
            </option>
          ))}
        </Select>
      </label>
      <label className={LABEL_CLASS}>
        院
        <Select
          value={value.house}
          onChange={(event) => {
            const house = event.currentTarget.value;
            if (isHouse(house)) onChange({ ...value, house });
          }}
        >
          <option value="all">すべて</option>
          {FILTER_HOUSES.map((house) => (
            <option key={house} value={house}>
              {house}
            </option>
          ))}
        </Select>
      </label>
      <form onSubmit={submitMeeting}>
        <label className={LABEL_CLASS}>
          会議名
          {/* URL の条件が変わったら、入力の途中の文を捨てて条件に合わせる */}
          <input
            key={value.meeting}
            name="meeting"
            type="search"
            defaultValue={value.meeting}
            placeholder="例：予算委員会"
            enterKeyHint="search"
            className={FIELD_CLASS}
          />
        </label>
      </form>
    </div>
  );
}
