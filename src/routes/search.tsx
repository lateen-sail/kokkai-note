import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/mini";

import { FILTER_HOUSES, PERIODS } from "@/lib/searchParams";
import { THEME_IDS } from "@/lib/themes";
import { SearchPage } from "@/pages/SearchPage";

// 知らないテーマ、期間、院は、なかったものとして扱う
const searchSchema = z.object({
  theme: z.catch(z.optional(z.enum(THEME_IDS)), undefined),
  q: z.optional(z.string()),
  speaker: z.optional(z.string()),
  period: z.catch(z.optional(z.enum(PERIODS)), undefined),
  house: z.catch(z.optional(z.enum(FILTER_HOUSES)), undefined),
  meeting: z.optional(z.string()),
});

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchPage,
});
