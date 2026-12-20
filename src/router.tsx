import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import {
  createLocaleRouterRewrite,
  type SiteLocale,
} from "./lib/i18n-prefix-seo";
import { Missing } from "./components/directory";
export function getRouter() {
  let locale: SiteLocale = "en";
  const getLocale = () => locale;
  return createRouter({
    routeTree,
    context: { getLocale },
    rewrite: createLocaleRouterRewrite(getLocale, (value) => {
      locale = value;
    }),
    defaultNotFoundComponent: Missing,
    notFoundMode: "root",
    scrollRestoration: true,
    scrollRestorationBehavior: "instant",
  });
}
declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
