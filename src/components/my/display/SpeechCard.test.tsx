import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { THEMES } from "@/lib/themes";
import { renderWithProviders } from "@/test/render";
import type { Speech } from "@/types/kokkai";

import { SpeechCard } from "./SpeechCard";

const theme = THEMES[0];
if (!theme) throw new Error("テーマの定義がない");

const speech: Speech = {
  id: "121704024X00320261008_5",
  meetingId: "121704024X00320261008",
  house: "衆議院",
  meetingName: "予算委員会",
  date: "2026-10-08",
  order: 5,
  speaker: "山田花子",
  faction: "〇〇会派",
  text: "物価の上昇に賃金が\n追いついていない現状を伺います。",
  url: "https://kokkai.ndl.go.jp/txt/121704024X00320261008/5",
};

it("[1901] テーマのタグ、質問・答弁の別、本文、発言者、会派、日付、院、会議名が表示される", async () => {
  renderWithProviders(
    <SpeechCard speech={speech} kind="question" theme={theme} />,
  );

  const card = await screen.findByRole("article");
  const scope = within(card);
  expect(scope.getByText(theme.name)).toBeInTheDocument();
  expect(scope.getByText("質問")).toBeInTheDocument();
  expect(scope.getByText(speech.speaker)).toBeInTheDocument();
  expect(scope.getByText("〇〇会派")).toBeInTheDocument();
  expect(scope.getByText("2026-10-08")).toBeInTheDocument();
  expect(scope.getByText("衆議院")).toBeInTheDocument();
  expect(scope.getByText("予算委員会")).toBeInTheDocument();
});

it("[1901] 答弁の別を表示し、テーマと会派がないときはタグと会派を出さない", async () => {
  const withoutFaction: Speech = { ...speech, faction: undefined };
  renderWithProviders(<SpeechCard speech={withoutFaction} kind="answer" />);

  const card = await screen.findByRole("article");
  expect(within(card).getByText("答弁")).toBeInTheDocument();
  expect(within(card).queryByText(theme.name)).toBeNull();
  expect(within(card).queryByText("〇〇会派")).toBeNull();
});

it("[1902] 本文は原文のまま表示し、一致した語にマーカーを引く", async () => {
  renderWithProviders(
    <SpeechCard
      speech={speech}
      kind="question"
      theme={theme}
      highlightWords={["賃金"]}
    />,
  );

  const card = await screen.findByRole("article");
  const mark = card.querySelector("mark");
  expect(mark).toHaveTextContent("賃金");
  expect(mark?.closest("p")?.textContent).toContain(speech.text);
});

it("[1903][11601][11705][13504] カードは矢印を出さずに会議の画面へ、日付から会議名までの行は会議録へ移り、発言者名はリンクにしない", async () => {
  renderWithProviders(<SpeechCard speech={speech} kind="question" />);

  const meetingLink = await screen.findByRole("link", {
    name: "予算委員会の会議を開く",
  });
  expect(meetingLink).toHaveAttribute("href", `/meetings/${speech.meetingId}`);
  expect(screen.getByText(speech.speaker)).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: speech.speaker })).toBeNull();
  const sourceLink = screen.getByRole("link", {
    name: "2026-10-08 衆議院 予算委員会の原文（新しいタブで開きます）",
  });
  expect(sourceLink).toHaveTextContent("2026-10-08衆議院予算委員会");
  expect(
    sourceLink.querySelector(".lucide-square-arrow-up-right-exit"),
  ).toBeInTheDocument();
  // 本文の文末には、原文へのリンクを置かない
  expect(screen.getAllByRole("link")).toHaveLength(2);
  expect(document.querySelector(".lucide-arrow-right")).toBeNull();
  expect(sourceLink).toHaveAttribute("href", speech.url);
  expect(sourceLink).toHaveAttribute("target", "_blank");
  expect(sourceLink).toHaveAttribute("rel", "noopener noreferrer");
});

it("[13501] 本文は5行で折りたたみ、文末の改行を除く", async () => {
  renderWithProviders(
    <SpeechCard
      speech={{ ...speech, text: `${speech.text}\n` }}
      kind="question"
    />,
  );

  const card = await screen.findByRole("article");
  const content = card.querySelector("p");
  expect(content?.textContent).toBe(speech.text);
  expect(content).toHaveClass("line-clamp-(--lines)");
  expect(content?.style.getPropertyValue("--lines")).toBe("5");
});

it("[2101] 委員長などの議事進行の発言は「議事進行」と表示する", async () => {
  renderWithProviders(<SpeechCard speech={speech} kind="chair" />);

  const card = await screen.findByRole("article");
  expect(within(card).getByText("議事進行")).toBeInTheDocument();
});

it("[3101] テーマがあるときは、会議のリンクにテーマを付ける", async () => {
  renderWithProviders(
    <SpeechCard speech={speech} kind="question" theme={theme} />,
  );

  expect(
    await screen.findByRole("link", { name: /の会議を開く$/ }),
  ).toHaveAttribute("href", `/meetings/${speech.meetingId}?theme=${theme.id}`);
});
