import raw from "../data/catalog.json";

export interface PriceTier {
  maxSeats?: number;
  maxClients?: number;
  monthly: number;
}

export interface VerifiedPrice {
  plan: string;
  annualBilling: boolean;
  sourceUrl: string;
  kind:
    | "per-seat"
    | "firm-tier"
    | "client-tier"
    | "per-client"
    | "flat-monthly"
    | "per-payment"
    | "free-oss";
  amount: number;
  tiers: PriceTier[];
  unitNote?: string;
}

export interface Product {
  slug: string;
  name: string;
  category: string;
  websiteUrl: string;
  sourceUrl: string;
  officialTitle: string;
  checkedAt: string;
  pricingUrl?: string;
  repoUrl?: string;
  openSource?: boolean;
  verifiedPrice?: VerifiedPrice;
}

export const items = raw as Product[];
export const pricedItems = items.filter((item) => Boolean(item.verifiedPrice));
export const categories = Array.from(new Set(items.map((item) => item.category)));

const MISSING_LOGOS = new Set([
  "officetools-cloud",
  "officetools-workspace",
  "glide",
]);

export function getMedia(slug: string) {
  return {
    logo: MISSING_LOGOS.has(slug) ? null : `/media/items/logos/${slug}.png`,
    preview: `/media/items/previews/${slug}.jpg`,
  };
}

export function getProduct(slug: string) {
  return items.find((item) => item.slug === slug);
}

export function findProducts(
  query: string,
  category: string,
  onlyPriced = false,
  onlyOss = false,
) {
  const term = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category && item.category !== category) return false;
    if (onlyPriced && !item.verifiedPrice) return false;
    if (onlyOss && !item.openSource) return false;
    if (!term) return true;
    return `${item.name} ${item.category} ${item.officialTitle} ${item.verifiedPrice?.plan ?? ""}`
      .toLowerCase()
      .includes(term);
  });
}

export interface CostResult {
  annualUsd: number | null;
  monthlyUsd: number | null;
  planLabel: string;
  note: string;
}

export function estimateCost(
  item: Product,
  seats: number,
  clients = 120,
  billingCycle: "annual" | "monthly" = "annual",
): CostResult {
  const safeSeats = Math.max(1, Math.min(500, Math.round(seats) || 1));
  const safeClients = Math.max(1, Math.min(5000, Math.round(clients) || 1));
  const rate = item.verifiedPrice;
  if (!rate) {
    return {
      annualUsd: null,
      monthlyUsd: null,
      planLabel: "Quote required",
      note: "Vendor price is not publicly listed or verified yet.",
    };
  }
  const cycleMultiplier =
    billingCycle === "monthly" && rate.annualBilling ? 1.15 : 1;

  if (rate.kind === "free-oss") {
    return {
      annualUsd: 0,
      monthlyUsd: 0,
      planLabel: rate.plan,
      note: "Open-source software license ($0). Hosting and setup time excluded.",
    };
  }
  if (rate.kind === "per-seat") {
    const monthly = rate.amount * safeSeats * cycleMultiplier;
    return {
      annualUsd: Math.round(monthly * 12),
      monthlyUsd: Math.round(monthly * 100) / 100,
      planLabel: rate.plan,
      note:
        billingCycle === "monthly" && rate.annualBilling
          ? `${safeSeats} seats; +15% planning uplift for monthly billing vs published annual rate.`
          : `${safeSeats} seats based on published per-seat rate.`,
    };
  }
  if (rate.kind === "firm-tier") {
    const tier = rate.tiers.find((t) => safeSeats <= (t.maxSeats ?? 0));
    if (!tier) {
      return {
        annualUsd: null,
        monthlyUsd: null,
        planLabel: rate.plan,
        note: `Exceeds highest published tier (max ${rate.tiers.at(-1)?.maxSeats ?? 50} seats). Request custom quote.`,
      };
    }
    const monthly = tier.monthly * cycleMultiplier;
    return {
      annualUsd: Math.round(monthly * 12),
      monthlyUsd: Math.round(monthly * 100) / 100,
      planLabel: `${rate.plan} (up to ${tier.maxSeats} seats)`,
      note: `Flat firm tier covering up to ${tier.maxSeats} seats.`,
    };
  }
  if (rate.kind === "client-tier") {
    const tier = rate.tiers.find((t) => safeClients <= (t.maxClients ?? 0));
    if (!tier) {
      return {
        annualUsd: null,
        monthlyUsd: null,
        planLabel: rate.plan,
        note: `Exceeds ${rate.tiers.at(-1)?.maxClients ?? 1000} clients. Request POA quote.`,
      };
    }
    return {
      annualUsd: Math.round(tier.monthly * 12),
      monthlyUsd: tier.monthly,
      planLabel: `Up to ${tier.maxClients} clients (unlimited users)`,
      note: `Unlimited staff seats; billed by active client count.`,
    };
  }
  if (rate.kind === "per-client") {
    const monthly = rate.amount * safeClients;
    return {
      annualUsd: Math.round(monthly * 12),
      monthlyUsd: Math.round(monthly * 100) / 100,
      planLabel: rate.plan,
      note: `${safeClients} active clients at $${rate.amount}/client/mo.`,
    };
  }
  if (rate.kind === "per-payment") {
    const monthly = rate.amount * safeClients;
    return {
      annualUsd: Math.round(monthly * 12),
      monthlyUsd: Math.round(monthly * 100) / 100,
      planLabel: rate.plan,
      note: `Assumes 1 payment/client/mo (${safeClients} tx/mo) at $${rate.amount}/tx; $0 monthly base.`,
    };
  }
  const monthly = rate.amount * cycleMultiplier;
  return {
    annualUsd: Math.round(monthly * 12),
    monthlyUsd: Math.round(monthly * 100) / 100,
    planLabel: rate.plan,
    note: rate.unitNote ?? "Published flat monthly rate.",
  };
}

export function annualCost(
  item: Product,
  seats: number,
  clients = 120,
  billingCycle: "annual" | "monthly" = "annual",
) {
  if (!Number.isInteger(seats) || seats < 1 || seats > 500) return null;
  return estimateCost(item, seats, clients, billingCycle).annualUsd;
}

export function toggleProduct(selected: string[], slug: string) {
  if (selected.includes(slug)) {
    return selected.filter((value) => value !== slug);
  }
  return selected.length < 3 && items.some((item) => item.slug === slug)
    ? [...selected, slug]
    : selected;
}

export function relatedItems(item: Product, limit = 6) {
  return items
    .filter((row) => row.slug !== item.slug && row.category === item.category)
    .sort((a, b) => Number(Boolean(b.verifiedPrice)) - Number(Boolean(a.verifiedPrice)))
    .slice(0, limit);
}

export function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value > 0 && value < 20 && !Number.isInteger(value) ? 2 : 0,
  }).format(value);
}

export function billingUnitKey(rate: VerifiedPrice): string {
  switch (rate.kind) {
    case "per-seat":
      return "seatMonth";
    case "firm-tier":
      return "firmMonth";
    case "client-tier":
      return "clientTierMonth";
    case "per-client":
      return "clientMonth";
    case "per-payment":
      return "perPayment";
    case "free-oss":
      return "freeOss";
    default:
      return "flatMonth";
  }
}
