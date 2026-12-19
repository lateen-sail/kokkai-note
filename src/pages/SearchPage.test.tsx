import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { toDailySpeeches } from "@/mocks/dailyData";
import { DAILY_ENDPOINTS } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";
import type { Speech } from "@/types/kokkai";

import speechSuccess from "../../fixtures/kokkai/speech/success.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";
const PAGE_SIZE = 20;

const [firstRecord] = speechSuccess.speechRecord;
if (firstRecord === undefined) throw new Error("見本の発言がない");

// 見本は3件のため、1回で返る20件を、日付の新しい順に並べて作る
const twentyRecords = {
  ...speechSuccess,
  numberOfRecords: 3645,
  numberOfReturn: PAGE_SIZE,
  nextRecordPosition: PAGE_SIZE + 1,
  speechRecord: Array.from({ length: PAGE_SIZE }, (_, index) => ({
    ...firstRecord,
    speechID: `speech-${String(index)}`,
    speaker: `発言者${String(index)}`,
    date: `2026-10-${String(PAGE_SIZE + 1 - index).padStart(2, "0")}`,
  })),
};

const renderAt = (url: string, queryClient = createQueryClient()) => {
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider
        router={createAppRouter({
          history: createMemoryHistory({ initialEntries: [url] }),
        })}
      />
    </QueryClientProvider>,
  );
};

it("[2101] テーマの検索結果は、発言をデータの順（新しい順）に20件表示する", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () =>
      HttpResponse.json(toDailySpeeches(twentyRecords)),
    ),
  );
  renderAt("/search?theme=prices");

  const list = await screen.findByRole("list", { name: "物価・賃金の発言" });
  const cards = await within(list).findAllByRole("article");
  expect(cards).toHaveLength(PAGE_SIZE);
  expect(cards.map((card) => card.querySelector("time")?.textContent)).toEqual(
    twentyRecords.speechRecord.map((record) => record.date),
  );
});

it("[2101] 発言カードに、テーマ、質問・答弁の別、テーマの語のマーカーを付ける", async () => {
  renderAt("/search?theme=prices");

  const list = await screen.findByRole("list", { name: "物価・賃金の発言" });
  const [card] = await within(list).findAllByRole("article");
  if (card === undefined) throw new Error("カードがない");
  expect(within(card).getByText("物価・賃金")).toBeInTheDocument();
  // 見本の発言者は大臣のため答弁
  expect(within(card).getByText("答弁")).toBeInTheDocument();
  expect(
    [...card.querySelectorAll("mark")].map((mark) => mark.textContent),
  ).toContain("物価");
});

it("[2102][11706] 画面の上部に、テーマ名の見出しと件数だけを表示する", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () =>
      HttpResponse.json(toDailySpeeches(twentyRecords)),
    ),
  );
  renderAt("/search?theme=prices");

  expect(
    await screen.findByRole("heading", { level: 1, name: "物価・賃金" }),
  ).toBeInTheDocument();
  expect(await screen.findByText("3,645 件の発言")).toBeInTheDocument();
  const main = within(screen.getByRole("main"));
  expect(main.queryByRole("link", { name: "物価・賃金" })).toBeNull();
  expect(main.queryByText("テーマ")).toBeNull();
});

it("[2101] 0件のときは、条件に合う発言がないことを表示する", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () =>
      HttpResponse.json({ total: 0, items: [] }),
    ),
  );
  renderAt("/search?theme=prices");

  expect(
    await screen.findByText("条件に合う発言はありません"),
  ).toBeInTheDocument();
  expect(screen.getByText("0 件の発言")).toBeInTheDocument();
  expect(screen.queryByRole("article")).toBeNull();
});

it("[2101] 取得に失敗したときは、再読み込みのボタンを表示する", async () => {
  server.use(http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error()));
  renderAt("/search?theme=prices");

  expect(
    await screen.findByRole("button", { name: "再読み込みする" }),
  ).toBeInTheDocument();
});

