import { createFileRoute, lazyRouteComponent, notFound } from "@tanstack/react-router"
import { pageForPath } from "@shared/seo"

export const Route = createFileRoute("/blog/$")({
  beforeLoad: ({ location }) => {
    if (pageForPath(location.pathname) === "notFound") throw notFound()
  },
  component: lazyRouteComponent(() => import("~/components/content-page"), "ContentPage"),
})
