import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "../components/directory";
import { buildMultilingualSeoHead } from "../lib/i18n-prefix-seo";
import { labels, loadLabels, registerLabels } from "../lib/labels";

const PROD_ORIGIN = "https://practicesanderling.windseed.app";

export const Route = createFileRoute("/")({
  loader: ({ context }) => loadLabels(context.getLocale()),
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? "en";
    const t = labels(locale);
    return buildMultilingualSeoHead({
      origin: PROD_ORIGIN,
      pathname: "/",
      locale,
      title: `${t.title} | PracticeSanderling`,
      description: t.intro,
      ogType: "website",
    });
  },
  component: IndexPage,
});

function IndexPage() {
  const data = Route.useLoaderData();
  registerLabels(data);
  return <Directory locale={data.locale} />;
}
