import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "@/lib/pageHead";
import { HomePage } from "@/pages/HomePage";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      description:
        "物価、子育て、年金など10のテーマから国会の発言を探し、会議を質問と答弁の会話の形で読めます。発言は要約せず、原文のまま表示します。",
      isIndexed: true,
    }),
  component: HomePage,
});
