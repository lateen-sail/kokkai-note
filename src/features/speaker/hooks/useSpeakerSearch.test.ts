import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { useSpeakerSearch } from "@/features/speaker/hooks/useSpeakerSearch";
import { server } from "@/mocks/server";
import { createWrapper } from "@/test/render";

import speechSuccess from "../../../../fixtures/kokkai/speech/success.json";

const SPEECH_ENDPOINT = "https://kokkai.example.test/api/speech";

it("[2401] 発言者名を発言者の条件にして、新しい順の発言を20件取得する", async () => {
  const requests: URL[] = [];
  server.use(
    http.get(SPEECH_ENDPOINT, ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json(speechSuccess);
    }),
  );

  const { result } = renderHook(() => useSpeakerSearch("藤井比早之"), {
    wrapper: createWrapper(),
  });

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(result.current.error).toBeNull();
  expect(result.current.data?.items).toHaveLength(
    speechSuccess.speechRecord.length,
  );
  // 本文の語では探さず、発言者の項目だけで探す
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
    speaker: "藤井比早之",
    maximumRecords: "20",
    recordPacking: "json",
  });
});
