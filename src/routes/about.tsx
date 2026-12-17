import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "@/lib/pageHead";
import { AboutPage } from "@/pages/AboutPage";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead({
      title: "このアプリについて",
      description:
        "国会ノートの使い方、データの出典と更新の時期、発言の著作権、プライバシーポリシーをまとめています。",
      isIndexed: true,
    }),
  component: AboutPage,
});