it("[13105] 結果があるときは、絞り込みと「新しい順」を同じ行に並べる", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () =>
      HttpResponse.json(toDailySpeeches(twentyRecords)),
    ),
  );
  renderAt("/search?theme=prices");

  await screen.findByRole("list", { name: "物価・賃金の発言" });
  const filters = screen.getByRole("group", { name: "発言の絞り込み" });
  const sort = screen.getByText("新しい順");
  expect(filters.parentElement).toBe(sort.parentElement);
});

it("[13105] 0件と取得の失敗のときも絞り込みを出し、「新しい順」は出さない", async () => {
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () =>
      HttpResponse.json({ total: 0, items: [] }),
    ),
  );
  renderAt("/search?theme=prices");

  await screen.findByText("条件に合う発言はありません");
  expect(screen.getByRole("combobox", { name: "院" })).toBeInTheDocument();
  expect(screen.queryByText("新しい順")).toBeNull();

  cleanup();
  server.use(http.get(DAILY_ENDPOINTS.speeches, () => HttpResponse.error()));
  renderAt("/search?theme=prices");

  await screen.findByRole("button", { name: "再読み込みする" });
  expect(screen.getByRole("combobox", { name: "院" })).toBeInTheDocument();
  expect(screen.getByRole("searchbox", { name: "会議名" })).toBeInTheDocument();
  expect(screen.queryByText("新しい順")).toBeNull();
});

it("[2101] 知らないテーマは、テーマの検索結果を出さない", async () => {
  renderAt("/search?theme=unknown");

  expect(
    await screen.findByRole("heading", { level: 1, name: "検索結果" }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("article")).toBeNull();
});

it("[2201] 検索語の検索結果は、発言を新しい順に並べ、検索語にマーカーを引く", async () => {
  renderAt("/search?q=地方創生");

  const list = await screen.findByRole("list", { name: "地方創生の発言" });
  const [card] = await within(list).findAllByRole("article");
  if (card === undefined) throw new Error("カードがない");
  expect(
    [...card.querySelectorAll("mark")].map((mark) => mark.textContent),
  ).toContain("地方創生");
});

it("[2202][11706] 見出しに検索語を出し、件数を表示する", async () => {
  renderAt("/search?q=地方創生");

  expect(
    await screen.findByRole("heading", { level: 1, name: "地方創生" }),
  ).toBeInTheDocument();
  expect(await screen.findByText("144,750 件の発言")).toBeInTheDocument();
  expect(within(screen.getByRole("main")).queryByText("キーワード")).toBeNull();
});

it("[2201] 空白で区切った検索語は、語ごとにマーカーを引く", async () => {
  renderAt("/search?q=地方創生%20大臣");

  const list = await screen.findByRole("list", {
    name: "地方創生 大臣の発言",
  });
  const [card] = await within(list).findAllByRole("article");
  if (card === undefined) throw new Error("カードがない");
  const marked = [...card.querySelectorAll("mark")].map(
    (mark) => mark.textContent,
  );
  expect(marked).toContain("地方創生");
  expect(marked).toContain("大臣");
});

// startRecord から20件を返し、total を超えたら続きを返さない見本
const pagedRecords = (startRecord: number, total: number) => {
  const count = Math.min(PAGE_SIZE, total - startRecord + 1);
  const next = startRecord + count;
  return {
    ...speechSuccess,
    numberOfRecords: total,
    numberOfReturn: count,
    startRecord,
    nextRecordPosition: next > total ? null : next,
    speechRecord: Array.from({ length: count }, (_, index) => ({
      ...firstRecord,
      speechID: `speech-${String(startRecord + index)}`,
    })),
  };
};

const startRecordOf = (request: Request): number =>
  Number(new URL(request.url).searchParams.get("startRecord") ?? "1");

const skeletons = () =>
  document.querySelectorAll('[data-slot="speech-card-skeleton"]');

it("[2301] 「もっと見る」を押すと、続きの20件を一覧の末尾に足す", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) =>
      HttpResponse.json(pagedRecords(startRecordOf(request), 45)),
    ),
  );
  renderAt("/search?q=物価");

  const list = await screen.findByRole("list", { name: "物価の発言" });
  expect(await within(list).findAllByRole("article")).toHaveLength(PAGE_SIZE);

  fireEvent.click(screen.getByRole("button", { name: "もっと見る" }));

  await waitFor(() => {
    expect(within(list).getAllByRole("article")).toHaveLength(PAGE_SIZE * 2);
  });
  // ボタンを押した後のフォーカスは、足した最初のカードへ移る
  expect(within(list).getAllByRole("listitem")[PAGE_SIZE]).toHaveFocus();
});

