import { createFileRoute } from "@tanstack/react-router";

import { MeetingsPage } from "@/pages/MeetingsPage";

export const Route = createFileRoute("/meetings/")({
  component: MeetingsPage,
});
