import { readFileSync } from "node:fs"
import { load } from "cheerio"
import { describe, expect, it } from "vitest"
import { agentPaths, agentTools, discoveryLinks, executeAgentTool, renderLlms, renderMarkdown, renderRobots, renderSitemap, serverCard } from "../shared/agent-content"
import { indexablePaths, localizedPageCopy, pageCopy, pageForPath, pageSchema } from "../shared/seo"
import { informationLinks, site } from "../shared/site"
import { renderSeoPage } from "../tools/seo-pages"
import { prefersMarkdown } from "../server/handlers/agent-discovery"

const template = readFileSync("index.html", "utf8")

describe("agent discovery and entity signals", () => {
  it("publishes content-use preferences and a canonical-only parseable sitemap", () => {
    expect(renderRobots()).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=no")
    expect(renderRobots()).toContain(`Sitemap: ${site.origin}/sitemap.xml`)
    const $ = load(renderSitemap(), { xmlMode: true })
    expect($("urlset").attr("xmlns")).toBe("http://www.sitemaps.org/schemas/sitemap/0.9")
    expect($("loc").map((_, node) => $(node).text()).get()).toEqual(indexablePaths.map(path => site.origin + path))
    expect(renderSitemap()).not.toMatch(/c\/focus|c\/hottest|404/)
  })

  it("renders information pages, footer links and a linked organization graph without JavaScript", () => {
    for (const path of indexablePaths) {
      const $ = load(renderSeoPage(template, pageForPath(path)))
      expect($("h1")).toHaveLength(1)
      expect($("link[rel='canonical']").attr("href")).toBe(site.origin + path)
      for (const [href] of informationLinks) expect($(`footer a[href='${href}']`)).toHaveLength(1)
      const graph = JSON.parse($("script[type='application/ld+json']").text())["@graph"]
      expect(graph.find((node: any) => node["@type"] === "Organization")).toMatchObject({ name: "FeedVoyage", url: `${site.origin}/` })
      expect(graph.find((node: any) => node["@type"] === "WebSite").sameAs).toContain(site.repository)
      expect(graph.some((node: any) => ["CollectionPage", "AboutPage", "ContactPage", "WebPage", "Blog", "BlogPosting", "FAQPage"].includes(node["@type"]))).toBe(true)
      expect($.html()).not.toContain("mailto:orongxing@gmail.com")
      expect($("link[type='text/markdown']")).toHaveLength(1)
    }
  })

  it("does not retain duplicate alternate or structured-data tags on repeated rendering", () => {
    const $ = load(renderSeoPage(renderSeoPage(template, "home"), "about"))
    expect($("link[type='text/markdown']")).toHaveLength(1)
    expect($("link[type='text/markdown']").attr("href")).toBe(`${site.origin}/about.md`)
    expect($("script[type='application/ld+json']")).toHaveLength(1)
  })

  it("labels English information-page content accurately with other UI languages saved", () => {
    expect(localizedPageCopy("about", "zh-CN")).toBe(pageCopy.about)
    const page = pageSchema("about", site.origin, "zh-CN")["@graph"].find(node => node["@type"] === "AboutPage")
    expect(page).toHaveProperty("inLanguage", "en")
  })

  it("negotiates explicit Markdown preferences without overriding HTML or q=0", () => {
    expect(prefersMarkdown("text/markdown")).toBe(true)
    expect(prefersMarkdown("text/html;q=0.5, text/markdown")).toBe(true)
    for (const accept of ["*/*", "text/html", "text/markdown;q=0", "text/html, text/markdown;q=0.1", "text/markdown;q=bad"]) expect(prefersMarkdown(accept)).toBe(false)
  })

  it("keeps Markdown, llms and discovery links truthful and on the configured origin", () => {
    for (const path of agentPaths) {
      expect(renderMarkdown(path)).toContain(`# ${pageCopy[pageForPath(path)].heading}`)
      expect(renderMarkdown(path)).toContain(site.origin)
    }
    expect(renderLlms()).toContain("not represent live headlines")
    expect(discoveryLinks("/")).toContain(`<${site.origin}/index.md>; rel="alternate"; type="text/markdown"`)
    const card = serverCard()
    expect(card.transport).toEqual({ type: "streamable-http", endpoint: `${site.origin}/mcp` })
    expect(card.tools.map(tool => tool.name)).toEqual(agentTools.map(tool => tool.name))
    expect(card.capabilities).not.toHaveProperty("prompts")
  })

  it("bounds inputs and only reads approved public pages and source records", () => {
    const data = executeAgentTool("list_sources", { query: "cnn", limit: 1 }) as { sources: { id: string }[] }
    expect(data.sources).toHaveLength(1)
    expect(data.sources[0].id).toBe("cnn")
    for (const args of [{ path: "/c/focus" }, { path: "https://evil.test/" }, { path: "/about", secret: true }]) expect(() => executeAgentTool("read_page", args)).toThrow()
    for (const args of [{ limit: 0 }, { limit: 101 }, { query: "a".repeat(121) }, { query: {} }, { limit: 1.5 }]) expect(() => executeAgentTool("list_sources", args)).toThrow()
    expect(() => executeAgentTool("unknown", {})).toThrow()
  })
})
