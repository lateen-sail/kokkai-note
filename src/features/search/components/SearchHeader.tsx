import type { ReactNode } from "react";

import { SearchFilters } from "@/features/search/components/SearchFilters";
import type { SearchFilter } from "@/lib/searchParams";

const countFormat = new Intl.NumberFormat("ja-JP");

type SearchHeaderProps = {
  title: ReactNode;
  total?: number;
  filter: SearchFilter;
  onFilterChange: (filter: SearchFilter) => void;
};

// 検索結果の上部。見出しと件数の下に、絞り込みと並び順を1行に並べる（FR-011）
export function SearchHeader({
  title,
  total,
  filter,
  onFilterChange,
}: SearchHeaderProps) {
  return (
    <section className="mb-4">
      {title}
      {/* 件数が分かるまでも高さを保ち、結果が出たときに下の要素が動かないようにする */}
      <p className="mb-6 min-h-[1lh] text-body-sm text-muted-foreground">
        {total === undefined ? null : `${countFormat.format(total)} 件の発言`}
      </p>
      {/* 0件や取得の失敗のときも条件を戻せるよう、絞り込みはいつも出す。幅が狭いと並び順は次の行の右に回る */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SearchFilters value={filter} onChange={onFilterChange} />
        {total !== undefined && total > 0 ? (
          <p className="ml-auto text-caption text-subtle-foreground">
            新しい順
          </p>
        ) : null}
      </div>
    </section>
  );
}
