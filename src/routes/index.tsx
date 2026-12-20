import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "../components/directory";
import { labels, loadLabels, registerLabels } from "../lib/labels";
export const Route = createFileRoute("/")({
  loader: ({ context }) => loadLabels(context.getLocale()),
  head: ({ loaderData }) => {
    if (loaderData) registerLabels(loaderData);
    return {
      meta: [
        {
          title: `${labels(loaderData?.locale ?? "en").title} | PracticeSanderling`,
        },
      ],
    };
  },
  component: Home,
});
function Home() {
  const data = Route.useLoaderData();
  registerLabels(data);
  return <Directory locale={data.locale} />;
}