it("[2302] 続きの読み込み中は、一覧の末尾にカードの形のスケルトンを出す", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, async ({ request }) => {
      const start = startRecordOf(request);
      if (start > 1) await delay("infinite");
      return HttpResponse.json(pagedRecords(start, 45));
    }),
  );
  renderAt("/search?q=物価");

  const list = await screen.findByRole("list", { name: "物価の発言" });
  await within(list).findAllByRole("article");
  expect(skeletons()).toHaveLength(0);

  fireEvent.click(screen.getByRole("button", { name: "もっと見る" }));

  expect(await screen.findByText("発言を読み込んでいます")).toBeInTheDocument();
  expect(skeletons().length).toBeGreaterThan(0);
  for (const skeleton of skeletons())
    expect(list).toContainElement(skeleton as HTMLElement);
});

it("[2302] 最初の読み込み中も、カードの形のスケルトンを出す", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, async () => {
      await delay("infinite");
      return HttpResponse.json(speechSuccess);
    }),
  );
  renderAt("/search?q=物価");

  expect(await screen.findByText("発言を読み込んでいます")).toBeInTheDocument();
  expect(skeletons().length).toBeGreaterThan(0);
});

it("[2303] 続きがあるときだけ「もっと見る」を出す", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) =>
      HttpResponse.json(pagedRecords(startRecordOf(request), 25)),
    ),
  );
  renderAt("/search?q=物価");

  const list = await screen.findByRole("list", { name: "物価の発言" });
  await within(list).findAllByRole("article");
  fireEvent.click(screen.getByRole("button", { name: "もっと見る" }));

  await waitFor(() => {
    expect(within(list).getAllByRole("article")).toHaveLength(25);
  });
  expect(screen.queryByRole("button", { name: "もっと見る" })).toBeNull();
  // 消えたボタンのかわりに、足した最初のカードへフォーカスが移る
  expect(within(list).getAllByRole("listitem")[PAGE_SIZE]).toHaveFocus();
});

it("[2301] 続きの取得に失敗すると、一覧を残したまま、続きの場所に再読み込みのボタンを出す", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      const start = startRecordOf(request);
      return start === 1
        ? HttpResponse.json(pagedRecords(1, 45))
        : HttpResponse.error();
    }),
  );
  renderAt("/search?q=物価");

  const list = await screen.findByRole("list", { name: "物価の発言" });
  await within(list).findAllByRole("article");
  fireEvent.click(screen.getByRole("button", { name: "もっと見る" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "続きの発言を読み込めませんでした",
  );
  expect(within(list).getAllByRole("article")).toHaveLength(PAGE_SIZE);

  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) =>
      HttpResponse.json(pagedRecords(startRecordOf(request), 45)),
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "再読み込みする" }));
  await waitFor(() => {
    expect(within(list).getAllByRole("article")).toHaveLength(PAGE_SIZE * 2);
  });
});

