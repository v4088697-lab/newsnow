import { useEffect } from "react"
import { useLocation } from "@tanstack/react-router"
import { canonicalPath, localizedPageCopy, pageRobots, pageSchema } from "@shared/seo"
import type { SeoPage } from "@shared/seo"
import { agentPaths, markdownPath } from "@shared/agent-catalog"
import type { PageDocument } from "@shared/content-catalog"
import { readPageDocument } from "~/utils/page-document"
import { useLocale } from "~/i18n"

export function usePageSeo(column: SeoPage, content?: PageDocument) {
  const { pathname } = useLocation()
  const page = pathname === "/" ? "home" : column
  const { locale } = useLocale()
  useEffect(() => {
    const copy = localizedPageCopy(page, locale)
    document.title = copy.title
    const update = (selector: string, value: string) => document.querySelector(selector)?.setAttribute("content", value)
    update("meta[name='description']", copy.description)
    update("meta[name='robots']", pageRobots(page))
    update("meta[property='og:title']", copy.title)
    update("meta[name='twitter:title']", copy.title)
    update("meta[property='og:description']", copy.description)
    update("meta[name='twitter:description']", copy.description)
    if (page === "notFound") {
      document.querySelector("link[rel='canonical']")?.remove()
      document.querySelector("meta[property='og:url']")?.remove()
      document.querySelector("script[type='application/ld+json']")?.remove()
      document.querySelector("link[type='text/markdown']")?.remove()
      return
    }
    const origin = document.documentElement.dataset.siteOrigin
    if (origin) {
      const canonical = document.querySelector<HTMLLinkElement>("link[rel='canonical']") ?? document.createElement("link")
      canonical.rel = "canonical"
      const url = `${origin}${canonicalPath(page)}`
      canonical.href = url
      if (!canonical.isConnected) document.head.append(canonical)
      const path = page === "hottest" ? "/c/hottest" : canonicalPath(page)
      if (agentPaths.includes(path)) {
        const alternate = document.querySelector<HTMLLinkElement>("link[type='text/markdown']") ?? document.createElement("link")
        alternate.rel = "alternate"
        alternate.type = "text/markdown"
        alternate.href = `${origin}${markdownPath(path)}`
        if (!alternate.isConnected) document.head.append(alternate)
      } else {
        document.querySelector("link[type='text/markdown']")?.remove()
      }
      const ogUrl = document.querySelector("meta[property='og:url']") ?? document.createElement("meta")
      ogUrl.setAttribute("property", "og:url")
      ogUrl.setAttribute("content", url)
      if (!ogUrl.isConnected) document.head.append(ogUrl)
      const schema = document.querySelector<HTMLScriptElement>("script[type='application/ld+json']") ?? document.createElement("script")
      schema.type = "application/ld+json"
      const data = pageSchema(page, origin, locale, content ?? readPageDocument(page))
      const pageNode = data["@graph"].find(node => node["@id"] === `${url}#webpage`)
      if (pageNode) {
        pageNode.name = copy.title
        pageNode.description = copy.description
      }
      schema.textContent = JSON.stringify(data)
      if (!schema.isConnected) document.head.append(schema)
    }
  }, [page, locale, content])
  return page
}
