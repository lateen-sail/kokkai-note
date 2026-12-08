import type { ReactNode } from "react";

const countFormat = new Intl.NumberFormat("ja-JP");

type SearchHeaderProps = {
  label: string;
  title: ReactNode;
  total?: number;
  children?: ReactNode;
};

// 検索結果の上部。何で探したか、見出し、件数を並べ、下にタグなどを置く
export function SearchHeader({
  label,
  title,
  total,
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
        {total === undefined ? null : `${countFormat.format(total)} 件の発言`}
      </p>
      {children}
    </section>
  );
}
