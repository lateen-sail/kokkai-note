import type { LucideIcon } from "lucide-react";

type SectionHeadingProps = {
  id: string;
  icon: LucideIcon;
  children: string;
};

// セクションの見出し。下半分に蛍光ペンを引く（DESIGN.md 5-2）
export function SectionHeading({
  id,
  icon: Icon,
  children,
}: SectionHeadingProps) {
  return (
    <h2
      id={id}
      className="flex items-center gap-2 text-heading-3 font-bold text-primary"
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span className="bg-linear-to-t from-highlight from-40% to-transparent to-40% px-1">
        {children}
      </span>
    </h2>
  );
}
