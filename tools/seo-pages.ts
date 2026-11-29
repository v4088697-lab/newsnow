import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import process from "node:process"
import type { Plugin } from "vite"
import { load } from "cheerio"
import { canonicalPath, indexablePaths, isContentPage, pageCopy, pageForPath, pageRobots, pageSchema, pageSources, publicPaths, siteOrigin } from "../shared/seo"
import type { SeoPage } from "../shared/seo"
import { sources } from "../shared/sources"
import { translate } from "../shared/i18n"
import { informationLinks, site } from "../shared/site"
import { agentPaths, markdownPath, renderLlms, renderMarkdown, renderRobots, renderSitemap, serverCard } from "../shared/agent-content"
import { getPageDocument } from "../shared/documents"
import { contentJsonPath } from "../shared/content-catalog"
import { renderDocument } from "./render-document"

const escape = (text: string) => text.replace(/[&<>"']/g, value => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[value]!)

export function renderSeoPage(template: string, page: SeoPage, origin = site.origin) {
  const $ = load(template)
  const copy = pageCopy[page]
  const document = getPageDocument(page)
  if (origin) $("html").attr("data-site-origin", origin)
  $("title").text(copy.title)
  const meta = (key: string, content: string, property = false) => {
    const attr = property ? "property" : "name"
    $(`meta[${attr}='${key}']`).remove()
    $("head").append(`<meta ${attr}="${key}" content="${escape(content)}">`)
  }
  meta("description", copy.description)
  meta("robots", pageRobots(page))
  meta("og:title", copy.title, true)
  meta("og:description", copy.description, true)
  meta("twitter:title", copy.title)
  meta("twitter:description", copy.description)
  $("link[rel='canonical'], link[rel='alternate'][type='text/markdown'], link[rel='describedby'][type='text/plain'], meta[property='og:url'], meta[property='og:image'], meta[name='twitter:image'], script[type='application/ld+json'], script#page-document").remove()
  if (origin && page !== "notFound") {
    const url = `${origin}${canonicalPath(page)}`
    $("head").append(`<link rel="canonical" href="${escape(url)}">`)
    meta("og:url", url, true)
    meta("og:image", `${origin}/og-image.png`, true)
    meta("twitter:image", `${origin}/og-image.png`)
    const schema = pageSchema(page, origin, "en", document)
    $("head").append(`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>`)
  }
  if (page !== "notFound") $("head").append(`<script type="application/json" id="page-document">${JSON.stringify(document).replace(/</g, "\\u003c")}</script>`)
  const nav = [["/c/hottest", "Trending"], ["/c/realtime", "Live"], ["/c/updated", "Updates"], ["/c/focus", "Following"], ["/guides", "Guides"], ["/blog", "Blog"]].map(([href, label]) => `<a href="${href}">${label}</a>`).join("")
  const directory = pageSources(page).map((id) => {
    const source = sources[id]
    return `<li><a href="${escape(source.home ?? "/")}" rel="noopener noreferrer" target="_blank">${escape(source.name)}</a>${source.title ? `<span> — ${escape(translate("en", source.title))}</span>` : ""}</li>`
  }).join("")
  const information = page === "notFound" ? "" : renderDocument(document, page, isContentPage(page))
  const footer = informationLinks.map(([href, label]) => `<a href="${href}">${label}</a>`).join("")
  if (agentPaths.includes(page === "hottest" ? "/c/hottest" : canonicalPath(page))) $("head").append(`<link rel="alternate" type="text/markdown" href="${escape(origin + markdownPath(page === "hottest" ? "/c/hottest" : canonicalPath(page)))}"><link rel="describedby" type="text/plain" href="${escape(origin)}/llms.txt">`)
  $("#app").html(`<div class="static-page"><header class="static-header"><a href="/" class="static-brand">NewsNow</a><nav aria-label="News navigation">${nav}</nav></header><main id="main-content" tabindex="-1">${isContentPage(page) ? "" : `<section class="page-intro"><h1>${escape(copy.heading)}</h1><p>${escape(copy.description)}</p></section>`}${directory ? `<section class="source-directory"><h2>Explore sources</h2><p>Open original sources below. Enable JavaScript for live headlines, recommendations, following and language switching.</p><ul>${directory}</ul></section>` : ""}${information}${page === "notFound" ? `<p><a href="/">Back to home</a></p>` : ""}</main><footer class="site-footer"><nav aria-label="Site information">${footer}</nav>${site.email ? `<a href="mailto:${escape(site.email)}">${escape(site.email)}</a>` : ""}</footer></div>`)
  return $.html()
}

export function seoPages(): Plugin {
  let outDir = ""
  return {
    name: "newsnow-seo-pages",
    configResolved(config) {
      outDir = config.build.outDir
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url ?? "/", "http://localhost").pathname
        if (!path.startsWith("/_content/") || !path.endsWith(".json")) return next()
        const key = path.slice(10, -5)
        const page = key === "index" ? "home" : key as SeoPage
        if (!(page in pageCopy) || page === "notFound") return next()
        res.setHeader("Content-Type", "application/json; charset=utf-8")
        res.end(JSON.stringify(getPageDocument(page)))
      })
    },
    transformIndexHtml(html, context) {
      if (!context.server) return html
      return renderSeoPage(html, pageForPath(context.path), siteOrigin(process.env.SITE_URL))
    },
    writeBundle: {
      sequential: true,
      async handler() {
        const template = await readFile(join(outDir, "index.html"), "utf8")
        const origin = siteOrigin(process.env.SITE_URL)
        for (const path of [...new Set([...publicPaths, ...indexablePaths, "/c/focus", "/404"])]) {
          const page = path === "/404" ? "notFound" : pageForPath(path)
          const file = path === "/" ? "index.html" : path === "/404" ? "404.html" : `${path.slice(1)}/index.html`
          await mkdir(join(outDir, file, ".."), { recursive: true })
          await writeFile(join(outDir, file), renderSeoPage(template, page, origin))
          if (page !== "notFound") {
            const contentFile = join(outDir, contentJsonPath(page).slice(1))
            await mkdir(join(contentFile, ".."), { recursive: true })
            await writeFile(contentFile, JSON.stringify(getPageDocument(page)))
          }
        }
        await writeFile(join(outDir, "robots.txt"), renderRobots(origin))
        await writeFile(join(outDir, "sitemap.xml"), renderSitemap(origin))
        await writeFile(join(outDir, "llms.txt"), renderLlms(origin))
        for (const path of agentPaths) {
          const file = join(outDir, markdownPath(path).slice(1))
          await mkdir(join(file, ".."), { recursive: true })
          await writeFile(file, renderMarkdown(path, origin))
        }
        for (const path of [".well-known/mcp/server-card.json", ".well-known/mcp.json"]) {
          const file = join(outDir, path)
          await mkdir(join(file, ".."), { recursive: true })
          await writeFile(file, `${JSON.stringify(serverCard(origin), null, 2)}\n`)
        }
      },
    },
  }
}
