// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { THEME_IDS } from "@/lib/themes";
import {
  dailyMeetings,
  dailySpeeches,
  dailyThemeCounts,
} from "@/mocks/dailyData";
import {
  dailyDataSchema,
  dailyMeetingsSchema,
  dailyThemeCountsSchema,
  dailyThemeSpeechesSchema,
} from "@/types/dailyData";

import meetingListSuccess from "../fixtures/kokkai/meeting-list/success.json";
import speechEmpty from "../fixtures/kokkai/speech/empty.json";
import speechSuccess from "../fixtures/kokkai/speech/success.json";
import { buildDailyData } from "./fetchData";

// 共通の設定は順番待ちを素通りさせるため、本物に戻す
vi.unmock("@/lib/requestQueue");

const API_BASE = "https://kokkai.example.test/api";
const PRODUCTION = { VERCEL_ENV: "production", VITE_KOKKAI_API_BASE: API_BASE };
// 日本では12月17日の5時、UTC では12月16日の20時
const TODAY = new Date("2026-12-16T20:00:00Z");
const INTERVAL_MS = 3000;
const RESPONSE_MS = 200;

type Respond = (url: URL) => Response;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

// 続きのない会議一覧にして、リクエストの数を決める
const respondSuccess: Respond = (url) =>
  url.pathname.endsWith("/speech")
    ? json(speechSuccess)
    : json({ ...meetingListSuccess, nextRecordPosition: null });

// 応答に時間のかかる API の代わり。送った時刻と応答した時刻を残す
const createApi = (respond: Respond = respondSuccess) => {
  const requests: { url: URL; sentAt: number; settledAt: number }[] = [];
  const fetch = async (input: string | URL | Request): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : input);
    const sentAt = performance.now();
    await new Promise((resolve) => {
      setTimeout(resolve, RESPONSE_MS);
    });
    requests.push({ url, sentAt, settledAt: performance.now() });
    return respond(url);
  };
  return { fetch, requests };
};

const readJson = async (path: string): Promise<unknown> =>
  JSON.parse(await readFile(join(outDir, path), "utf8"));

