import { z } from "zod/mini";

import { THEME_IDS, type ThemeId } from "@/lib/themes";
import {
  HOUSES,
  type MeetingSummary,
  type Page,
  type Speech,
} from "@/types/kokkai";

// 1日1回、ビルドのときに作って静的ファイルで配るデータ（NFR-022）

// テーマごとの直近3か月の発言数
export type DailyThemeCounts = {
  counts: Record<ThemeId, number>;
};

// テーマの代表の語で検索した、新しい順の発言。nextPosition は続きの取得に使う
export type DailyThemeSpeeches = Page<Speech>;

export type DailyMeetings = {
  // 開催日の新しい順
  meetings: MeetingSummary[];
  // 会議の ID ごとのテーマ
  themesByMeeting: Partial<Record<string, ThemeId[]>>;
};

export type DailyData = {
  themeCounts: DailyThemeCounts;
  speechesByTheme: Record<ThemeId, DailyThemeSpeeches>;
  meetings: DailyMeetings;
};

const themeIdSchema = z.enum(THEME_IDS);
const houseSchema = z.enum(HOUSES);

const speechSchema: z.ZodMiniType<Speech> = z.object({
  id: z.string(),
  meetingId: z.string(),
  house: houseSchema,
  meetingName: z.string(),
  date: z.string(),
  order: z.number(),
  speaker: z.string(),
  faction: z.optional(z.string()),
  position: z.optional(z.string()),
  text: z.string(),
  url: z.string(),
});

const meetingSummarySchema: z.ZodMiniType<MeetingSummary> = z.object({
  id: z.string(),
  house: houseSchema,
  name: z.string(),
  issue: z.string(),
  date: z.string(),
  url: z.string(),
  speechCount: z.number(),
});

export const dailyThemeCountsSchema: z.ZodMiniType<DailyThemeCounts> = z.object(
  {
    counts: z.record(themeIdSchema, z.number()),
  },
);

export const dailyThemeSpeechesSchema: z.ZodMiniType<DailyThemeSpeeches> =
  z.object({
    total: z.number(),
    items: z.array(speechSchema),
    nextPosition: z.optional(z.number()),
  });

export const dailyMeetingsSchema: z.ZodMiniType<DailyMeetings> = z.object({
  meetings: z.array(meetingSummarySchema),
  themesByMeeting: z.record(z.string(), z.array(themeIdSchema)),
});

export const dailyDataSchema: z.ZodMiniType<DailyData> = z.object({
  themeCounts: dailyThemeCountsSchema,
  speechesByTheme: z.record(themeIdSchema, dailyThemeSpeechesSchema),
  meetings: dailyMeetingsSchema,
});
