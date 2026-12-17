import { z } from "zod/mini";

import { createBrowserGateStore } from "@/lib/requestGateStore";
import {
  BusyError,
  createRequestQueue,
  type RequestQueue,
} from "@/lib/requestQueue";
import type {
  House,
  Meeting,
  MeetingSummary,
  Page,
  Speech,
} from "@/types/kokkai";
import {
  errorResponseSchema,
  type MeetingListRecord,
  meetingListResponseSchema,
  type MeetingRecord,
  meetingResponseSchema,
  type SpeechRecord,
  speechResponseSchema,
} from "@/types/kokkaiApi";

export type KokkaiQuery = {
  any?: string;
  nameOfHouse?: House;
  nameOfMeeting?: string;
  from?: string;
  until?: string;
  startRecord?: number;
  maximumRecords?: number;
};

export type KokkaiClient = {
  fetchSpeeches: (query: KokkaiQuery) => Promise<Page<Speech>>;
  fetchMeetingList: (query: KokkaiQuery) => Promise<Page<MeetingSummary>>;
  fetchMeeting: (meetingId: string) => Promise<Meeting>;
};

type KokkaiClientOptions = {
  baseUrl: string;
  queue: RequestQueue;
  // 見本のデータを返す関数に差し替えるために使う。省くと本物の fetch
  fetch?: typeof fetch;
};

export type KokkaiApiErrorKind =
  | "network"
  | "badRequest"
  | "server"
  | "response"
  // 混雑や遮断の応答と、そのあと送信を止めている間に求められたとき
  | "busy";

export class KokkaiApiError extends Error {
  readonly kind: KokkaiApiErrorKind;

  constructor({
    kind,
    message,
    cause,
  }: {
    kind: KokkaiApiErrorKind;
    message: string;
    cause?: unknown;
  }) {
    super(message, { cause });
    this.name = "KokkaiApiError";
    this.kind = kind;
  }
}

export const isBusyError = (error: unknown): boolean =>
  error instanceof KokkaiApiError && error.kind === "busy";

// 会議録情報（出席者や議事日程）の発言の番号。発言として扱わない
const MEETING_INFO_ORDER = 0;
const SERVER_ERROR_STATUS = 500;
// 遮断（403）と混雑（429、503）
const BUSY_STATUSES = [403, 429, 503];
// 提供元の負担を小さく保つため、前の応答から空ける時間（NFR-019）
export const REQUEST_INTERVAL_MS = 3000;
// 混雑や遮断の応答のあと、送らない時間（NFR-019）
export const REQUEST_BLOCK_MS = 60_000;
// 応答がないまま順番を持ち続けて、ほかのタブの送信まで止めないための上限
const REQUEST_TIMEOUT_MS = 30_000;

type QueryParams = Record<string, string | number | undefined>;

type RequestOptions<T> = {
  endpoint: string;
  params: QueryParams;
  schema: z.ZodMiniType<T>;
};

