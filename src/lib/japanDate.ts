// 会議録の日付は日本の日付のため、期間も日本の日付で数える。
// 端末やビルド環境（UTC）の時刻帯で変わらないよう、9時間進めた時刻を UTC として読む
const JAPAN_OFFSET_MS = 9 * 60 * 60 * 1000;

const toJapanDate = (
  today: Date,
): { year: number; month: number; day: number } => {
  const shifted = new Date(today.getTime() + JAPAN_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
};

const toDateText = (utcMs: number): string =>
  new Date(utcMs).toISOString().slice(0, "YYYY-MM-DD".length);

// 日本の日付で days 日前を、YYYY-MM-DD で返す
export const daysBefore = (today: Date, days: number): string => {
  const { year, month, day } = toJapanDate(today);
  return toDateText(Date.UTC(year, month, day - days));
};

// 日本の日付で months か月前を、YYYY-MM-DD で返す。
// 月の日数が足りないときは、その月の末日にする（5月31日の3か月前は2月28日）
export const monthsBefore = (today: Date, months: number): string => {
  const { year, month, day } = toJapanDate(today);
  const lastDay = new Date(Date.UTC(year, month - months + 1, 0)).getUTCDate();
  return toDateText(Date.UTC(year, month - months, Math.min(day, lastDay)));
};
