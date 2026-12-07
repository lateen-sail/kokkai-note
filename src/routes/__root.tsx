import { createRootRoute } from "@tanstack/react-router";

import { RootLayout } from "@/components/my/navigation/RootLayout";
import { NotFoundPage } from "@/pages/NotFoundPage";

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});
