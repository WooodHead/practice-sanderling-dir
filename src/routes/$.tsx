import { createFileRoute, notFound } from "@tanstack/react-router";
import { items } from "../lib/catalog";
import { loadLabels, registerLabels } from "../lib/labels";
import { Detail, Compare } from "../components/directory";
export const Route = createFileRoute("/$")({
  loader: async ({ params, context }) => {
    const path = params._splat ?? "",
      item = path.startsWith("tools/")
        ? items.find((item) => item.slug === path.slice(6))
        : undefined;
    if (path !== "compare" && !item) throw notFound();
    return { path, item, ...(await loadLabels(context.getLocale())) };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData?.item?.name ?? "Compare software"} | PracticeSanderling`,
      },
    ],
  }),
  component: Page,
});
function Page() {
  const data = Route.useLoaderData();
  registerLabels(data);
  const { path, item, locale } = data;
  return path === "compare" ? (
    <Compare locale={locale} />
  ) : item ? (
    <Detail item={item} locale={locale} />
  ) : null;
}