it("[11602][11604] 廃止した speaker の URL は、条件のない検索結果の画面にし、API に送らない", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?speaker=藤井比早之");

  expect(
    await screen.findByRole("heading", { level: 1, name: "検索結果" }),
  ).toBeInTheDocument();
  expect(requests).toHaveLength(0);
});

it("[11604] 検索語と speaker が重なった URL では、検索語だけを API に送る", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?q=物価&speaker=藤井比早之");

  await screen.findByRole("list", { name: "物価の発言" });
  expect(requests[0]?.searchParams.get("any")).toBe("物価");
  expect(requests[0]?.searchParams.has("speaker")).toBe(false);
});

it("[2501][11901] 絞り込みの院を選ぶと、その院の発言を API から取得する", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?theme=prices");

  await screen.findByRole("list", { name: "物価・賃金の発言" });
  // 絞り込みのない最初の20件は、毎日のデータから読む
  expect(requests).toHaveLength(0);

  fireEvent.change(screen.getByRole("combobox", { name: "院" }), {
    target: { value: "衆議院" },
  });

  await waitFor(() => {
    expect(requests.at(-1)?.searchParams.get("nameOfHouse")).toBe("衆議院");
  });
  expect(requests.at(-1)?.searchParams.get("any")).toBe("物価");
});

it("[13102][13106] URL の period を無視し、from を付けずに取得して、件数に期間を添えない", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?q=物価&period=3months&house=参議院&meeting=予算委員会");

  expect(await screen.findByText("3,645 件の発言")).toBeInTheDocument();
  const params = Object.fromEntries(requests[0]?.searchParams ?? []);
  expect(params).toMatchObject({
    any: "物価",
    nameOfHouse: "参議院",
    nameOfMeeting: "予算委員会",
  });
  expect(params).not.toHaveProperty("from");
  expect(screen.getByRole("combobox", { name: "院" })).toHaveValue("参議院");
  expect(screen.getByRole("searchbox", { name: "会議名" })).toHaveValue(
    "予算委員会",
  );
});

it("[2501] キーワードの検索結果も、会議名で絞り込める", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?q=奨学金");

  await screen.findByRole("list", { name: "奨学金の発言" });
  const meeting = screen.getByRole("searchbox", { name: "会議名" });
  fireEvent.change(meeting, { target: { value: "総務委員会" } });
  fireEvent.submit(meeting);

  await waitFor(() => {
    expect(requests.at(-1)?.searchParams.get("nameOfMeeting")).toBe(
      "総務委員会",
    );
  });
  expect(requests.at(-1)?.searchParams.get("any")).toBe("奨学金");
});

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

// 1日を過ぎた、保存から復元した検索結果を持つ QueryClient
const createStaleQueryClient = (items: Speech[]) => {
  const queryClient = createQueryClient();
  queryClient.setQueryData(
    ["speechPages", { any: "物価", maximumRecords: PAGE_SIZE }],
    { pages: [{ total: items.length, items }], pageParams: [null] },
    { updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000 },
  );
  return queryClient;
};

it("[9301] 保存した結果の取り直しに失敗すると、取得失敗の表示と保存した発言を両方出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  renderAt("/search?q=物価", createStaleQueryClient([STORED_SPEECH]));

  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("発言を読み込めませんでした");
  const list = screen.getByRole("list", { name: "物価の発言" });
  expect(within(list).getByText("保存した発言者")).toBeInTheDocument();
  expect(screen.getByText("1 件の発言")).toBeInTheDocument();
  // 長い一覧でも気づけるよう、失敗の表示を一覧の上に出す
  expect(
    alert.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("[9301] 保存した結果が0件でも、取り直しの失敗と0件の表示を両方出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  renderAt("/search?q=物価", createStaleQueryClient([]));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "発言を読み込めませんでした",
  );
  expect(screen.getByText("条件に合う発言はありません")).toBeInTheDocument();
});

