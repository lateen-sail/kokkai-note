import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { LatestMeetings } from "@/features/meeting/components/LatestMeetings";
import { dailyMeetings } from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { renderWithProviders } from "@/test/render";

const [record] = dailyMeetings.meetings;
if (record === undefined) throw new Error("見本の会議がない");

const respondWithCount = (count: number) => {
  server.use(
    http.get(DAILY_ENDPOINTS.meetings, () =>
      HttpResponse.json({
        meetings: Array.from({ length: count }, (_, index) => ({
          ...record,
          id: `meeting-${String(index)}`,
          date: `2026-10-${String(30 - index)}`,
        })),
        themesByMeeting: {},
      }),
    ),
  );
};

const findMeetingLinks = () =>
  screen.findAllByRole("link", { name: /発言 .* 件/ });

it("[3302] 最近の会議を新しい順に5件まで表示し、選ぶと会議の画面へ移れる", async () => {
  respondWithCount(7);
  renderWithProviders(<LatestMeetings />);

  const links = await findMeetingLinks();
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "/meetings/meeting-0",
    "/meetings/meeting-1",
    "/meetings/meeting-2",
    "/meetings/meeting-3",
    "/meetings/meeting-4",
  ]);
  expect(
    screen.getByRole("link", { name: "最近の会議をすべて見る" }),
  ).toHaveAttribute("href", "/meetings");
});

it("[3302] 会議がないときは、表示できる会議がないことを表示する", async () => {
  respondWithCount(0);
  renderWithProviders(<LatestMeetings />);

  expect(
    await screen.findByText("表示できる会議はありません"),
  ).toBeInTheDocument();
});

it("[3302] 取得に失敗すると、取得失敗の表示を出す", async () => {
  server.use(http.get(DAILY_ENDPOINTS.meetings, () => HttpResponse.error()));
  renderWithProviders(<LatestMeetings />);

  expect(await screen.findByText("会議を読み込んでいます")).toBeInTheDocument();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "会議を読み込めませんでした",
  );
});
