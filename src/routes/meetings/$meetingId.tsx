import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { THEME_IDS } from "@/lib/themes";
import { MeetingPage } from "@/pages/MeetingPage";

// 知らないテーマは、なかったものとして扱う
const meetingSearchSchema = z.object({
  theme: z.enum(THEME_IDS).optional().catch(undefined),
});

// meetingId は Meeting.id（API の issueID）と同じ値
export const Route = createFileRoute("/meetings/$meetingId")({
  validateSearch: meetingSearchSchema,
  component: MeetingPage,
});