it("[9302] 失敗の後に取り直すと、発言を残したまま読み込み中を出し、成功すると新しい結果に替える", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, () => HttpResponse.error(), { once: true }),
    http.get(SPEECH_ENDPOINT, async () => {
      await delay(100);
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?q=物価", createStaleQueryClient([STORED_SPEECH]));

  fireEvent.click(
    await screen.findByRole("button", { name: "再読み込みする" }),
  );

  expect(await screen.findByText("発言を読み込んでいます")).toBeInTheDocument();
  expect(screen.getByText("保存した発言者")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).toBeNull();

  expect(await screen.findByText("発言者0")).toBeInTheDocument();
  expect(screen.queryByText("保存した発言者")).toBeNull();
  expect(screen.queryByText("発言を読み込んでいます")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("[9303] 保存した結果がなければ、取得失敗の表示だけを出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  renderAt("/search?q=物価");

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "物価の発言" })).toBeNull();
  expect(screen.queryByText("条件に合う発言はありません")).toBeNull();
});

it("[9304] 保存から復元した結果を取り直すとき、続きの位置を付けずに最初から取得する", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  const queryKey = ["speechPages", { any: "物価", maximumRecords: PAGE_SIZE }];
  const savedClient = createQueryClient();
  renderAt("/search?q=物価", savedClient);
  await screen.findByText("発言者0");
  // 保存と同じように JSON を通すと、undefined は null に変わる
  const restored: unknown = JSON.parse(
    JSON.stringify(savedClient.getQueryData(queryKey)),
  );
  cleanup();

  const queryClient = createQueryClient();
  queryClient.setQueryData(queryKey, restored, {
    updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
  });
  renderAt("/search?q=物価", queryClient);

  await waitFor(
    () => {
      expect(requests).toHaveLength(2);
    },
    { timeout: 4000 },
  );
  expect(requests[1]?.searchParams.has("startRecord")).toBe(false);
});

it("[11904] テーマの「もっと見る」を押すと、続きを API から足し、同じ発言を2回出さない", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(DAILY_ENDPOINTS.speeches, () =>
      HttpResponse.json(toDailySpeeches(pagedRecords(1, 45))),
    ),
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      // 朝のデータを作った後に新しい発言が2件増え、続きの位置が2つずれた
      return HttpResponse.json(pagedRecords(startRecordOf(request) - 2, 47));
    }),
  );
  renderAt("/search?theme=prices");

  const list = await screen.findByRole("list", { name: "物価・賃金の発言" });
  expect(await within(list).findAllByRole("article")).toHaveLength(PAGE_SIZE);
  expect(requests).toHaveLength(0);

  fireEvent.click(screen.getByRole("button", { name: "もっと見る" }));

  await waitFor(() => {
    expect(within(list).getAllByRole("article")).toHaveLength(
      PAGE_SIZE * 2 - 2,
    );
  });
  expect(requests).toHaveLength(1);
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: "物価",
    startRecord: "21",
    maximumRecords: "20",
    recordPacking: "json",
  });
});

it("[12004][12006] 混雑のときは、保存した発言を残したまま、1分ほど待つよう知らせる", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, () => new HttpResponse(null, { status: 503 })),
  );
  renderAt("/search?q=物価", createStaleQueryClient([STORED_SPEECH]));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "混み合っています。1分ほど待ってから、もう一度お試しください。",
  );
  expect(screen.getByText("保存した発言者")).toBeInTheDocument();
});

it("[12004] 続きの取得が混雑したときも、続きの場所で1分ほど待つよう知らせる", async () => {
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) =>
      startRecordOf(request) === 1
        ? HttpResponse.json(pagedRecords(1, 45))
        : new HttpResponse(null, { status: 429 }),
    ),
  );
  renderAt("/search?q=物価");

  fireEvent.click(await screen.findByRole("button", { name: "もっと見る" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "混み合っています。",
  );
  expect(screen.getAllByRole("article")).toHaveLength(PAGE_SIZE);
});
