import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { Conversation } from "@/features/meeting/components/Conversation";
import { THEMES } from "@/lib/themes";
import { renderWithProviders } from "@/test/render";
import type { Speech } from "@/types/kokkai";

const createSpeech = (order: number, fields: Partial<Speech> = {}): Speech => ({
  id: `meeting_${order}`,
  meetingId: "meeting",
  house: "衆議院",
  meetingName: "総務委員会",
  date: "2026-10-22",
  order,
  speaker: `発言者${order}`,
  text: `○発言者${order}君 発言${order}です。`,
  url: `https://kokkai.ndl.go.jp/txt/meeting/${order}`,
  ...fields,
});

const CHAIR = createSpeech(1, {
  speaker: "三浦信祐",
  faction: "公明党",
  text: "○委員長（三浦信祐君） 開会いたします。",
});
const QUESTION = createSpeech(2, {
  speaker: "山田花子",
  faction: "〇〇会派",
  text: "○山田花子君 伺います。",
});
const ANSWER = createSpeech(3, {
  speaker: "藤井比早之",
  faction: "自由民主党・無所属の会",
  position: "総務大臣",
  text: "○国務大臣（藤井比早之君） お答えします。",
});

const findItems = async () => {
  const list = await screen.findByRole("list", { name: "発言" });
  return within(list).getAllByRole("listitem");
};

const withinItem = (items: HTMLElement[], index: number) => {
  const item = items[index];
  if (item === undefined) throw new Error("発言がない");
  return within(item);
};

afterEach(() => {
  vi.restoreAllMocks();
});

it("[3002][13203] 発言を順番どおりに、質問と議事進行は左、答弁は右に並べ、種類を1回だけ伝える", async () => {
  renderWithProviders(<Conversation speeches={[CHAIR, QUESTION, ANSWER]} />);

  const items = await findItems();
  expect(items.map((item) => item.dataset.role)).toEqual([
    "chair",
    "question",
    "answer",
  ]);
  expect(items.map((item) => item.dataset.align)).toEqual([
    "left",
    "left",
    "right",
  ]);
  for (const [index, label] of ["議事進行", "質問", "答弁"].entries()) {
    expect(withinItem(items, index).getByText(label)).toBeInTheDocument();
  }
});

it("[13203] 議事進行だけに、見えるラベルを発言者名の横に出す", async () => {
  renderWithProviders(<Conversation speeches={[CHAIR, QUESTION, ANSWER]} />);

  const items = await findItems();
  const label = withinItem(items, 0).getByText("議事進行");
  expect(label).not.toHaveClass("sr-only");
  expect(label.closest("[aria-hidden]")).toBeNull();
  expect(withinItem(items, 1).getByText("質問")).toHaveClass("sr-only");
  expect(withinItem(items, 2).getByText("答弁")).toHaveClass("sr-only");
});

it("[11601] 発言者名、会派、役職を添え、発言者名はリンクにしない", async () => {
  renderWithProviders(<Conversation speeches={[CHAIR, QUESTION, ANSWER]} />);

  const items = await findItems();
  for (const [index, speech] of [CHAIR, QUESTION, ANSWER].entries()) {
    const scope = withinItem(items, index);
    expect(scope.getByText(speech.speaker)).toBeInTheDocument();
    expect(scope.queryByRole("link", { name: speech.speaker })).toBeNull();
    expect(scope.getByText(speech.faction ?? "")).toBeInTheDocument();
  }
  expect(withinItem(items, 2).getByText("総務大臣")).toBeInTheDocument();
});

it("[11711] 長い発言も折りたたまず、全文を出す", async () => {
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(500);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  renderWithProviders(<Conversation speeches={[CHAIR, QUESTION, ANSWER]} />);

  for (const { text } of [CHAIR, QUESTION, ANSWER]) {
    expect(await screen.findByText(text)).toBeInTheDocument();
  }
  expect(screen.queryByRole("button", { name: "続きを見る" })).toBeNull();
});

it("[11712] 答弁の面と同じ色のテーマは、見えるよう蛍光ペンの色でマーカーを引く", async () => {
  const theme = THEMES.find((item) => item.id === "diplomacy");
  const [word] = theme?.words ?? [];
  if (theme === undefined || word === undefined)
    throw new Error("テーマの定義がない");
  renderWithProviders(
    <Conversation
      speeches={[{ ...ANSWER, text: `${ANSWER.text}${word}` }]}
      theme={theme}
    />,
  );

  const mark = (await screen.findByText(word)).getAttribute("style");
  expect(mark).toContain("--highlight)");
});

it("[3005] 各発言の原文を、新しいタブで開く", async () => {
  renderWithProviders(<Conversation speeches={[CHAIR, QUESTION, ANSWER]} />);

  const items = await findItems();
  for (const [index, speech] of [CHAIR, QUESTION, ANSWER].entries()) {
    const link = withinItem(items, index).getByRole("link", { name: /^原文/ });
    expect(link).toHaveAttribute("href", speech.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
});

it("[3002] 発言が多いと50件ずつ出し、「もっと見る」で足した最初の発言へフォーカスを移す", async () => {
  const speeches = Array.from({ length: 70 }, (_, i) => createSpeech(i + 1));
  renderWithProviders(<Conversation speeches={speeches} />);
  expect(await findItems()).toHaveLength(50);

  fireEvent.click(screen.getByRole("button", { name: "もっと見る" }));

  const items = await findItems();
  expect(items).toHaveLength(70);
  expect(items[50]).toHaveFocus();
  expect(screen.queryByRole("button", { name: "もっと見る" })).toBeNull();
});
