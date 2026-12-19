import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/mini";

import { pageHead } from "@/lib/pageHead";
import { FILTER_HOUSES } from "@/lib/searchParams";
import { THEME_IDS } from "@/lib/themes";
import { SearchPage } from "@/pages/SearchPage";

// 知らないテーマ、院と、廃止した speaker、period は、なかったものとして扱う
const searchSchema = z.object({
  theme: z.catch(z.optional(z.enum(THEME_IDS)), undefined),
  q: z.optional(z.string()),
  house: z.catch(z.optional(z.enum(FILTER_HOUSES)), undefined),
  meeting: z.optional(z.string()),
});

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  head: () => pageHead({ title: "検索結果", isIndexed: false }),
  component: SearchPage,
});
