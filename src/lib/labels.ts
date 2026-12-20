import type { SiteLocale } from "./i18n-prefix-seo";
const en = [
  "Software for your practice",
  "Compare software for accounting and bookkeeping firms.",
  "Search software",
  "All tools",
  "Shortlist",
  "Compare",
  "Team seats",
  "Annual estimate",
  "Ask vendor for quote",
  "Visit vendor",
  "Price not reviewed",
  "Remove",
  "Clear",
  "No matching tools",
  "Return to directory",
  "Software not found",
  "Checked",
  "Product details",
  "Category",
  "Published plan",
  "Price source",
  "Price comparison",
  "Choose up to three products",
  "Estimates exclude add-ons and tax. Confirm with each vendor.",
  "Source directory",
  "Local preview",
  "Practice management",
  "Bookkeeping",
  "Close workflow",
  "Proposals and invoicing",
  "Reporting",
  "Meeting notes",
  "Client documents",
  "Client management",
  "seat / mo",
  "firm / mo",
  "annual billing",
  "monthly billing",
] as const;
const zh = [
  "事务所软件选型",
  "为会计和记账事务所比较软件。",
  "搜索软件",
  "全部工具",
  "备选清单",
  "比较",
  "团队席位",
  "预计年费",
  "联系厂商报价",
  "访问官网",
  "价格待核查",
  "移除",
  "清空",
  "没有匹配的软件",
  "返回目录",
  "未找到软件",
  "核查日期",
  "软件详情",
  "类别",
  "公开套餐",
  "价格来源",
  "费用比较",
  "最多选择三款软件",
  "费用估算不含增购和税费，请向厂商确认。",
  "发现来源",
  "本地预览",
  "事务所管理",
  "记账自动化",
  "月末工作",
  "报价与账单",
  "数据整理与报告",
  "会议纪要",
  "客户文件",
  "客户管理",
  "席位/月",
  "事务所/月",
  "按年付款",
  "按月付款",
] as const;

type Words = readonly string[];
const dictionaries: Partial<Record<SiteLocale, Words>> = { en, zh };
const modules = import.meta.glob<{ default: Words }>("./locales/*.ts");
export async function loadLabels(locale: SiteLocale) {
  let words = dictionaries[locale];
  if (!words) {
    const get = modules[`./locales/${locale}.ts`];
    words = get ? (await get()).default : en;
    dictionaries[locale] = words;
  }
  return { locale, words };
}
export function registerLabels(data: { locale: SiteLocale; words: Words }) {
  dictionaries[data.locale] = data.words;
}
export function labels(locale: SiteLocale) {
  const l = dictionaries[locale] ?? en;
  return {
    title: l[0],
    intro: l[1],
    search: l[2],
    all: l[3],
    shortlist: l[4],
    compare: l[5],
    seats: l[6],
    annual: l[7],
    quote: l[8],
    visit: l[9],
    unreviewed: l[10],
    remove: l[11],
    clear: l[12],
    empty: l[13],
    back: l[14],
    missing: l[15],
    checked: l[16],
    details: l[17],
    category: l[18],
    plan: l[19],
    priceSource: l[20],
    comparison: l[21],
    choose: l[22],
    note: l[23],
    source: l[24],
    local: l[25],
    seatMonth: l[34],
    firmMonth: l[35],
    annualBilling: l[36],
    monthlyBilling: l[37],
  };
}
const categoryKeys = [
  "Practice management",
  "Bookkeeping",
  "Close workflow",
  "Proposals and invoicing",
  "Reporting",
  "Meeting notes",
  "Client documents",
  "Client management",
];
export function categoryLabel(category: string, locale: SiteLocale) {
  const i = categoryKeys.indexOf(category);
  return i < 0 ? category : (dictionaries[locale] ?? en)[26 + i];
}
