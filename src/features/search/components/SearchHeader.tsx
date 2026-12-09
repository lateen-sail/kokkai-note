import type { ReactNode } from "react";

import { SearchFilters } from "@/features/search/components/SearchFilters";
import { PERIOD_LABELS, type SearchFilter } from "@/lib/searchParams";

const countFormat = new Intl.NumberFormat("ja-JP");

type SearchHeaderProps = {
  label: string;
  title: ReactNode;
  total?: number;
  filter: SearchFilter;
  onFilterChange: (filter: SearchFilter) => void;
  children?: ReactNode;
};

// 期間で絞り込んだときは、件数の前に期間を添える
const countText = (total: number, period: SearchFilter["period"]): string => {
  const count = `${countFormat.format(total)} 件の発言`;
  return period === "all" ? count : `${PERIOD_LABELS[period]} ・ ${count}`;
};

// 検索結果の上部。何で探したか、見出し、件数を並べ、下にタグなどと絞り込みを置く
export function SearchHeader({
  label,
  title,
  total,
  filter,
  onFilterChange,
  children,
}: SearchHeaderProps) {
  return (
    <section className="mb-8">
      <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-highlight px-3 py-1 text-caption font-bold text-primary">
        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
        {label}
      </p>
      {title}
      {/* 件数が分かるまでも高さを保ち、結果が出たときに下の要素が動かないようにする */}
      <p className="mb-6 min-h-[1lh] text-body-sm text-muted-foreground">
        {total === undefined ? null : countText(total, filter.period)}
      </p>
      {children}
      <SearchFilters value={filter} onChange={onFilterChange} />
    </section>
  );
}
