// @vitest-environment node
import { expect, it, vi } from "vitest";

import errorFixture from "../fixtures/kokkai/speech/error.json";
import { API_CHECKS, type ApiCheck, runApiChecks } from "./checkApi";

const BASE = "https://kokkai.example.test/api";

const CHECK: ApiCheck = {
  name: "speech",
  endpoint: "speech",
  params: { any: "物価" },
  status: 200,
  fixture: "kokkai/speech/success.json",
  schema: API_CHECKS[0]?.schema ?? expect.unreachable(),
};

const ERROR_CHECK = API_CHECKS.find(({ status }) => status === 400);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

it("[3502] 見本のデータが、同じリクエストの確かめのスキーマを通る", async () => {
  for (const { fixture, schema } of API_CHECKS) {
    const { default: body } = (await import(`../fixtures/${fixture}`)) as {
      default: unknown;
    };
    expect(schema.safeParse(body).success, fixture).toBe(true);
  }
  expect(API_CHECKS.map(({ endpoint }) => endpoint)).toEqual(
    expect.arrayContaining(["speech", "meeting_list", "meeting"]),
  );
});

it("[3506] エンドポイントを1件ずつ、前の応答から3秒空けて呼び、すべて通れば失敗を返さない", async () => {
  const fetch = vi.fn((url: string) =>
    Promise.resolve(
      new URL(url).searchParams.get("maximumRecords") === "0"
        ? json(errorFixture, 400)
        : json({
            numberOfRecords: 0,
            numberOfReturn: 0,
            startRecord: 0,
            nextRecordPosition: null,
          }),
    ),
  );
  const wait = vi.fn(() => Promise.resolve());

  const failures = await runApiChecks({ base: BASE, fetch, wait });

  expect(failures).toEqual([]);
  expect(fetch).toHaveBeenCalledTimes(API_CHECKS.length);
  expect(wait).toHaveBeenCalledTimes(API_CHECKS.length - 1);
  expect(wait).toHaveBeenCalledWith(3000);
  const [firstUrl] = fetch.mock.calls[0] ?? [];
  expect(firstUrl).toBe(
    `${BASE}/speech?any=%E7%89%A9%E4%BE%A1&maximumRecords=3&recordPacking=json`,
  );
});

it("[3506] スキーマを通らない応答は、確かめの名前と理由を失敗で返す", async () => {
  const failures = await runApiChecks({
    base: BASE,
    checks: [CHECK],
    fetch: () => Promise.resolve(json({ numberOfRecords: "多い" })),
    wait: () => Promise.resolve(),
  });

  expect(failures).toHaveLength(1);
  expect(failures[0]).toMatch(/^speech: .*numberOfRecords/s);
});

it("[3506] 状態コードが違う応答と、通信の失敗を失敗で返し、残りの確かめを続ける", async () => {
  if (ERROR_CHECK === undefined) throw new Error("400 の確かめがない");
  const fetch = vi
    .fn<(url: string) => Promise<Response>>()
    .mockRejectedValueOnce(new TypeError("fetch failed"))
    .mockResolvedValueOnce(json(errorFixture, 200));

  const failures = await runApiChecks({
    base: BASE,
    checks: [CHECK, ERROR_CHECK],
    fetch,
    wait: () => Promise.resolve(),
  });

  expect(failures).toEqual([
    "speech: 通信に失敗しました（fetch failed）",
    `${ERROR_CHECK.name}: 状態コードが 400 ではなく 200 でした`,
  ]);
});
