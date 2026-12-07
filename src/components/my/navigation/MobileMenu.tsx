import { Menu, X } from "lucide-react";
import type { MouseEvent } from "react";

import { Logo } from "@/components/my/display/Logo";
import { SidebarContent } from "@/components/my/navigation/Sidebar";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type MobileMenuProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

const ICON_BUTTON_CLASS =
  "grid size-10 place-items-center rounded-full transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

export function MobileMenu({ isOpen, onOpenChange }: MobileMenuProps) {
  // 同じページへのリンクでは画面が変わらないため、リンクを選んだら閉じる
  function closeOnLink(event: MouseEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest("a")) {
      onOpenChange(false);
    }
  }

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <SheetTrigger className={`${ICON_BUTTON_CLASS} text-primary`}>
          <Menu className="size-5" aria-hidden="true" />
          <span className="sr-only">メニューを開く</span>
        </SheetTrigger>
      </header>
      <SheetContent
        showCloseButton={false}
        onClick={closeOnLink}
        onSubmit={() => {
          onOpenChange(false);
        }}
        className="w-72 max-w-[85vw] gap-0 overflow-y-auto overscroll-contain p-4 motion-reduce:animate-none!"
      >
        <SheetTitle className="sr-only">メニュー</SheetTitle>
        <SheetDescription className="sr-only">
          検索、ページの移動、テーマの選択
        </SheetDescription>
        <SheetClose
          className={`${ICON_BUTTON_CLASS} mb-2 ml-auto text-muted-foreground hover:text-primary`}
        >
          <X className="size-5" aria-hidden="true" />
          <span className="sr-only">閉じる</span>
        </SheetClose>
        <SidebarContent />
      </SheetContent>
    </Sheet>
  );
}
