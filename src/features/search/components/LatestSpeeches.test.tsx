import { fireEvent, screen, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { LatestSpeeches } from "@/features/search/components/LatestSpeeches";
import { themeOfDay } from "@/features/search/utils/themeOfDay";
import { createQueryClient } from "@/lib/queryClient";
import { dailySpeeches } from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { renderWithProviders } from "@/test/render";
import type { DailyThemeSpeeches } from "@/types/dailyData";
import type { Speech } from "@/types/kokkai";

const EMPTY: DailyThemeSpeeches = { total: 0, items: [] };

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

it("[11709][11902] 今日のテーマの毎日のデータから、新しい発言を4件表示する", async () => {
  const [speech] = dailySpeeches.items;
  const files: unknown[] = [];
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, ({ params }) => {
      files.push(params.file);
      return HttpResponse.json({
        ...dailySpeeches,
        items: Array.from({ length: 20 }, (_, index) => ({
          ...speech,
          id: `speech-${String(index)}`,
          speaker: `発言者${String(index)}`,
        })),
      });
    }),
  );
  renderWithProviders(<LatestSpeeches />);

  expect(await screen.findAllByRole("article")).toHaveLength(4);
  expect(screen.getByText("発言者3")).toBeInTheDocument();
  expect(files).toEqual([`${themeOfDay(new Date()).id}.json`]);
});

it("[1101] 取得に失敗すると、読み込めなかったことを表示する", async () => {
  server.use(http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error()));

  renderWithProviders(<LatestSpeeches />);

  expect(
    await screen.findByText(/新しい発言を読み込めませんでした/),
  ).toBeInTheDocument();
});

it("[1802] 取得に失敗すると、新しい発言の場所に取得失敗の表示を出す", async () => {
  server.use(http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error()));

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
    http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error(), {
      once: true,
    }),
    http.get(DAILY_ENDPOINTS.speeches, async () => {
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
  expect(requests.every((url) => url.includes("/data/speeches/"))).toBe(true);
  server.events.removeAllListeners();
});

it("[1101] 発言がないと、ないことを表示する", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.json(EMPTY)),
  );

  renderWithProviders(<LatestSpeeches />);

  expect(await screen.findByText("新しい発言はありません")).toBeInTheDocument();
});

it("[5602] 前に読んだ結果の取り直しに失敗すると、保存した発言と取得失敗の表示を両方出す", async () => {
  server.use(http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error()));
  const queryClient = createQueryClient();
  // 1日を過ぎた、前に読んだ結果
  queryClient.setQueryData(
    ["themeSpeeches", themeOfDay(new Date()).id],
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
    http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error(), {
      once: true,
    }),
    http.get(DAILY_ENDPOINTS.speeches, async () => {
      await delay(RETRY_DELAY_MS);
      return HttpResponse.json(EMPTY);
    }),
  );
  const queryClient = createQueryClient();
  queryClient.setQueryData(
    ["themeSpeeches", themeOfDay(new Date()).id],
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