const buildUrl = (
  baseUrl: string,
  endpoint: string,
  params: QueryParams,
): URL => {
  const url = new URL(`${baseUrl}/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  // 付けないと XML が返る
  url.searchParams.set("recordPacking", "json");
  return url;
};

const toHttpError = async (response: Response): Promise<Error> => {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = errorResponseSchema.safeParse(body);
  const message = parsed.success
    ? parsed.data.message
    : `国会会議録APIが ${response.status} を返しました`;
  if (BUSY_STATUSES.includes(response.status)) return new BusyError(message);
  return new KokkaiApiError({
    kind: response.status >= SERVER_ERROR_STATUS ? "server" : "badRequest",
    message,
  });
};

const toNetworkError = (cause: unknown): KokkaiApiError =>
  new KokkaiApiError({
    kind: "network",
    message: "国会会議録APIに接続できませんでした",
    cause,
  });

const send = async <T>(
  { endpoint, params, schema }: RequestOptions<T>,
  baseUrl: string,
  fetchUrl: typeof fetch,
): Promise<T> => {
  const url = buildUrl(baseUrl, endpoint, params);
  const response = await fetchUrl(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }).catch((cause: unknown) => {
    throw toNetworkError(cause);
  });
  if (!response.ok) throw await toHttpError(response);

  const body: unknown = await response.json().catch((cause: unknown) => {
    // 本文の途中で切れたか、時間切れのとき
    if (!(cause instanceof SyntaxError)) throw toNetworkError(cause);
    throw new KokkaiApiError({
      kind: "response",
      message: "国会会議録APIの応答が JSON ではありません",
      cause,
    });
  });
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new KokkaiApiError({
      kind: "response",
      message: "国会会議録APIの応答の形が想定と違います",
      cause: result.error,
    });
  }
  return result.data;
};

const isSpeech = ({ speechOrder }: { speechOrder: number }): boolean =>
  speechOrder !== MEETING_INFO_ORDER;

const toSpeech = (record: SpeechRecord): Speech => ({
  id: record.speechID,
  meetingId: record.issueID,
  house: record.nameOfHouse,
  meetingName: record.nameOfMeeting,
  date: record.date,
  order: record.speechOrder,
  speaker: record.speaker,
  ...(record.speakerGroup === null ? {} : { faction: record.speakerGroup }),
  ...(record.speakerPosition === null
    ? {}
    : { position: record.speakerPosition }),
  text: record.speech,
  url: record.speechURL,
});

const toMeetingFields = (
  record: MeetingListRecord | MeetingRecord,
): Omit<Meeting, "session" | "speeches"> => ({
  id: record.issueID,
  house: record.nameOfHouse,
  name: record.nameOfMeeting,
  issue: record.issue,
  date: record.date,
  url: record.meetingURL,
});

const toMeetingSummary = (record: MeetingListRecord): MeetingSummary => ({
  ...toMeetingFields(record),
  speechCount: record.speechRecord.filter(isSpeech).length,
});

// meeting の発言には会議の項目が付かないため、会議の項目から写す
const toMeeting = (record: MeetingRecord): Meeting => ({
  ...toMeetingFields(record),
  session: record.session,
  speeches: record.speechRecord
    .filter(isSpeech)
    .map((speech) =>
      toSpeech({
        ...speech,
        issueID: record.issueID,
        nameOfHouse: record.nameOfHouse,
        nameOfMeeting: record.nameOfMeeting,
        date: record.date,
      }),
    )
    .toSorted((a, b) => a.order - b.order),
});

const toPage = <T>(
  {
    numberOfRecords,
    nextRecordPosition,
  }: { numberOfRecords: number; nextRecordPosition: number | null },
  items: T[],
): Page<T> => ({
  total: numberOfRecords,
  items,
  ...(nextRecordPosition === null ? {} : { nextPosition: nextRecordPosition }),
});

// ビルドのスクリプトでも使えるよう、ベースURLと順番待ちを渡して作る
export const createKokkaiClient = ({
  baseUrl,
  queue,
  fetch: fetchUrl = fetch,
}: KokkaiClientOptions): KokkaiClient => {
  const request = <T>(options: RequestOptions<T>): Promise<T> =>
    queue
      .enqueue(() => send(options, baseUrl, fetchUrl))
      .catch((error: unknown) => {
        throw error instanceof BusyError
          ? new KokkaiApiError({
              kind: "busy",
              message: error.message,
              cause: error,
            })
          : error;
      });

  return {
    fetchSpeeches: async (query) => {
      const response = await request({
        endpoint: "speech",
        params: query,
        schema: speechResponseSchema,
      });
      const records = response.speechRecord ?? [];
      return toPage(response, records.filter(isSpeech).map(toSpeech));
    },

    fetchMeetingList: async (query) => {
      const response = await request({
        endpoint: "meeting_list",
        params: query,
        schema: meetingListResponseSchema,
      });
      const records = response.meetingRecord ?? [];
      return toPage(response, records.map(toMeetingSummary));
    },

    fetchMeeting: async (meetingId) => {
      const response = await request({
        endpoint: "meeting",
        params: { issueID: meetingId },
        schema: meetingResponseSchema,
      });
      const record = response.meetingRecord?.[0];
      if (record === undefined) {
        throw new KokkaiApiError({
          kind: "response",
          message: `会議 ${meetingId} が見つかりませんでした`,
        });
      }
      return toMeeting(record);
    },
  };
};

// 画面からの取得は、ほかのタブの分も含めて、すべて同じ順番待ちに並べる
const browserQueue = createRequestQueue({
  intervalMs: REQUEST_INTERVAL_MS,
  blockMs: REQUEST_BLOCK_MS,
  store: createBrowserGateStore(),
});

// Node には import.meta.env がないため、読み込んだときではなく、取得するときに読む
const browserClient = (): KokkaiClient =>
  createKokkaiClient({
    baseUrl: z.url().parse(import.meta.env.VITE_KOKKAI_API_BASE),
    queue: browserQueue,
  });

export const fetchSpeeches: KokkaiClient["fetchSpeeches"] = async (...args) =>
  browserClient().fetchSpeeches(...args);

export const fetchMeetingList: KokkaiClient["fetchMeetingList"] = async (
  ...args
) => browserClient().fetchMeetingList(...args);

export const fetchMeeting: KokkaiClient["fetchMeeting"] = async (...args) =>
  browserClient().fetchMeeting(...args);
