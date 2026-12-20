import { ChevronDown } from "lucide-react";
import type { ComponentProps, SubmitEvent } from "react";

import { FILTER_HOUSES, type SearchFilter } from "@/lib/searchParams";

type SearchFiltersProps = {
  value: SearchFilter;
  onChange: (value: SearchFilter) => void;
};

// 見た目の面は高さ 2.25rem にし、押せる領域は欄そのものの 2.75rem 四方以上を保つ（DESIGN.md 6-5）
const FRAME_CLASS =
  "relative block before:pointer-events-none before:absolute before:inset-x-0 before:inset-y-1 before:rounded-sm before:bg-muted has-focus-visible:before:ring-2 has-focus-visible:before:ring-ring";

const FIELD_CLASS =
  "relative h-11 w-full min-w-0 bg-transparent px-3 text-body-sm placeholder:text-subtle-foreground focus-visible:outline-none";

const isHouse = (value: string): value is SearchFilter["house"] =>
  value === "all" || (FILTER_HOUSES as readonly string[]).includes(value);

// ブラウザの矢印は右端に寄りすぎるため、消してアイコンを重ねる
function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className={`${FRAME_CLASS} w-40 shrink-0`}>
      <select
        {...props}
        className={`appearance-none pr-8 ${FIELD_CLASS} ${className}`}
      />
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </span>
  );
}

// 検索結果を院と会議名で絞り込む。院は選ぶとすぐに、会議名は Enter で確定したときに変える（FR-011）。
// 見えるラベルは置かず、プレースホルダーで示し、読み上げの名前は aria-label で付ける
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
      className="flex w-full gap-2 sm:w-auto"
    >
      {/* 選んでいないときは、プレースホルダーと同じ色で「院を選択」を出す。選び直すと、すべての院に戻る */}
      <Select
        aria-label="院"
        value={value.house}
        onChange={(event) => {
          const house = event.currentTarget.value;
          if (isHouse(house)) onChange({ ...value, house });
        }}
        className={`[&>option]:text-foreground ${value.house === "all" ? "text-subtle-foreground" : "text-foreground"}`}
      >
        <option value="all">院を選択</option>
        {FILTER_HOUSES.map((house) => (
          <option key={house} value={house}>
            {house}
          </option>
        ))}
      </Select>
      <form onSubmit={submitMeeting} className="min-w-0 flex-1 sm:flex-none">
        <span className={`${FRAME_CLASS} w-full sm:w-50`}>
          {/* URL の条件が変わったら、入力の途中の文を捨てて条件に合わせる */}
          <input
            key={value.meeting}
            name="meeting"
            type="search"
            aria-label="会議名"
            defaultValue={value.meeting}
            placeholder="会議名を入力"
            enterKeyHint="search"
            className={`${FIELD_CLASS} text-foreground`}
          />
        </span>
      </form>
    </div>
  );
}
