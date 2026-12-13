import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/mini";

import { MEETING_FILTERS } from "@/features/meeting/utils/meetingFilter";
import { MeetingsPage } from "@/pages/MeetingsPage";

// 知らない条件は、なかったものとして扱う
const meetingsSearchSchema = z.object({
  filter: z.catch(z.optional(z.enum(MEETING_FILTERS)), undefined),
});

export const Route = createFileRoute("/meetings/")({
  validateSearch: meetingsSearchSchema,
  component: MeetingsPage,
});
