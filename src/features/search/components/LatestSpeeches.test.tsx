import { fireEvent, screen, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { LatestSpeeches } from "@/features/search/components/LatestSpeeches";
import { themeOfDay } from "@/features/search/utils/themeOfDay";
import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { renderWithProviders } from "@/test/render";
import type { Speech } from "@/types/kokkai";

import speechEmpty from "../../../../fixtures/kokkai/speech/empty.json";
import speechSuccess from "../../../../fixtures/kokkai/speech/success.json";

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

it("[3301] 今日のテーマの新しい発言を、発言カードで表示する", async () => {
  renderWithProviders(<LatestSpeeches />);

  expect(
    await screen.findByText("新しい発言を読み込んでいます"),
  ).toBeInTheDocument();
  const cards = await screen.findAllByRole("article");
  // 見本の発言は3件
  expect(cards).toHaveLength(3);
  const theme = themeOfDay(new Date());
  for (const card of cards) {
    // 本文の一致した語にも同じ文字が出ることがあるため、1つ以上あることを確かめる
    expect(within(card).getAllByText(theme.name).length).toBeGreaterThan(0);
  }
  expect(screen.queryByText(/^今日は/)).toBeNull();
});

it("[11709] 新しい発言を4件求め、4件表示する", async () => {
  const [record] = speechSuccess.speechRecord;
  const requested: (string | null)[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      const count = new URL(request.url).searchParams.get("maximumRecords");
      requested.push(count);
      return HttpResponse.json({
        ...speechSuccess,
        speechRecord: Array.from({ length: Number(count) }, (_, index) => ({
          ...record,
          speechID: `speech-${String(index)}`,
        })),
      });
    }),
  );
  renderWithProviders(<LatestSpeeches />);

  expect(await screen.findAllByRole("article")).toHaveLength(4);
  expect(requested).toEqual(["4"]);
});

it("[1101] 取得に失敗すると、読み込めなかったことを表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));

  renderWithProviders(<LatestSpeeches />);

  expect(
    await screen.findByText(/新しい発言を読み込めませんでした/),
  ).toBeInTheDocument();
});

it("[1802] 取得に失敗すると、新しい発言の場所に取得失敗の表示を出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));

  renderWithProviders(<LatestSpeeches />);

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

  renderWithProviders(<LatestSpeeches />);

  fireEvent.click(
    await screen.findByRole("button", { name: "再読み込みする" }),
  );

  expect(
    await screen.findByText("新しい発言を読み込んでいます"),
  ).toBeInTheDocument();
  expect(await screen.findAllByRole("article")).toHaveLength(3);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(requests).toHaveLength(2);
  expect(requests.every((url) => url.startsWith(SPEECH_ENDPOINT))).toBe(true);
  server.events.removeAllListeners();
});

it("[1101] 発言がないと、ないことを表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechEmpty)));

  renderWithProviders(<LatestSpeeches />);

  expect(await screen.findByText("新しい発言はありません")).toBeInTheDocument();
});

it("[5602] 保存した結果の取り直しに失敗すると、保存した発言と取得失敗の表示を両方出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  const queryClient = createQueryClient();
  // 1日を過ぎた、保存から復元した結果
  queryClient.setQueryData(
    ["speeches", { any: themeOfDay(new Date()).keyword, maximumRecords: 4 }],
    { total: 1, items: [{ ...STORED_SPEECH }] },
    { updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000 },
  );

  renderWithProviders(<LatestSpeeches />, { queryClient });

  const region = await screen.findByRole("region", { name: "新しい発言" });
  expect(await within(region).findByRole("alert")).toHaveTextContent(
    "新しい発言を読み込めませんでした",
  );
  expect(within(region).getByText("保存した発言者")).toBeInTheDocument();
  expect(within(region).getByText(/保存した本文/)).toBeInTheDocument();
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
    ["speeches", { any: themeOfDay(new Date()).keyword, maximumRecords: 4 }],
    { total: 1, items: [{ ...STORED_SPEECH }] },
    { updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000 },
  );
  renderWithProviders(<LatestSpeeches />, { queryClient });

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
