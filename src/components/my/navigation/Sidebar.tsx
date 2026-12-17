import { Link, type LinkProps } from "@tanstack/react-router";
import {
  Calendar,
  ChevronDown,
  House,
  Info,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/my/display/Logo";
import { ThemeTag } from "@/components/my/display/ThemeTag";
import { SearchForm } from "@/components/my/input/SearchForm";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { THEMES } from "@/lib/themes";

type MenuItem = {
  to: LinkProps["to"];
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

const MENU_ITEMS: MenuItem[] = [
  { to: "/", label: "ホーム", icon: House, exact: true },
  { to: "/meetings", label: "最近の会議", icon: Calendar },
];

const ABOUT_ITEM: MenuItem = {
  to: "/about",
  label: "このアプリについて",
  icon: Info,
};

const LINK_CLASS =
  "group flex items-center gap-3 rounded-full px-3 py-2 text-body-sm text-muted-foreground transition-colors duration-150 ease-out hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=page]:font-bold";

const FILLED_CLASS =
  "aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground";

type MenuLinkProps = { item: MenuItem; className?: string };

function MenuLink({ item, className = "" }: MenuLinkProps) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.exact, includeSearch: false }}
      className={`${LINK_CLASS} ${className}`}
    >
      <Icon
        className="size-4 shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-6"
        aria-hidden="true"
      />
      {item.label}
    </Link>
  );
}

// サイドバーとモバイルのパネルで共通の中身。
// 「このアプリについて」は補足のため一番下に寄せ、選択中も面を付けずに太字だけで示す
export function SidebarContent() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <SearchForm />
      <nav aria-label="メニュー" className="grid gap-1">
        {MENU_ITEMS.map((item) => (
          <MenuLink key={item.label} item={item} className={FILLED_CLASS} />
        ))}
      </nav>
      <Collapsible defaultOpen className="border-t border-border pt-4">
        <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-full px-3 py-2 text-caption font-bold text-muted-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          テーマ
          <ChevronDown
            className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-wrap gap-1.5 px-1 pt-2">
          {THEMES.map((theme) => (
            <ThemeTag key={theme.id} theme={theme} />
          ))}
        </CollapsibleContent>
      </Collapsible>
      <nav aria-label="アプリの情報" className="mt-auto">
        <MenuLink item={ABOUT_ITEM} />
      </nav>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-3 m-3 hidden h-[calc(100vh-1.5rem)] w-60 shrink-0 flex-col overflow-y-auto rounded-lg border border-border bg-sidebar px-4 py-6 text-sidebar-foreground shadow-lg lg:flex">
      <div className="mb-6">
        <Logo />
      </div>
      <SidebarContent />
    </aside>
  );
}
