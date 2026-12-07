import { createFileRoute } from "@tanstack/react-router";

import { MeetingPage } from "@/pages/MeetingPage";

// meetingId は Meeting.id（API の issueID）と同じ値
export const Route = createFileRoute("/meetings/$meetingId")({
  component: MeetingPage,
});
