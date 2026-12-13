import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { SubmitEvent } from "react";

import {
  DEFAULT_FILTER,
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
  "h-11 rounded-full bg-muted px-4 text-body-sm text-foreground placeholder:text-subtle-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

const LABEL_CLASS = "grid gap-1 text-caption text-subtle-foreground";

const isPeriod = (value: string): value is SearchFilter["period"] =>
  Object.hasOwn(PERIOD_LABELS, value);

const isHouse = (value: string): value is SearchFilter["house"] =>
  value === "all" || (FILTER_HOUSES as readonly string[]).includes(value);

const isFiltered = (value: SearchFilter): boolean =>
  value.period !== DEFAULT_FILTER.period ||
  value.house !== DEFAULT_FILTER.house ||
  value.meeting !== DEFAULT_FILTER.meeting;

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
    // 条件が付いていれば、何で絞り込んでいるかが見えるよう開いておく
    <details
      open={isFiltered(value)}
      className="group/filter rounded-lg border border-border bg-background shadow-sm"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg px-4 py-3 text-label text-muted-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          絞り込み（期間、院、会議名）
        </span>
        <ChevronDown
          className="size-4 transition-transform duration-200 group-open/filter:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>
      <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-3">
        <label className={LABEL_CLASS}>
          期間
          <select
            value={value.period}
            onChange={(event) => {
              const period = event.currentTarget.value;
              if (isPeriod(period)) onChange({ ...value, period });
            }}
            className={FIELD_CLASS}
          >
            {(["all", ...PERIODS] as const).map((period) => (
              <option key={period} value={period}>
                {PERIOD_LABELS[period]}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL_CLASS}>
          院
          <select
            value={value.house}
            onChange={(event) => {
              const house = event.currentTarget.value;
              if (isHouse(house)) onChange({ ...value, house });
            }}
            className={FIELD_CLASS}
          >
            <option value="all">すべて</option>
            {FILTER_HOUSES.map((house) => (
              <option key={house} value={house}>
                {house}
              </option>
            ))}
          </select>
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
    </details>
  );
}
