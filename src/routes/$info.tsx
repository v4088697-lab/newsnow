import { createFileRoute, lazyRouteComponent, notFound } from "@tanstack/react-router"
import { isContentPage, pageForPath } from "@shared/seo"

export const Route = createFileRoute("/$info")({
  beforeLoad: ({ params }) => {
    if (!isContentPage(pageForPath(`/${params.info}`))) throw notFound()
  },
  component: lazyRouteComponent(() => import("~/components/content-page"), "ContentPage"),
})
