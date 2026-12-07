import { fireEvent, screen, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { LatestSpeech } from "@/features/search/components/LatestSpeech";
import { server } from "@/mocks/server";
import { renderWithProviders } from "@/test/render";

import speechEmpty from "../../../../fixtures/kokkai/speech/empty.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";

const RETRY_DELAY_MS = 100;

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
