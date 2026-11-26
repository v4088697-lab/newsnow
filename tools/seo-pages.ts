import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import process from "node:process"
import type { Plugin } from "vite"
import { load } from "cheerio"
import { canonicalPath, pageCopy, pageForPath, pageRobots, pageSchema, pageSources, publicPaths, siteOrigin } from "../shared/seo"
import type { SeoPage } from "../shared/seo"
import { sources } from "../shared/sources"
import { translate } from "../shared/i18n"
import { informationLinks, informationPages, site } from "../shared/site"
import type { InformationPage } from "../shared/site"
import { agentPaths, markdownPath, renderLlms, renderMarkdown, renderRobots, renderSitemap, serverCard } from "../shared/agent-content"

const escape = (text: string) => text.replace(/[&<>"']/g, value => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[value]!)

export function renderSeoPage(template: string, page: SeoPage, origin = site.origin) {
  const $ = load(template)
  const copy = pageCopy[page]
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
  $("link[rel='canonical'], link[rel='alternate'][type='text/markdown'], link[rel='describedby'][type='text/plain'], meta[property='og:url'], meta[property='og:image'], meta[name='twitter:image'], script[type='application/ld+json']").remove()
  if (origin && page !== "notFound") {
    const url = `${origin}${canonicalPath(page)}`
    $("head").append(`<link rel="canonical" href="${escape(url)}">`)
    meta("og:url", url, true)
    meta("og:image", `${origin}/og-image.png`, true)
    meta("twitter:image", `${origin}/og-image.png`)
    const schema = pageSchema(page, origin)
    $("head").append(`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>`)
  }
  const nav = [["/c/hottest", "Trending"], ["/c/realtime", "Live"], ["/c/updated", "Updates"], ["/c/focus", "Following"]].map(([href, label]) => `<a href="${href}">${label}</a>`).join("")
  const directory = pageSources(page).map((id) => {
    const source = sources[id]
    return `<li><a href="${escape(source.home ?? "/")}" rel="noopener noreferrer" target="_blank">${escape(source.name)}</a>${source.title ? `<span> — ${escape(translate("en", source.title))}</span>` : ""}</li>`
  }).join("")
  const information = page in informationPages ? informationPages[page as InformationPage].sections.map(section => `<section class="information-section"><h2>${escape(section.heading)}</h2><p>${escape(section.text)}</p></section>`).join("") : ""
  const contact = page === "contact" ? site.email ? `<p><a href="mailto:${escape(site.email)}">${escape(site.email)}</a></p>` : "<p>Email support is not currently available. For corrections to an article, contact the original publisher through its website.</p>" : ""
  const footer = informationLinks.map(([href, label]) => `<a href="${href}">${label}</a>`).join("")
  if (agentPaths.includes(page === "hottest" ? "/c/hottest" : canonicalPath(page))) $("head").append(`<link rel="alternate" type="text/markdown" href="${escape(origin + markdownPath(page === "hottest" ? "/c/hottest" : canonicalPath(page)))}"><link rel="describedby" type="text/plain" href="${escape(origin)}/llms.txt">`)
  $("#app").html(`<div class="static-page"><header><a href="/" class="static-brand">NewsNow</a><nav aria-label="News navigation">${nav}</nav></header><main id="main-content" tabindex="-1"><section class="page-intro"><h1>${escape(copy.heading)}</h1><p>${escape(copy.description)}</p></section>${information}${contact}${directory ? `<section class="source-directory"><h2>Explore sources</h2><p>Open original sources below. Enable JavaScript for live headlines, recommendations, following and language switching.</p><ul>${directory}</ul></section>` : information ? "" : `<p><a href="/">Back to home</a></p>`}</main><footer class="site-footer"><nav aria-label="Site information">${footer}</nav>${site.email ? `<a href="mailto:${escape(site.email)}">${escape(site.email)}</a>` : ""}</footer></div>`)
  return $.html()
}

export function seoPages(): Plugin {
  let outDir = ""
  return {
    name: "newsnow-seo-pages",
    configResolved(config) {
      outDir = config.build.outDir
    },
    writeBundle: {
      sequential: true,
      async handler() {
        const template = await readFile(join(outDir, "index.html"), "utf8")
        const origin = siteOrigin(process.env.SITE_URL)
        for (const path of [...publicPaths, ...informationLinks.map(([path]) => path), "/c/focus", "/404"]) {
          const page = path === "/404" ? "notFound" : pageForPath(path)
          const file = path === "/" ? "index.html" : path === "/404" ? "404.html" : `${path.slice(1)}/index.html`
          await mkdir(join(outDir, file, ".."), { recursive: true })
          await writeFile(join(outDir, file), renderSeoPage(template, page, origin))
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
