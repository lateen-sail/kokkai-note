import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { THEME_IDS } from "@/lib/themes";
import { SearchPage } from "@/pages/SearchPage";

// 知らないテーマは、なかったものとして扱う。語の検証と絞り込みの条件は #22 以降で足す
const searchSchema = z.object({
  theme: z.enum(THEME_IDS).optional().catch(undefined),
  q: z.string().optional(),
  speaker: z.string().optional(),
});

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchPage,
});
