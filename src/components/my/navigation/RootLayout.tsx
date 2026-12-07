import { Outlet } from "@tanstack/react-router";

// サイドバーとモバイルのメニューは #17 で足す
export function RootLayout() {
  return (
    <main className="min-w-0 px-4 pt-6 pb-16 lg:px-12 lg:pt-10">
      <Outlet />
    </main>
  );
}
