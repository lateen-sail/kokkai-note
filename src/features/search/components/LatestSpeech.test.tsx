import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { LatestSpeech } from "@/features/search/components/LatestSpeech";
import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { renderWithProviders } from "@/test/render";
import type { Speech } from "@/types/kokkai";

import speechEmpty from "../../../../fixtures/kokkai/speech/empty.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";

const RETRY_DELAY_MS = 100;

const STORED_SPEECH: Speech = {
  id: "stored-1",
  meetingId: "meeting-1",
  order: 1,
  speaker: "保存した発言者",
  text: "保存した本文",
  house: "衆議院",
  meetingName: "予算委員会",
  date: "2026-10-01",
  url: "https://kokkai.ndl.go.jp/txt/meeting-1/1",
};

it("[1101] 新しい発言を、発言者と本文で表示する", async () => {
  renderWithProviders(<LatestSpeech />);

  expect(
    await screen.findByText("新しい発言を読み込んでいます"),
  ).toBeInTheDocument();
  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  expect(screen.getByText(/地方創生を担当する/)).toBeInTheDocument();
});

it("[1101] 取得に失敗すると、読み込めなかったことを表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));

  renderWithProviders(<LatestSpeech />);

  expect(
    await screen.findByText(/新しい発言を読み込めませんでした/),
  ).toBeInTheDocument();
});

it("[1802] 取得に失敗すると、新しい発言の場所に取得失敗の表示を出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));

  renderWithProviders(<LatestSpeech />);

  const region = await screen.findByRole("region", { name: "新しい発言" });
  expect(await within(region).findByRole("alert")).toHaveTextContent(
    "新しい発言を読み込めませんでした",
  );
  expect(
    within(region).getByRole("button", { name: "再読み込みする" }),
  ).toBeInTheDocument();
});

it("[1803] 再読み込みのボタンを押すと、新しい発言だけを取得し直して表示する", async () => {
  const requests: string[] = [];
  server.events.on("request:start", ({ request }) => {
    requests.push(request.url);
  });
  // 取り直しの間の表示を見るため、2回目は少し待ってから見本のデータを返す
  server.use(
    http.get(SPEECH_ENDPOINT, () => HttpResponse.error(), { once: true }),
    http.get(SPEECH_ENDPOINT, async () => {
      await delay(RETRY_DELAY_MS);
    }),
  );

  renderWithProviders(<LatestSpeech />);

  fireEvent.click(
    await screen.findByRole("button", { name: "再読み込みする" }),
  );

  expect(
    await screen.findByText("新しい発言を読み込んでいます"),
  ).toBeInTheDocument();
  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(requests).toHaveLength(2);
  expect(requests.every((url) => url.startsWith(SPEECH_ENDPOINT))).toBe(true);
  server.events.removeAllListeners();
});

it("[1101] 発言がないと、ないことを表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechEmpty)));

  renderWithProviders(<LatestSpeech />);

  expect(await screen.findByText("新しい発言はありません")).toBeInTheDocument();
});

it("[5602] 保存した結果の取り直しに失敗すると、保存した発言と取得失敗の表示を両方出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  const queryClient = createQueryClient();
  // 1日を過ぎた、保存から復元した結果
  queryClient.setQueryData(
    ["speeches", { any: "物価", maximumRecords: 1 }],
    { total: 1, items: [{ ...STORED_SPEECH }] },
    { updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000 },
  );

  render(
    <QueryClientProvider client={queryClient}>
      <LatestSpeech />
    </QueryClientProvider>,
  );

  const region = await screen.findByRole("region", { name: "新しい発言" });
  expect(await within(region).findByRole("alert")).toHaveTextContent(
    "新しい発言を読み込めませんでした",
  );
  expect(within(region).getByText("保存した発言者")).toBeInTheDocument();
  expect(within(region).getByText("保存した本文")).toBeInTheDocument();
});

it("[5602] 保存した発言を出したまま取り直すと、読み込み中の表示を添え、成功すると失敗の表示を消す", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, () => HttpResponse.error(), { once: true }),
    http.get(SPEECH_ENDPOINT, async () => {
      await delay(RETRY_DELAY_MS);
      return HttpResponse.json(speechEmpty);
    }),
  );
  const queryClient = createQueryClient();
  queryClient.setQueryData(
    ["speeches", { any: "物価", maximumRecords: 1 }],
    { total: 1, items: [{ ...STORED_SPEECH }] },
    { updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000 },
  );
  render(
    <QueryClientProvider client={queryClient}>
      <LatestSpeech />
    </QueryClientProvider>,
  );

  fireEvent.click(
    await screen.findByRole("button", { name: "再読み込みする" }),
  );

  expect(
    await screen.findByText("新しい発言を読み込んでいます"),
  ).toBeInTheDocument();
  expect(screen.getByText("保存した発言者")).toBeInTheDocument();
  expect(await screen.findByText("新しい発言はありません")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
