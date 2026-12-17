import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  type MeetingIdsByWord,
  THEME_WORDS,
  toThemesByMeeting,
} from "@/features/meeting/utils/meetingThemes";
import { fetchRecentMeetingPages } from "@/features/meeting/utils/recentMeetings";
import {
  createKokkaiClient,
  type KokkaiClient,
  REQUEST_BLOCK_MS,
  REQUEST_INTERVAL_MS,
} from "@/lib/kokkaiClient";
import { createMemoryGateStore } from "@/lib/requestGateStore";
import { createRequestQueue, type RequestQueue } from "@/lib/requestQueue";
import { DEFAULT_FILTER, toFilterQuery } from "@/lib/searchParams";
import { type ThemeId, THEMES } from "@/lib/themes";
import {
  type DailyData,
  dailyDataSchema,
  type DailyMeetings,
} from "@/types/dailyData";

type BuildEnv = {
  VERCEL_ENV?: string | undefined;
  VITE_KOKKAI_API_BASE?: string | undefined;
};

type BuildDailyDataOptions = {
  env: BuildEnv;
  outDir: string;
  today: Date;
  fetch?: typeof fetch;
};

const FIXTURES = new URL("../fixtures/kokkai/", import.meta.url);
const OUT_DIR = fileURLToPath(new URL("../public/data/", import.meta.url));

// 見本のデータを読むときの、届かない宛先
const FIXTURE_BASE_URL = "https://fixtures.invalid";

const FIXTURE_FILES: Partial<Record<string, string>> = {
  "/speech": "speech/success.json",
  "/meeting_list": "meeting-list/success.json",
};

// 検索結果の1回分と同じ件数（FR-002）
const THEME_SPEECH_COUNT = 20;

// どの条件でも、エンドポイントごとに同じ見本のデータを返す
const fetchFixture = async (
  input: string | URL | Request,
): Promise<Response> => {
  const { pathname } = new URL(input instanceof Request ? input.url : input);
  const file = FIXTURE_FILES[pathname];
  if (file === undefined) throw new Error(`${pathname} の見本がありません`);
  return new Response(await readFile(new URL(file, FIXTURES), "utf8"));
};

const createQueue = (intervalMs: number): RequestQueue =>
  createRequestQueue({
    intervalMs,
    blockMs: REQUEST_BLOCK_MS,
    store: createMemoryGateStore(),
  });

// 本物の API に送るのは、本番のビルドだけにする
const isProduction = ({ VERCEL_ENV }: BuildEnv): boolean =>
  VERCEL_ENV === "production";

const createClient = ({
  env,
  fetch: fetchUrl = fetch,
}: Pick<BuildDailyDataOptions, "env" | "fetch">): KokkaiClient => {
  if (!isProduction(env)) {
    return createKokkaiClient({
      baseUrl: FIXTURE_BASE_URL,
      queue: createQueue(0),
      fetch: fetchFixture,
    });
  }
  if (!env.VITE_KOKKAI_API_BASE) {
    throw new Error("VITE_KOKKAI_API_BASE を指定してください");
  }
  return createKokkaiClient({
    baseUrl: env.VITE_KOKKAI_API_BASE,
    queue: createQueue(REQUEST_INTERVAL_MS),
    fetch: fetchUrl,
  });
};

const fetchDailyMeetings = async (
  { fetchMeetingList }: KokkaiClient,
  today: Date,
): Promise<DailyMeetings> => {
  const meetings = await fetchRecentMeetingPages({ fetchMeetingList, today });
  const meetingIdsByWord: MeetingIdsByWord = {};
  for (const word of THEME_WORDS) {
    const hits = await fetchRecentMeetingPages({
      fetchMeetingList,
      today,
      condition: { any: word },
    });
    meetingIdsByWord[word] = hits.map(({ id }) => id);
  }
  return {
    // API は会議名の順に返す
    meetings: meetings.toSorted((a, b) => b.date.localeCompare(a.date)),
    themesByMeeting: toThemesByMeeting(meetingIdsByWord, THEMES),
  };
};

// 1件でも失敗したら、残りを送らずに終える
const fetchDailyData = async (
  client: KokkaiClient,
  today: Date,
): Promise<DailyData> => {
  const counts: Partial<Record<ThemeId, number>> = {};
  const speechesByTheme: Partial<DailyData["speechesByTheme"]> = {};
  const period = toFilterQuery({ ...DEFAULT_FILTER, period: "3months" }, today);
  for (const { id, name, keyword } of THEMES) {
    // 件数だけを使うため、発言は最少の1件にする
    const { total } = await client.fetchSpeeches({
      any: keyword,
      ...period,
      maximumRecords: 1,
    });
    counts[id] = total;

    const speeches = await client.fetchSpeeches({
      any: keyword,
      maximumRecords: THEME_SPEECH_COUNT,
    });
    // 全期間で1件もないことはないため、API の異常とみなす
    if (speeches.items.length === 0) {
      throw new Error(`テーマ「${name}」の発言が0件でした`);
    }
    speechesByTheme[id] = speeches;
  }
  // 全部のテーマがそろったかも、ここで確かめる
  return dailyDataSchema.parse({
    themeCounts: { counts },
    speechesByTheme,
    meetings: await fetchDailyMeetings(client, today),
  });
};

const writeDailyData = async (
  { themeCounts, speechesByTheme, meetings }: DailyData,
  outDir: string,
): Promise<void> => {
  // なくなったテーマのファイルを残さない
  await rm(outDir, { recursive: true, force: true });
  await mkdir(join(outDir, "speeches"), { recursive: true });
  const files = {
    "theme-counts.json": themeCounts,
    "meetings.json": meetings,
    ...Object.fromEntries(
      Object.entries(speechesByTheme).map(([id, speeches]) => [
        `speeches/${id}.json`,
        speeches,
      ]),
    ),
  };
  for (const [path, content] of Object.entries(files)) {
    await writeFile(join(outDir, path), JSON.stringify(content));
  }
};

// すべて取得でき、スキーマを通ったときだけ書き出す。失敗したらビルドを止め、前の日のデータを残す（NFR-005）
export const buildDailyData = async ({
  env,
  outDir,
  today,
  fetch: fetchUrl,
}: BuildDailyDataOptions): Promise<DailyData> => {
  const client = createClient({
    env,
    ...(fetchUrl === undefined ? {} : { fetch: fetchUrl }),
  });
  const data = await fetchDailyData(client, today);
  await writeDailyData(data, outDir);
  return data;
};

// テストから読み込んだときは動かさず、pnpm data で動かしたときだけ作る
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { meetings } = await buildDailyData({
    env: process.env,
    outDir: OUT_DIR,
    today: new Date(),
  });
  // 本番で見本のデータを配っていないか、ビルドのログで見分ける
  const source = isProduction(process.env) ? "国会会議録API" : "見本のデータ";
  console.log(
    `${source}から毎日のデータを作りました（テーマ ${THEMES.length} 件、会議 ${meetings.meetings.length} 件）`,
  );
}
