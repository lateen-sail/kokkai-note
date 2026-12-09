import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { FILTER_HOUSES, PERIODS } from "@/lib/searchParams";
import { THEME_IDS } from "@/lib/themes";
import { SearchPage } from "@/pages/SearchPage";

// 知らないテーマ、期間、院は、なかったものとして扱う
const searchSchema = z.object({
  theme: z.enum(THEME_IDS).optional().catch(undefined),
  q: z.string().optional(),
  speaker: z.string().optional(),
  period: z.enum(PERIODS).optional().catch(undefined),
  house: z.enum(FILTER_HOUSES).optional().catch(undefined),
  meeting: z.string().optional(),
});

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchPage,
});
