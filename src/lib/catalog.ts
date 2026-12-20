import raw from "../data/catalog.json";
export const items = raw;
export const categories = Array.from(
  new Set(items.map((item) => item.category)),
);
export type Product = (typeof items)[number];
export function findProducts(query: string, category: string) {
  const term = query.trim().toLowerCase();
  return items.filter(
    (item) =>
      (!category || item.category === category) &&
      (!term ||
        `${item.name} ${item.category} ${item.officialTitle}`
          .toLowerCase()
          .includes(term)),
  );
}
export function annualCost(item: Product, seats: number) {
  if (
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > 100 ||
    !item.verifiedPrice
  )
    return null;
  const rate = item.verifiedPrice;
  if (rate.kind === "firm-tier") {
    const tier = rate.tiers.find((tier) => seats <= tier.maxSeats);
    return tier ? tier.monthly * 12 : null;
  }
  return rate.amount * seats * 12;
}
export function toggleProduct(selected: string[], slug: string) {
  if (selected.includes(slug))
    return selected.filter((value) => value !== slug);
  return selected.length < 3 && items.some((item) => item.slug === slug)
    ? [...selected, slug]
    : selected;
}