const listFiles = async (): Promise<string[]> =>
  (await readdir(outDir, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .toSorted();

let outDir: string;

beforeEach(async () => {
  outDir = await mkdtemp(join(tmpdir(), "daily-data-"));
  vi.useFakeTimers({ toFake: ["setTimeout", "performance", "Date"] });
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  await rm(outDir, { recursive: true, force: true });
});

// 順番待ちの時間を進めながら、終わるまで待つ
const run = async (
  options: Omit<Parameters<typeof buildDailyData>[0], "outDir" | "today">,
) => {
  const result = buildDailyData({ ...options, outDir, today: TODAY });
  const progress = { isSettled: false };
  const finish = () => {
    progress.isSettled = true;
  };
  result.then(finish, finish);
  while (!progress.isSettled) await vi.advanceTimersByTimeAsync(100);
  return result;
};

it("[11801] 発言数、テーマごとの発言、会議のファイルを作り、スキーマを通る", async () => {
  await run({ env: {} });

  expect(await listFiles()).toEqual(
    [
      "meetings.json",
      "theme-counts.json",
      ...THEME_IDS.map((id) => `${id}.json`),
    ].toSorted(),
  );
  const { counts } = dailyThemeCountsSchema.parse(
    await readJson("theme-counts.json"),
  );
  expect(counts.prices).toBe(144750);
  for (const id of THEME_IDS) {
    const page = dailyThemeSpeechesSchema.parse(
      await readJson(`speeches/${id}.json`),
    );
    expect(page).toMatchObject({ total: 144750, nextPosition: 4 });
    expect(page.items).toHaveLength(3);
  }
  const { meetings } = dailyMeetingsSchema.parse(
    await readJson("meetings.json"),
  );
  // 開催日の新しい順
  expect(meetings.map(({ date }) => date)).toEqual([
    "2026-11-06",
    "2026-10-30",
    "2026-10-28",
  ]);
});

it("[11902] 単体テストと開発のモックで使う見本が、作ったファイルと同じ", async () => {
  await run({ env: {} });

  expect(await readJson("theme-counts.json")).toEqual(dailyThemeCounts);
  expect(await readJson("speeches/prices.json")).toEqual(dailySpeeches);
  expect(await readJson("meetings.json")).toEqual(dailyMeetings);
});

it("[11801][13107] 画面と同じ条件で取得し、テーマの発言数は直近3か月で数え、語の当たった会議にテーマを付ける", async () => {
  const { fetch, requests } = createApi((url) => {
    const isOtherWord =
      url.searchParams.has("any") && url.searchParams.get("any") !== "賃金";
    return url.pathname.endsWith("/meeting_list") && isOtherWord
      ? json({ numberOfRecords: 0, nextRecordPosition: null })
      : respondSuccess(url);
  });

  await run({ env: PRODUCTION, fetch });

  const queries = requests.map(({ url }) => ({
    endpoint: url.pathname.split("/").at(-1),
    ...Object.fromEntries(url.searchParams),
  }));
  expect(queries).toHaveLength(35);
  expect(queries).toEqual(
    expect.arrayContaining([
      // 直近3か月の発言数
      {
        endpoint: "speech",
        any: "物価",
        from: "2026-09-17",
        maximumRecords: "1",
        recordPacking: "json",
      },
      // 新しい発言
      {
        endpoint: "speech",
        any: "物価",
        maximumRecords: "20",
        recordPacking: "json",
      },
      // 直近60日の会議
      {
        endpoint: "meeting_list",
        from: "2026-10-18",
        maximumRecords: "100",
        recordPacking: "json",
      },
      // 語ごとの、直近60日の会議
      {
        endpoint: "meeting_list",
        any: "賃金",
        from: "2026-10-18",
        maximumRecords: "100",
        recordPacking: "json",
      },
    ]),
  );
  expect(await readJson("meetings.json")).toMatchObject({
    themesByMeeting: {
      "122215382X00220261028": ["prices"],
      "122204024X00720261106": ["prices"],
      "122204024X00620261030": ["prices"],
    },
  });
});

it("[11802] 本番では API から1件ずつ、前の応答から3秒以上空けて取得する", async () => {
  const { fetch, requests } = createApi();

  await run({ env: PRODUCTION, fetch });

  expect(requests[0]?.url.href.startsWith(`${API_BASE}/`)).toBe(true);
  const gaps = requests
    .slice(1)
    .map(({ sentAt }, index) => sentAt - (requests[index]?.settledAt ?? 0));
  expect(gaps).toHaveLength(34);
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(INTERVAL_MS);
});

it("[11802] 本番でベースURLがなければ、失敗する", async () => {
  await expect(run({ env: { VERCEL_ENV: "production" } })).rejects.toThrow(
    "VITE_KOKKAI_API_BASE",
  );
});

it.each([undefined, "preview", "development"])(
  "[11803] VERCEL_ENV が %s のとき、API に送らない",
  async (vercelEnv) => {
    const { fetch, requests } = createApi();
    vi.stubGlobal("fetch", fetch);

    await run({ env: { ...PRODUCTION, VERCEL_ENV: vercelEnv }, fetch });

    expect(requests).toEqual([]);
    expect(await listFiles()).toHaveLength(12);
  },
);

it("[11804] 1件でも取得に失敗したら、何も書かずに失敗する", async () => {
  const { fetch } = createApi((url) =>
    url.searchParams.get("any") === "安全保障"
      ? json({ message: "混雑しています" }, 503)
      : respondSuccess(url),
  );

  await expect(run({ env: PRODUCTION, fetch })).rejects.toThrow(
    "混雑しています",
  );
  expect(await listFiles()).toEqual([]);
});

it("[11804] 発言が0件のテーマがあれば、何も書かずに失敗する", async () => {
  const { fetch } = createApi((url) =>
    url.searchParams.get("any") === "防災"
      ? json(speechEmpty)
      : respondSuccess(url),
  );

  await expect(run({ env: PRODUCTION, fetch })).rejects.toThrow("防災");
  expect(await listFiles()).toEqual([]);
});

it("[11804] テーマが欠けたデータは、スキーマを通らない", () => {
  const result = dailyDataSchema.safeParse({
    themeCounts: { counts: { prices: 1 } },
    speechesByTheme: {},
    meetings: { meetings: [], themesByMeeting: {} },
  });

  expect(result.success).toBe(false);
});
