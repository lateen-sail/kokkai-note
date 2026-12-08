import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { useSpeechSearch } from "@/features/search/hooks/useSpeechSearch";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

import speechSuccess from "../../../../fixtures/kokkai/speech/success.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";

it("[2101] テーマの代表の語で、新しい順の発言を20件取得する", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "theme", theme: "prices" }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(result.current.error).toBeNull();
  expect(result.current.data?.total).toBe(speechSuccess.numberOfRecords);
  expect(result.current.data?.items).toHaveLength(
    speechSuccess.speechRecord.length,
  );
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: "物価",
    maximumRecords: "20",
    recordPacking: "json",
  });
});

it("[2101] 取得に失敗すると error を返し、取り直すと読み込み中に戻る", async () => {
  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.error()));

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "theme", theme: "prices" }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.error).not.toBeNull();
  });

  server.use(http.get(SPEECH_ENDPOINT, () => HttpResponse.json(speechSuccess)));
  result.current.refetch();

  await waitFor(() => {
    expect(result.current.data?.items).toHaveLength(
      speechSuccess.speechRecord.length,
    );
  });
  expect(result.current.error).toBeNull();
});

it("[2201] 検索語で、本文と発言者名を含む発言を20件取得する", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
    }),
  );

  const { result } = renderHook(
    () => useSpeechSearch({ kind: "keyword", q: "徳永エリ" }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  // 本文の冒頭に「○徳永エリ君」と発言者名が入るため、any だけで発言者名も探せる
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    any: "徳永エリ",
    maximumRecords: "20",
    recordPacking: "json",
  });
});
