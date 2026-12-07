import {
  BatteryFull,
  Bookmark,
  Calendar,
  Clock,
  CreditCard,
  Globe,
  Heart,
  House,
  type LucideIcon,
  TriangleAlert,
  Wifi,
} from "lucide-react";

export const THEME_IDS = [
  "prices",
  "parenting",
  "education",
  "work",
  "housing",
  "pension",
  "disaster",
  "climate",
  "digital",
  "diplomacy",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export type ThemeColor = {
  surface: string;
  text: string;
};

export type Theme = {
  id: ThemeId;
  name: string;
  keyword: string;
  words: string[];
  icon: LucideIcon;
  color: ThemeColor;
};

type ThemeSource = Pick<Theme, "id" | "name" | "keyword" | "icon">;

// Tailwind はソースの文字列からクラスを拾うため、クラス名を組み立てずに書く
const THEME_COLORS: Record<ThemeId, ThemeColor> = {
  prices: {
    surface: "bg-theme-prices",
    text: "text-theme-prices-foreground",
  },
  parenting: {
    surface: "bg-theme-parenting",
    text: "text-theme-parenting-foreground",
  },
  education: {
    surface: "bg-theme-education",
    text: "text-theme-education-foreground",
  },
  work: { surface: "bg-theme-work", text: "text-theme-work-foreground" },
  housing: {
    surface: "bg-theme-housing",
    text: "text-theme-housing-foreground",
  },
  pension: {
    surface: "bg-theme-pension",
    text: "text-theme-pension-foreground",
  },
  disaster: {
    surface: "bg-theme-disaster",
    text: "text-theme-disaster-foreground",
  },
  climate: {
    surface: "bg-theme-climate",
    text: "text-theme-climate-foreground",
  },
  digital: {
    surface: "bg-theme-digital",
    text: "text-theme-digital-foreground",
  },
  diplomacy: {
    surface: "bg-theme-diplomacy",
    text: "text-theme-diplomacy-foreground",
  },
};

// 代表の語は名前の最初の語を基本にし、より広い語があればそれを選ぶ（adr/20261031-search-themes-by-keyword.md）
const THEME_SOURCES: ThemeSource[] = [
  { id: "prices", name: "物価・賃金", keyword: "物価", icon: CreditCard },
  { id: "parenting", name: "子育て", keyword: "子育て", icon: Heart },
  { id: "education", name: "奨学金・教育", keyword: "教育", icon: Bookmark },
  { id: "work", name: "働き方", keyword: "働き方", icon: Clock },
  { id: "housing", name: "住まい", keyword: "住まい", icon: House },
  { id: "pension", name: "年金", keyword: "年金", icon: Calendar },
  { id: "disaster", name: "防災", keyword: "防災", icon: TriangleAlert },
  {
    id: "climate",
    name: "気候・エネルギー",
    keyword: "気候",
    icon: BatteryFull,
  },
  { id: "digital", name: "デジタル", keyword: "デジタル", icon: Wifi },
  { id: "diplomacy", name: "外交・安全保障", keyword: "外交", icon: Globe },
];

export const THEMES: Theme[] = THEME_SOURCES.map((source) => ({
  ...source,
  words: source.name.split("・"),
  color: THEME_COLORS[source.id],
}));
