import "fake-indexeddb/auto";

import { type QueryClient, useQuery } from "@tanstack/react-query";
import {
  type AsyncStorage,
  PersistQueryClientProvider,
} from "@tanstack/react-query-persist-client";
import { render, screen, waitFor } from "@testing-library/react";
import { clear, get, set } from "idb-keyval";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";

import { fetchSpeeches } from "@/lib/kokkaiClient";
import { createQueryClient } from "@/lib/queryClient";
import {
  createPersistOptions,
  PERSIST_BUSTER,
  PERSIST_KEY,
  PERSIST_MAX_AGE_MS,
} from "@/lib/queryPersister";
import { server } from "@/mocks/server";

import speechSuccess from "../../fixtures/kokkai/speech/success.json";
import packageJson from "../../package.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";
// 保存は1秒ごとにまとめて書くため、待つ時間をその分だけ延ばす
const PERSIST_WAIT_MS = 3000;

type StoredQuery = {
  queryKey: unknown[];
  state: { status: string };
};

const readStoredQueries = async (): Promise<StoredQuery[] | undefined> => {
  const stored = await get<string>(PERSIST_KEY);
  if (stored === undefined) return undefined;
  const parsed = JSON.parse(stored) as {
    clientState: { queries: StoredQuery[] };
  };
  return parsed.clientState.queries;
};

function FirstSpeaker() {
  const { data } = useQuery({
    queryKey: ["speeches", { any: "物価" }],
    queryFn: () => fetchSpeeches({ any: "物価", maximumRecords: 1 }),
  });
  return <p>{data?.items[0]?.speaker ?? "読み込み中"}</p>;
}

const renderWithPersist = (
  queryClient: QueryClient,
  persistOptions = createPersistOptions(),
) =>
  render(
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
    >
      <FirstSpeaker />
    </PersistQueryClientProvider>,
  );

beforeEach(async () => {
  await clear();
});

it("[1301] 取得した結果を IndexedDB に保存し、開き直すと保存した結果から表示する", async () => {
  let requestCount = 0;
  server.use(
    http.get(SPEECH_ENDPOINT, () => {
      requestCount++;
      return HttpResponse.json(speechSuccess);
    }),
  );

  const firstVisit = renderWithPersist(createQueryClient());
  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  await waitFor(
    async () => {
      expect(await readStoredQueries()).toHaveLength(1);
    },
    { timeout: PERSIST_WAIT_MS },
  );
  firstVisit.unmount();

  renderWithPersist(createQueryClient());
  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  expect(requestCount).toBe(1);
});

it("[1302] 失敗した取得の結果は保存せず、成功した結果だけを保存する", async () => {
  const queryClient = createQueryClient();
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  renderWithPersist(queryClient);
  await waitFor(() => {
    expect(
      queryClient.getQueryState(["speeches", { any: "物価" }])?.status,
    ).toBe("error");
  });

  queryClient.setQueryData(["succeeded"], { total: 0 });

  await waitFor(
    async () => {
      const stored = await readStoredQueries();
      expect(
        stored?.map(({ queryKey, state: { status } }) => ({
          queryKey,
          status,
        })),
      ).toEqual([{ queryKey: ["succeeded"], status: "success" }]);
    },
    { timeout: PERSIST_WAIT_MS },
  );
});

it("[1301] まとまりの保存が新しくても、30日を過ぎた結果は復元しない", async () => {
  const now = Date.now();
  const toStored = (name: string, dataUpdatedAt: number) => ({
    queryKey: [name],
    queryHash: JSON.stringify([name]),
    state: { status: "success", fetchStatus: "idle", data: 1, dataUpdatedAt },
  });
  await set(
    PERSIST_KEY,
    JSON.stringify({
      buster: PERSIST_BUSTER,
      timestamp: now,
      clientState: {
        mutations: [],
        queries: [
          toStored("expired", now - PERSIST_MAX_AGE_MS - 1000),
          toStored("kept", now - PERSIST_MAX_AGE_MS + 60_000),
        ],
      },
    }),
  );
  const queryClient = createQueryClient();

  renderWithPersist(queryClient);

  await waitFor(() => {
    expect(queryClient.getQueryData(["kept"])).toBe(1);
  });
  expect(queryClient.getQueryData(["expired"])).toBeUndefined();
});

it("[1301] 保存先がないと、復元も保存もしない", async () => {
  const { persister } = createPersistOptions({ storage: null });

  await persister.persistClient({
    buster: "",
    timestamp: Date.now(),
    clientState: { mutations: [], queries: [] },
  });

  expect(await persister.restoreClient()).toBeUndefined();
  expect(await get(PERSIST_KEY)).toBeUndefined();
});

const storeSavedClient = async (buster: string) => {
  const now = Date.now();
  await set(
    PERSIST_KEY,
    JSON.stringify({
      buster,
      timestamp: now,
      clientState: {
        mutations: [],
        queries: [
          {
            queryKey: ["saved"],
            queryHash: JSON.stringify(["saved"]),
            state: {
              status: "success",
              fetchStatus: "idle",
              data: 1,
              dataUpdatedAt: now,
            },
          },
        ],
      },
    }),
  );
};

