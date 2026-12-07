import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SearchPage } from "@/pages/SearchPage";

// 値の中身の検証と絞り込みの条件は #21 以降で足す
const searchSchema = z.object({
  theme: z.string().optional(),
  q: z.string().optional(),
  speaker: z.string().optional(),
});

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchPage,
});
