import { Link } from "@tanstack/react-router";

// 罫線のページの1行に蛍光ペンを引いた形（DESIGN.md 5-6）
export function Logo() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 rounded-full text-body font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="size-6 shrink-0"
        aria-hidden="true"
      >
        <rect
          x="3.5"
          y="2.5"
          width="17"
          height="19"
          rx="2.2"
          className="fill-background"
        />
        <rect
          x="6"
          y="10.4"
          width="12"
          height="4"
          rx="0.6"
          stroke="none"
          className="fill-highlight"
        />
        <path d="M7 7.5h10M7 12.4h10M7 17.3h6" />
      </svg>
      <span>国会ノート</span>
    </Link>
  );
}
