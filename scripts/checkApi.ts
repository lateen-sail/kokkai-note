import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

import { prettifyError, type ZodMiniType } from "zod/mini";

import {
  errorResponseSchema,
  meetingListResponseSchema,
  meetingResponseSchema,
  speechResponseSchema,
} from "../src/types/kokkaiApi.ts";

export type ApiCheck = {
  name: string;
  endpoint: "speech" | "meeting_list" | "meeting";
  params: Record<string, string>;
  status: number;
  // 同じリクエストで取った見本のデータ（fixtures/README.md）
  fixture: string;
  schema: ZodMiniType;
};

type RunApiChecksOptions = {
  base: string;
  checks?: ApiCheck[];
  fetch?: (url: string) => Promise<Response>;
  wait?: (ms: number) => Promise<unknown>;
};

// アプリと同じく、前の応答から3秒空けて呼ぶ（NFR-019）
const INTERVAL_MS = 3000;

// 見本のデータと同じリクエストで、アプリが使う3つのエンドポイントと、400 のエラーを確かめる
export const API_CHECKS: ApiCheck[] = [
  {
    name: "speech",
    endpoint: "speech",
    params: { any: "物価", maximumRecords: "3" },
    status: 200,
    fixture: "kokkai/speech/success.json",
    schema: speechResponseSchema,
  },
  {
    name: "speech（0件）",
    endpoint: "speech",
    params: { any: "存在しない語句zzqx" },
    status: 200,
    fixture: "kokkai/speech/empty.json",
    schema: speechResponseSchema,
  },
  {
    name: "speech（400）",
    endpoint: "speech",
    params: { any: "物価", maximumRecords: "0" },
    status: 400,
    fixture: "kokkai/speech/error.json",
    schema: errorResponseSchema,
  },
  {
    name: "meeting_list",
    endpoint: "meeting_list",
    params: { from: "2026-10-28", maximumRecords: "3" },
    status: 200,
    fixture: "kokkai/meeting-list/success.json",
    schema: meetingListResponseSchema,
  },
  {
    name: "meeting",
    endpoint: "meeting",
    params: { issueID: "122204024X00720261106" },
    status: 200,
    fixture: "kokkai/meeting/success.json",
    schema: meetingResponseSchema,
  },
];

const checkOne = async (
  { name, endpoint, params, status, schema }: ApiCheck,
  base: string,
  fetchUrl: (url: string) => Promise<Response>,
): Promise<string | undefined> => {
  const query = new URLSearchParams({ ...params, recordPacking: "json" });
  let response: Response;
  try {
    response = await fetchUrl(`${base}/${endpoint}?${query.toString()}`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return `${name}: 通信に失敗しました（${reason}）`;
  }
  if (response.status !== status) {
    return `${name}: 状態コードが ${status} ではなく ${response.status} でした`;
  }
  const result = schema.safeParse(await response.json().catch(() => null));
  return result.success ? undefined : `${name}: ${prettifyError(result.error)}`;
};

// 本物の応答がスキーマを通るかを順に確かめ、通らなかった確かめの理由を返す
export const runApiChecks = async ({
  base,
  checks = API_CHECKS,
  fetch: fetchUrl = fetch,
  wait = sleep,
}: RunApiChecksOptions): Promise<string[]> => {
  const failures: string[] = [];
  for (const [index, check] of checks.entries()) {
    if (index > 0) await wait(INTERVAL_MS);
    const failure = await checkOne(check, base, fetchUrl);
    if (failure !== undefined) failures.push(failure);
  }
  return failures;
};

// テストから読み込んだときは動かさず、pnpm check:api で動かしたときだけ確かめる
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const base = process.env.VITE_KOKKAI_API_BASE;
  if (base === undefined) {
    console.error("VITE_KOKKAI_API_BASE を指定してください");
    process.exit(1);
  }
  const failures = await runApiChecks({ base });
  for (const failure of failures) console.error(failure);
  if (failures.length > 0) process.exit(1);
  console.log(`${API_CHECKS.length} 件の確かめがすべて通りました`);
}
