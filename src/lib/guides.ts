import type { SiteLocale } from "./i18n-prefix-seo";

export interface GuideDoc {
  slug: string;
  title: string;
  summary: string;
  updatedAt: string;
  readMinutes: number;
  intro: string[];
  sections: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
  tables: Array<{
    title: string;
    headers: string[];
    rows: string[][];
  }>;
  caseStudy: {
    title: string;
    paragraphs: string[];
  };
  faqs: Array<{ q: string; a: string }>;
  sources: Array<{ label: string; url: string }>;
}

const modules = import.meta.glob<{ default: GuideDoc }>(
  "../data/guides/*.json",
);

export async function loadGuide(
  slug: string,
  locale: SiteLocale,
): Promise<GuideDoc | null> {
  const preferZh = locale === "zh" || locale === "zh-tw";
  const key = `../data/guides/${slug}.${preferZh ? "zh" : "en"}.json`;
  const fallbackKey = `../data/guides/${slug}.en.json`;
  const loader = modules[key] ?? modules[fallbackKey];
  if (!loader) return null;
  return (await loader()).default;
}
