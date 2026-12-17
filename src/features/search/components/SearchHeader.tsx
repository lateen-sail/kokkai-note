import type { ReactNode } from "react";

import { SearchFilters } from "@/features/search/components/SearchFilters";
import { PERIOD_LABELS, type SearchFilter } from "@/lib/searchParams";

const countFormat = new Intl.NumberFormat("ja-JP");

type SearchHeaderProps = {
  title: ReactNode;
  total?: number;
  filter: SearchFilter;
  onFilterChange: (filter: SearchFilter) => void;
};

// 期間で絞り込んだときは、件数の前に期間を添える
const countText = (total: number, period: SearchFilter["period"]): string => {
  const count = `${countFormat.format(total)} 件の発言`;
  return period === "all" ? count : `${PERIOD_LABELS[period]} ・ ${count}`;
};

// 検索結果の上部。見出しと件数を並べ、下に絞り込みを置く
export function SearchHeader({
  title,
  total,
  filter,
  onFilterChange,
}: SearchHeaderProps) {
  return (
    <section className="mb-8">
      {title}
      {/* 件数が分かるまでも高さを保ち、結果が出たときに下の要素が動かないようにする */}
      <p className="mb-6 min-h-[1lh] text-body-sm text-muted-foreground">
        {total === undefined ? null : countText(total, filter.period)}
      </p>
      <SearchFilters value={filter} onChange={onFilterChange} />
    </section>
  );
}