it("[1402] 保存の版は、package.json の version にする", () => {
  expect(PERSIST_BUSTER).toBe(packageJson.version);
});

it("[1402] 前の版で保存した結果は、復元せずに破棄する", async () => {
  await storeSavedClient(`${PERSIST_BUSTER}-old`);
  const queryClient = createQueryClient();

  renderWithPersist(queryClient);

  // 破棄の後、今の版で取得した結果を保存し直すため、キーは残る
  await waitFor(
    async () => {
      const stored = await get<string>(PERSIST_KEY);
      expect(stored).toContain(`"buster":"${PERSIST_BUSTER}"`);
    },
    { timeout: PERSIST_WAIT_MS },
  );
  const storedKeys = (await readStoredQueries())?.map(
    ({ queryKey }) => queryKey,
  );
  expect(storedKeys).not.toContainEqual(["saved"]);
  expect(queryClient.getQueryData(["saved"])).toBeUndefined();
});

it("[1402] 同じ版で保存した結果は、復元する", async () => {
  await storeSavedClient(PERSIST_BUSTER);
  const queryClient = createQueryClient();

  renderWithPersist(queryClient);

  await waitFor(() => {
    expect(queryClient.getQueryData(["saved"])).toBe(1);
  });
});

const DAY_MS = 24 * 60 * 60 * 1000;

// 保存した結果の取得時刻を、期限の1日より前にずらす
const expireStoredQueries = async () => {
  const stored = await get<string>(PERSIST_KEY);
  if (stored === undefined) throw new Error("保存がない");
  const client = JSON.parse(stored) as {
    clientState: { queries: { state: { dataUpdatedAt: number } }[] };
  };
  for (const query of client.clientState.queries) {
    query.state.dataUpdatedAt = Date.now() - 2 * DAY_MS;
  }
  await set(PERSIST_KEY, JSON.stringify(client));
};

it("[5601] 1日を過ぎた結果の取り直しに失敗しても、前の成功の結果を保存に残し、開き直すと復元する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechSuccess)));
  const firstVisit = renderWithPersist(createQueryClient());
  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  await waitFor(
    async () => {
      expect(await readStoredQueries()).toHaveLength(1);
    },
    { timeout: PERSIST_WAIT_MS },
  );
  firstVisit.unmount();
  await expireStoredQueries();

  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  const queryClient = createQueryClient();
  const secondVisit = renderWithPersist(queryClient);
  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  await waitFor(() => {
    expect(
      queryClient.getQueryState(["speeches", { any: "物価" }])?.status,
    ).toBe("error");
  });
  // 失敗の後の保存でも、前の成功の結果と取得時刻が残る
  await waitFor(
    async () => {
      const stored = await readStoredQueries();
      expect(stored).toHaveLength(1);
      expect(stored?.[0]?.state.status).toBe("success");
    },
    { timeout: PERSIST_WAIT_MS },
  );
  secondVisit.unmount();

  renderWithPersist(createQueryClient());
  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
});

it("[5603] 一度も成功していない取得は、失敗の結果を保存しない", async () => {
  const queryClient = createQueryClient();
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));
  renderWithPersist(queryClient);
  await waitFor(() => {
    expect(
      queryClient.getQueryState(["speeches", { any: "物価" }])?.status,
    ).toBe("error");
  });
  // 保存の書き込みが起きるよう、別の成功の結果を足す
  queryClient.setQueryData(["succeeded"], { total: 0 });

  await waitFor(
    async () => {
      const stored = await readStoredQueries();
      expect(stored?.map(({ queryKey }) => queryKey)).toEqual([["succeeded"]]);
    },
    { timeout: PERSIST_WAIT_MS },
  );
});

// 復元を待つ上限の時間より長く待つ
const RESTORE_WAIT_MS = 4000;
const SAVED_SPEAKER = "保存した発言者";

const neverSettle = () => new Promise<never>(() => undefined);

const toSavedSpeech = (buster: string): string =>
  JSON.stringify({
    buster,
    timestamp: Date.now(),
    clientState: {
      mutations: [],
      queries: [
        {
          queryKey: ["speeches", { any: "物価" }],
          queryHash: JSON.stringify(["speeches", { any: "物価" }]),
          state: {
            status: "success",
            fetchStatus: "idle",
            data: { total: 1, items: [{ speaker: SAVED_SPEAKER }] },
            dataUpdatedAt: Date.now(),
          },
        },
      ],
    },
  });

const createStorage = (overrides: Partial<AsyncStorage>): AsyncStorage => ({
  getItem: () => Promise.resolve(undefined),
  setItem: () => Promise.resolve(),
  removeItem: () => Promise.resolve(),
  ...overrides,
});

