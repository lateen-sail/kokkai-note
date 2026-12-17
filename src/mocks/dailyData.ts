// 毎日のデータの見本。pnpm data が fixtures から作るファイルと同じ中身を、単体テストと開発のモックで使う。
// vitest.setup.ts から読むため、相対パスで import する
import meetingListSuccess from "../../fixtures/kokkai/meeting-list/success.json";
import speechSuccess from "../../fixtures/kokkai/speech/success.json";
import { THEME_IDS, type ThemeId } from "../lib/themes";
import type {
  DailyMeetings,
  DailyThemeCounts,
  DailyThemeSpeeches,
} from "../types/dailyData";
import type { House } from "../types/kokkai";

type SpeechResponse = Pick<
  typeof speechSuccess,
  "numberOfRecords" | "speechRecord"
> & { nextRecordPosition: number | null };

export const toDailySpeeches = ({
  numberOfRecords,
  nextRecordPosition,
  speechRecord,
}: SpeechResponse): DailyThemeSpeeches => ({
  total: numberOfRecords,
  items: speechRecord.map((record) => ({
    id: record.speechID,
    meetingId: record.issueID,
    house: record.nameOfHouse as House,
    meetingName: record.nameOfMeeting,
    date: record.date,
    order: record.speechOrder,
    speaker: record.speaker,
    faction: record.speakerGroup,
    position: record.speakerPosition,
    text: record.speech,
    url: record.speechURL,
  })),
  ...(nextRecordPosition === null ? {} : { nextPosition: nextRecordPosition }),
});

export const dailySpeeches: DailyThemeSpeeches = toDailySpeeches(speechSuccess);

export const dailyThemeCounts: DailyThemeCounts = {
  counts: Object.fromEntries(
    THEME_IDS.map((id) => [id, speechSuccess.numberOfRecords]),
  ) as Record<ThemeId, number>,
};

export const dailyMeetings: DailyMeetings = {
  meetings: meetingListSuccess.meetingRecord
    .map((record) => ({
      id: record.issueID,
      house: record.nameOfHouse as House,
      name: record.nameOfMeeting,
      issue: record.issue,
      date: record.date,
      url: record.meetingURL,
      speechCount: record.speechRecord.filter(
        ({ speechOrder }) => speechOrder !== 0,
      ).length,
    }))
    .toSorted((a, b) => b.date.localeCompare(a.date)),
  themesByMeeting: Object.fromEntries(
    meetingListSuccess.meetingRecord.map(({ issueID }) => [
      issueID,
      [...THEME_IDS],
    ]),
  ),
};
