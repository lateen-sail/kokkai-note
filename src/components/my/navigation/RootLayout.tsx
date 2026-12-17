import { HeadContent, Outlet } from "@tanstack/react-router";
import { useState } from "react";

import { MobileMenu } from "@/components/my/navigation/MobileMenu";
import { Sidebar } from "@/components/my/navigation/Sidebar";

export function RootLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="flex flex-col lg:flex-row">
      {/* 画面ごとの題と説明文。React が head へ移す */}
      <HeadContent />
      <MobileMenu isOpen={isMenuOpen} onOpenChange={setIsMenuOpen} />
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 pt-6 pb-16 lg:px-12 lg:pt-10">
        <Outlet />
      </main>
    </div>
  );
}