it("[5701] 保存先が読み込みに応答しなくても、上限の時間の後に API から取得して表示し、前の保存を上書きしない", async () => {
  const setItem = vi.fn(() => Promise.resolve());
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechSuccess)));
  const queryClient = createQueryClient();
  const persistOptions = createPersistOptions({
    storage: createStorage({ getItem: neverSettle, setItem }),
  });
  renderWithPersist(queryClient, persistOptions);

  expect(screen.getByText("読み込み中")).toBeInTheDocument();
  expect(
    await screen.findByText("藤井比早之", {}, { timeout: RESTORE_WAIT_MS }),
  ).toBeInTheDocument();

  await persistOptions.persister.persistClient({
    buster: PERSIST_BUSTER,
    timestamp: Date.now(),
    clientState: { mutations: [], queries: [] },
  });
  expect(setItem).not.toHaveBeenCalled();
}, 10_000);

it("[5701] 前の版の結果の破棄に応答しなくても、上限の時間の後に API から取得して表示する", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechSuccess)));
  renderWithPersist(
    createQueryClient(),
    createPersistOptions({
      storage: createStorage({
        getItem: () => Promise.resolve(toSavedSpeech(`${PERSIST_BUSTER}-old`)),
        removeItem: neverSettle,
      }),
    }),
  );

  expect(
    await screen.findByText("藤井比早之", {}, { timeout: RESTORE_WAIT_MS }),
  ).toBeInTheDocument();
}, 10_000);

it("[5702] 上限の時間の中で遅れて応答すれば、API を呼ばずに保存した結果から表示する", async () => {
  const handleRequest = vi.fn(() => HttpResponse.json(speechSuccess));
  server.use(http.get(SPEECH_ENDPOINT, handleRequest));
  renderWithPersist(
    createQueryClient(),
    createPersistOptions({
      storage: createStorage({
        getItem: () =>
          new Promise((resolve) => {
            setTimeout(() => {
              resolve(toSavedSpeech(PERSIST_BUSTER));
            }, 500);
          }),
      }),
    }),
  );

  expect(
    await screen.findByText(SAVED_SPEAKER, {}, { timeout: RESTORE_WAIT_MS }),
  ).toBeInTheDocument();
  expect(handleRequest).not.toHaveBeenCalled();
}, 10_000);

const quotaExceeded = () =>
  new DOMException("保存の容量を超えました", "QuotaExceededError");

const toQuery = (name: string, dataUpdatedAt: number) => ({
  queryKey: [name],
  queryHash: JSON.stringify([name]),
  dehydratedAt: dataUpdatedAt,
  state: {
    data: name,
    dataUpdateCount: 1,
    dataUpdatedAt,
    error: null,
    errorUpdateCount: 0,
    errorUpdatedAt: 0,
    fetchFailureCount: 0,
    fetchFailureReason: null,
    fetchMeta: null,
    isInvalidated: false,
    status: "success" as const,
    fetchStatus: "idle" as const,
  },
});

const readSavedNames = (value: string): unknown[] =>
  (
    JSON.parse(value) as { clientState: { queries: { queryKey: unknown[] }[] } }
  ).clientState.queries.map(({ queryKey }) => queryKey[0]);

it("[5901] 保存の容量を超えると、取得の古い結果から順に外して保存し直す", async () => {
  // 結果が2件までなら保存できる保存先
  const saved: string[] = [];
  const setItem = vi.fn((_key: string, value: string) => {
    if (readSavedNames(value).length > 2)
      return Promise.reject(quotaExceeded());
    saved.push(value);
    return Promise.resolve();
  });
  const persistOptions = createPersistOptions({
    storage: createStorage({ setItem }),
  });
  const now = Date.now();

  await persistOptions.persister.persistClient({
    buster: PERSIST_BUSTER,
    timestamp: now,
    clientState: {
      mutations: [],
      queries: [
        toQuery("新しい", now),
        toQuery("最も古い", now - 2000),
        toQuery("古い", now - 1000),
        toQuery("2番目に古い", now - 1500),
      ],
    },
  });

  expect(saved).toHaveLength(1);
  expect(readSavedNames(saved[0] ?? "")).toEqual(["新しい", "古い"]);
  expect(setItem).toHaveBeenCalledTimes(3);
});

it("[5901] 容量のほかの理由で保存に失敗したときは、結果を外して保存し直さない", async () => {
  const setItem = vi.fn(() =>
    Promise.reject(new Error("保存先が壊れています")),
  );
  const persistOptions = createPersistOptions({
    storage: createStorage({ setItem }),
  });
  const now = Date.now();

  await persistOptions.persister.persistClient({
    buster: PERSIST_BUSTER,
    timestamp: now,
    clientState: {
      mutations: [],
      queries: [toQuery("新しい", now), toQuery("古い", now - 1000)],
    },
  });

  expect(setItem).toHaveBeenCalledTimes(1);
});

it("[5902] 1件も保存できなくても、取得した結果を表示する", async () => {
  const setItem = vi.fn(() => Promise.reject(quotaExceeded()));
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechSuccess)));
  renderWithPersist(
    createQueryClient(),
    createPersistOptions({ storage: createStorage({ setItem }) }),
  );

  expect(await screen.findByText("藤井比早之")).toBeInTheDocument();
  await waitFor(
    () => {
      expect(setItem).toHaveBeenCalled();
    },
    { timeout: PERSIST_WAIT_MS },
  );
  expect(screen.getByText("藤井比早之")).toBeInTheDocument();
});
