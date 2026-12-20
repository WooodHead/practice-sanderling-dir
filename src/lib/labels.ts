import type { SiteLocale } from "./i18n-prefix-seo";
import en from "./i18n/en";
import zh from "./i18n/zh";

type Words = readonly string[];
const dictionaries: Partial<Record<SiteLocale, Words>> = { en, zh };
const modules = import.meta.glob<{ default: Words }>("./i18n/locales/*.ts");

export async function loadLabels(locale: SiteLocale) {
  let words = dictionaries[locale];
  if (!words) {
    const get = modules[`./i18n/locales/${locale}.ts`];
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
  const at = (i: number) => l[i] ?? en[i];
  return {
    title: at(0),
    intro: at(1),
    search: at(2),
    all: at(3),
    shortlist: at(4),
    compare: at(5),
    seats: at(6),
    annual: at(7),
    quote: at(8),
    visit: at(9),
    unreviewed: at(10),
    remove: at(11),
    clear: at(12),
    empty: at(13),
    back: at(14),
    missing: at(15),
    checked: at(16),
    details: at(17),
    category: at(18),
    plan: at(19),
    priceSource: at(20),
    comparison: at(21),
    choose: at(22),
    note: at(23),
    source: at(24),
    local: at(25),
    seatMonth: at(34),
    firmMonth: at(35),
    annualBilling: at(36),
    monthlyBilling: at(37),
    clients: at(38),
    billingCycle: at(39),
    cycleAnnual: at(40),
    cycleMonthly: at(41),
    verifiedOnly: at(42),
    ossOnly: at(43),
    guides: at(44),
    budgets: at(45),
    pricing: at(46),
    submit: at(47),
    account: at(48),
    privacy: at(49),
    terms: at(50),
    refund: at(51),
    mediaCredits: at(52),
    clientTierMonth: at(53),
    clientMonth: at(54),
    perPayment: at(55),
    freeOss: at(56),
    flatMonth: at(57),
    downloadSample: at(58),
    fullWorkbook: at(59),
    buyWorkbook: at(60),
    unlockWorkbook: at(61),
    oneTime: at(62),
    wbFeat1: at(63),
    wbFeat2: at(64),
    wbFeat3: at(65),
    wbFeat4: at(66),
    wbFeat5: at(67),
    freeSampleTitle: at(68),
    vendorPriorityTitle: at(69),
    vendorFeat1: at(70),
    vendorFeat2: at(71),
    vendorFeat3: at(72),
    submitOrClaim: at(73),
    googleSignIn: at(74),
    signOut: at(75),
    savedBudgets: at(76),
    saveCurrentBudget: at(77),
    presetName: at(78),
    noSavedBudgets: at(79),
    yourSubmissions: at(80),
    noSubmissions: at(81),
    discoveredHeading: at(82),
    autoIndexed: at(83),
    unclaimed: at(84),
    claimListing: at(85),
    relatedTools: at(86),
    toolName: at(87),
    officialWebsite: at(88),
    shortDescription: at(89),
    listingTier: at(90),
    tierStandard: at(91),
    tierBadge: at(92),
    tierFeatured: at(93),
    sendSubmission: at(94),
    submissionSaved: at(95),
    sendFeedback: at(96),
    yourMessage: at(97),
    optionalEmail: at(98),
    feedbackSent: at(99),
    headToHead: at(100),
    cliffScenarios: at(101),
    procurementGuides: at(102),
    readGuide: at(103),
    keyTables: at(104),
    faqs: at(105),
    officialSources: at(106),
    before: at(107),
    after: at(108),
    annualDelta: at(109),
    disclaimerTitle: at(110),
    disclaimerBody: at(111),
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
  const l = dictionaries[locale] ?? en;
  return i < 0 ? category : (l[26 + i] ?? en[26 + i]);
}
