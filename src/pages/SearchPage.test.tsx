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
import { expect, it, vi } from "vitest";

import { createQueryClient } from "@/lib/queryClient";
import { server } from "@/mocks/server";
import { createAppRouter } from "@/router";
import type { Speech } from "@/types/kokkai";

import speechEmpty from "../../fixtures/kokkai/speech/empty.json";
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

it("[2101] テーマの検索結果は、発言を API の順（新しい順）に20件表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(twentyRecords)));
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

it("[2102] 画面の上部に、テーマ名の見出し、件数、テーマのタグを表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(twentyRecords)));
  renderAt("/search?theme=prices");

  expect(
    await screen.findByRole("heading", { level: 1, name: "物価・賃金" }),
  ).toBeInTheDocument();
  expect(await screen.findByText("3,645 件の発言")).toBeInTheDocument();
  expect(
    within(screen.getByRole("main")).getByRole("link", { name: "物価・賃金" }),
  ).toHaveAttribute("href", "/search?theme=prices");
});

it("[2101] 0件のときは、条件に合う発言がないことを表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechEmpty)));
  renderAt("/search?theme=prices");

  expect(
    await screen.findByText("条件に合う発言はありません"),
  ).toBeInTheDocument();
  expect(screen.getByText("0 件の発言")).toBeInTheDocument();
  expect(screen.queryByRole("article")).toBeNull();
});

it("[2101] 取得に失敗したときは、再読み込みのボタンを表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  renderAt("/search?theme=prices");

  expect(
    await screen.findByRole("button", { name: "再読み込みする" }),
  ).toBeInTheDocument();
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

it("[2202] 見出しに検索語を出し、件数を表示する", async () => {
  renderAt("/search?q=地方創生");

  expect(
    await screen.findByRole("heading", { level: 1, name: "地方創生" }),
  ).toBeInTheDocument();
  expect(await screen.findByText("144,750 件の発言")).toBeInTheDocument();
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

it("[2401] 発言者名の検索結果は、見出しを「発言者：<名前>」にし、その発言者の発言を新しい順に並べる", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?speaker=藤井比早之");

  expect(
    await screen.findByRole("heading", {
      level: 1,
      name: "発言者：藤井比早之",
    }),
  ).toBeInTheDocument();
  const list = await screen.findByRole("list", { name: "藤井比早之の発言" });
  const cards = await within(list).findAllByRole("article");
  expect(cards.map((card) => card.querySelector("time")?.textContent)).toEqual(
    twentyRecords.speechRecord.map((record) => record.date),
  );
  expect(requests[0]?.searchParams.get("speaker")).toBe("藤井比早之");
  expect(requests[0]?.searchParams.has("any")).toBe(false);
});

it("[2402] 発言者名の検索結果の上部には、発言者のプロフィールを出さず、名前と件数だけを出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(twentyRecords)));
  renderAt("/search?speaker=藤井比早之");

  const heading = await screen.findByRole("heading", {
    level: 1,
    name: "発言者：藤井比早之",
  });
  expect(await screen.findByText("3,645 件の発言")).toBeInTheDocument();
  const header = heading.closest("section");
  if (header === null) throw new Error("上部がない");
  // 絞り込みの操作を除いて見る。会派や役職は、各カードにだけ出す
  const content = header.cloneNode(true) as HTMLElement;
  content.querySelector("details")?.remove();
  expect(content).toHaveTextContent(/^発言者発言者：藤井比早之3,645 件の発言$/);
});

it("[2501] 絞り込みの院を選ぶと、その院の発言で取り直す。すべてのときは院を付けない", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?theme=prices");

  await screen.findByRole("list", { name: "物価・賃金の発言" });
  expect(requests[0]?.searchParams.has("nameOfHouse")).toBe(false);

  fireEvent.click(screen.getByText("絞り込み（期間、院、会議名）"));
  fireEvent.change(screen.getByRole("combobox", { name: "院" }), {
    target: { value: "衆議院" },
  });

  await waitFor(() => {
    expect(requests.at(-1)?.searchParams.get("nameOfHouse")).toBe("衆議院");
  });
  expect(requests.at(-1)?.searchParams.get("any")).toBe("物価");
});

it("[2502] URL の絞り込みの条件で取得し、絞り込みに条件と期間を表示する", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 29) });
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?q=物価&period=3months&house=参議院&meeting=予算委員会");

  expect(
    await screen.findByText("直近3か月 ・ 3,645 件の発言"),
  ).toBeInTheDocument();
  vi.useRealTimers();
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toMatchObject({
    any: "物価",
    from: "2026-07-29",
    nameOfHouse: "参議院",
    nameOfMeeting: "予算委員会",
  });
  expect(screen.getByRole("combobox", { name: "期間" })).toHaveValue("3months");
  expect(screen.getByRole("combobox", { name: "院" })).toHaveValue("参議院");
  expect(screen.getByRole("searchbox", { name: "会議名" })).toHaveValue(
    "予算委員会",
  );
});

it("[2501] 発言者名の検索結果も、会議名で絞り込める", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(twentyRecords);
    }),
  );
  renderAt("/search?speaker=藤井比早之");

  await screen.findByRole("list", { name: "藤井比早之の発言" });
  fireEvent.click(screen.getByText("絞り込み（期間、院、会議名）"));
  const meeting = screen.getByRole("searchbox", { name: "会議名" });
  fireEvent.change(meeting, { target: { value: "総務委員会" } });
  fireEvent.submit(meeting);

  await waitFor(() => {
    expect(requests.at(-1)?.searchParams.get("nameOfMeeting")).toBe(
      "総務委員会",
    );
  });
  expect(requests.at(-1)?.searchParams.get("speaker")).toBe("藤井比早之");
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
  renderAt("/search?theme=prices", createStaleQueryClient([STORED_SPEECH]));

  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("発言を読み込めませんでした");
  const list = screen.getByRole("list", { name: "物価・賃金の発言" });
  expect(within(list).getByText("保存した発言者")).toBeInTheDocument();
  expect(screen.getByText("1 件の発言")).toBeInTheDocument();
  // 長い一覧でも気づけるよう、失敗の表示を一覧の上に出す
  expect(
    alert.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("[9301] 保存した結果が0件でも、取り直しの失敗と0件の表示を両方出す", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  renderAt("/search?theme=prices", createStaleQueryClient([]));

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
  renderAt("/search?theme=prices", createStaleQueryClient([STORED_SPEECH]));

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
  renderAt("/search?theme=prices");

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "物価・賃金の発言" })).toBeNull();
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
  renderAt("/search?theme=prices", savedClient);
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
  renderAt("/search?theme=prices", queryClient);

  await waitFor(
    () => {
      expect(requests).toHaveLength(2);
    },
    { timeout: 4000 },
  );
  expect(requests[1]?.searchParams.has("startRecord")).toBe(false);
});
