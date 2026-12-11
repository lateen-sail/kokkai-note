import type { Theme, ThemeId } from "@/lib/themes";
import type { Speech } from "@/types/kokkai";

type DetectThemes = (speeches: Speech[], themes: Theme[]) => ThemeId[];

// 発言がテーマに関係するかは、テーマ名の語が本文にあるかだけで決める
export const hasThemeWord = (speech: Speech, theme: Theme): boolean =>
  theme.words.some((word) => speech.text.includes(word));

// 関係する発言が1つでもあるテーマを、テーマの並び順で返す
export const detectThemes: DetectThemes = (speeches, themes) =>
  themes
    .filter((theme) => speeches.some((speech) => hasThemeWord(speech, theme)))
    .map(({ id }) => id);
