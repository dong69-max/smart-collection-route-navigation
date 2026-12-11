import type { Lang } from "./i18n";

// 区名存在数据库里是用户自己录的中文，展示时按语言翻译；没匹配上的原样显示。
const ZONE_MS: Record<string, string> = {
  "北区": "Zon Utara",
  "西区": "Zon Barat",
  "西南区": "Zon Barat Daya",
  "中区": "Zon Tengah",
  "东北区": "Zon Timur Laut",
  "东区": "Zon Timur",
  "东南区": "Zon Tenggara",
  "南区": "Zon Selatan",
};

export function zoneDisplayName(name: string | null | undefined, lang: Lang): string {
  if (!name) return "";
  if (lang !== "ms") return name;
  return ZONE_MS[name] ?? name;
}
