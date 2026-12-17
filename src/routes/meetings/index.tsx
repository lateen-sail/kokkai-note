import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/mini";

import { MEETING_FILTERS } from "@/features/meeting/utils/meetingFilter";
import { pageHead } from "@/lib/pageHead";
import { MeetingsPage } from "@/pages/MeetingsPage";

// 知らない条件は、なかったものとして扱う
const meetingsSearchSchema = z.object({
  filter: z.catch(z.optional(z.enum(MEETING_FILTERS)), undefined),
});

export const Route = createFileRoute("/meetings/")({
  validateSearch: meetingsSearchSchema,
  head: () =>
    pageHead({
      title: "最近の会議",
      description:
        "直近60日に開かれた衆議院と参議院の会議を、開催日の新しい順に並べています。会議ごとに、話されたテーマがわかります。",
      isIndexed: true,
    }),
  component: MeetingsPage,
});
