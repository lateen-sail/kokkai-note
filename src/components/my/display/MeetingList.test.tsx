import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { MeetingList } from "@/components/my/display/MeetingList";
import { renderWithProviders } from "@/test/render";
import type { MeetingSummary } from "@/types/kokkai";

const THEME_TAG = '[data-slot="meeting-theme"]';

const MEETING: MeetingSummary = {
  id: "122204024X00720261106",
  house: "衆議院",
  name: "議院運営委員会",
  issue: "第7号",
  date: "2026-11-06",
  url: "https://kokkai.ndl.go.jp/txt/122204024X00720261106",
  speechCount: 1234,
};

it("[2601][11710] 会議を開催日ごとにまとめ、渡した順に並べる", async () => {
  renderWithProviders(
    <MeetingList
      meetings={[
        MEETING,
        { ...MEETING, id: "b", house: "参議院", name: "予算委員会" },
        { ...MEETING, id: "c", house: "両院", date: "2026-10-30" },
      ]}
    />,
  );

  const [newer, older, ...rest] = await screen.findAllByRole("region");
  if (newer === undefined || older === undefined) throw new Error("日付がない");
  expect(rest).toHaveLength(0);
  expect(newer).toHaveAccessibleName("11/06（金）");
  expect(within(newer).getAllByRole("listitem")).toHaveLength(2);
  expect(older).toHaveAccessibleName("10/30（金）");
  expect(within(older).getAllByRole("listitem")).toHaveLength(1);
});

it("[2602][11710] 院、会議名、号、発言数を表示し、会議の画面へのリンクにする", async () => {
  renderWithProviders(<MeetingList meetings={[MEETING]} />);

  const link = await screen.findByRole("link", {
    name: "衆議院 議院運営委員会 第7号 発言 1,234 件",
  });
  expect(link).toHaveAttribute("href", "/meetings/122204024X00720261106");
  expect(link.querySelector(".lucide-arrow-right")).toBeNull();
});

it("[2903] 会議の行に、関係するテーマのタグを表示する", async () => {
  renderWithProviders(
    <MeetingList
      meetings={[MEETING, { ...MEETING, id: "none" }]}
      themesByMeeting={{ [MEETING.id]: ["prices", "pension"] }}
    />,
  );

  const [row, rowWithout] = await screen.findAllByRole("listitem");
  if (row === undefined || rowWithout === undefined) {
    throw new Error("会議の行がない");
  }
  expect(
    [...row.querySelectorAll(THEME_TAG)].map((tag) => tag.textContent),
  ).toEqual(["物価・賃金", "年金"]);
  expect(rowWithout.querySelectorAll(THEME_TAG)).toHaveLength(0);
  expect(
    row.querySelector('[data-slot="theme-skeleton"]'),
  ).not.toBeInTheDocument();
});

it("[2903] タグは3つまで表示し、残りは数で示す", async () => {
  renderWithProviders(
    <MeetingList
      meetings={[MEETING]}
      themesByMeeting={{
        [MEETING.id]: ["prices", "parenting", "education", "work", "housing"],
      }}
    />,
  );

  const row = await screen.findByRole("listitem");
  expect(row.querySelectorAll(THEME_TAG)).toHaveLength(3);
  expect(within(row).getByText("ほか 2")).toBeInTheDocument();
});

it("[2903] 判定中は、見つかったタグに続けてスケルトンを表示する", async () => {
  renderWithProviders(
    <MeetingList
      meetings={[MEETING]}
      themesByMeeting={{ [MEETING.id]: ["pension"] }}
      isDetectingThemes
    />,
  );

  const row = await screen.findByRole("listitem");
  expect(row.querySelector(THEME_TAG)).toHaveTextContent("年金");
  expect(row.querySelector('[data-slot="theme-skeleton"]')).toBeInTheDocument();
});

it("[2903] テーマを渡さないときは、タグの場所を出さない", async () => {
  renderWithProviders(<MeetingList meetings={[MEETING]} />);

  const row = await screen.findByRole("listitem");
  expect(row.querySelectorAll(THEME_TAG)).toHaveLength(0);
  expect(
    row.querySelector('[data-slot="theme-skeleton"]'),
  ).not.toBeInTheDocument();
});
