import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/mini";

import { pageHead } from "@/lib/pageHead";
import { THEME_IDS } from "@/lib/themes";
import { MeetingPage } from "@/pages/MeetingPage";

// 知らないテーマは、なかったものとして扱う
const meetingSearchSchema = z.object({
  theme: z.catch(z.optional(z.enum(THEME_IDS)), undefined),
});

// meetingId は Meeting.id（API の issueID）と同じ値
export const Route = createFileRoute("/meetings/$meetingId")({
  validateSearch: meetingSearchSchema,
  head: () => pageHead({ title: "会議", isIndexed: false }),
  component: MeetingPage,
});
