import type { z } from "zod/mini";

import type { ThemeId } from "@/lib/themes";
import {
  type DailyMeetings,
  dailyMeetingsSchema,
  type DailyThemeCounts,
  dailyThemeCountsSchema,
  type DailyThemeSpeeches,
  dailyThemeSpeechesSchema,
} from "@/types/dailyData";

export type DailyDataErrorKind = "network" | "response";

export class DailyDataError extends Error {
  readonly kind: DailyDataErrorKind;

  constructor(kind: DailyDataErrorKind, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = "DailyDataError";
    this.kind = kind;
  }
}

// ビルドのときに作った静的ファイルを読む。国会会議録APIには送らないため、順番待ちに入れない
const fetchDailyFile = async <T>(
  path: string,
  schema: z.ZodMiniType<T>,
): Promise<T> => {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${path}`).catch(
    (cause: unknown) => {
      throw new DailyDataError("network", `${path} を読めませんでした`, cause);
    },
  );
  if (!response.ok) {
    throw new DailyDataError(
      "response",
      `${path} の応答が ${response.status} でした`,
    );
  }
  // ファイルがないと、配信の設定で画面の HTML が 200 で返る
  const body: unknown = await response.json().catch((cause: unknown) => {
    throw new DailyDataError(
      "response",
      `${path} が JSON ではありません`,
      cause,
    );
  });
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new DailyDataError(
      "response",
      `${path} の形が想定と違います`,
      result.error,
    );
  }
  return result.data;
};

export const fetchThemeCounts = (): Promise<DailyThemeCounts> =>
  fetchDailyFile("theme-counts.json", dailyThemeCountsSchema);

export const fetchThemeSpeeches = (
  themeId: ThemeId,
): Promise<DailyThemeSpeeches> =>
  fetchDailyFile(`speeches/${themeId}.json`, dailyThemeSpeechesSchema);

export const fetchDailyMeetings = (): Promise<DailyMeetings> =>
  fetchDailyFile("meetings.json", dailyMeetingsSchema);
