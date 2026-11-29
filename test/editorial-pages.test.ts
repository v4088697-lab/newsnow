import { readFileSync } from "node:fs"
import { load } from "cheerio"
import { describe, expect, it } from "vitest"
import { articleCatalog, blogCategories, contentJsonPath, sectionId } from "../shared/content-catalog"
import type { ArticleSlug } from "../shared/content-catalog"
import { articleBodies, getPageDocument } from "../shared/documents"
import { indexablePaths, pageForPath } from "../shared/seo"
import { executeAgentTool, renderMarkdown } from "../shared/agent-content"
import { site } from "../shared/site"
import { renderSeoPage } from "../tools/seo-pages"

const template = readFileSync("index.html", "utf8")

describe("editorial content and public reading routes", () => {
  it("provides three distinct complete articles in each of five categories", () => {
    expect(Object.keys(blogCategories)).toHaveLength(5)
    expect(Object.keys(articleCatalog)).toHaveLength(15)
    expect(Object.keys(articleBodies).sort()).toEqual(Object.keys(articleCatalog).sort())
    const titles = new Set<string>()
    for (const category of Object.keys(blogCategories)) {
      const articles = Object.entries(articleCatalog).filter(([, article]) => article.category === category)
      expect(articles).toHaveLength(3)
      for (const [slug, article] of articles) {
        titles.add(article.title)
        const document = getPageDocument(`blog/${slug}`)
        expect(document.sections).toHaveLength(5)
        expect(document.faq).toHaveLength(3)
        expect(new Set(document.sections.map(section => sectionId(section.heading))).size).toBe(document.sections.length)
        for (const section of document.sections) expect(section.paragraphs.join(" ").length).toBeGreaterThan(150)
        if (category === "case-studies") expect(document.note).toMatch(/illustrative/i)
      }
    }
    expect(titles.size).toBe(15)
  })

  it("serves the full article and three to five visible FAQs before JavaScript", () => {
    for (const path of [...indexablePaths, "/c/hottest", "/c/focus"]) {
      const page = pageForPath(path)
      const document = getPageDocument(page)
      const $ = load(renderSeoPage(template, page))
      expect($("main h1")).toHaveLength(1)
      expect($("details").length).toBeGreaterThanOrEqual(3)
      expect($("details").length).toBeLessThanOrEqual(5)
      expect($("summary :header")).toHaveLength(0)
      for (const section of document.sections) {
        expect($(`main #${sectionId(section.heading)}`).length).toBe(1)
        for (const paragraph of section.paragraphs) expect($("main").text()).toContain(paragraph)
      }
      const graph = JSON.parse($("script[type='application/ld+json']").text())["@graph"]
      const faq = graph.find((node: any) => node["@type"] === "FAQPage")
      expect(faq.mainEntity.map((question: any) => question.name)).toEqual(document.faq.map(item => item.question))
      expect(JSON.parse($("#page-document").text())).toEqual(document)
      for (const link of $("main a[href^='/']").toArray()) {
        const href = $(link).attr("href")!
        if (["/llms.txt", "/sitemap.xml", "/.well-known/mcp/server-card.json", "/index.md", "/robots.txt"].includes(href)) continue
        expect(pageForPath(href.split("#")[0]), `${path} links to ${href}`).not.toBe("notFound")
      }
      expect(renderMarkdown(path)).toContain(document.faq[0].answer)
    }
  })

  it("links article dates, category and author to the real site identity", () => {
    for (const slug of Object.keys(articleCatalog) as ArticleSlug[]) {
      const $ = load(renderSeoPage(template, `blog/${slug}`))
      const graph = JSON.parse($("script[type='application/ld+json']").text())["@graph"]
      const article = graph.find((node: any) => node["@type"] === "BlogPosting")
      expect(article.headline).toBe(articleCatalog[slug].title)
      expect(article.dateModified).toBe($("time").attr("datetime"))
      expect(article.author["@id"]).toBe(`${site.origin}/#organization`)
      const org = graph.find((node: any) => node["@type"] === "Organization")
      expect(org.email).toBe("v4088697@gmail.com")
      expect(org).not.toHaveProperty("address")
      expect($("footer a[href='mailto:v4088697@gmail.com']")).toHaveLength(1)
      expect($(".article-toc a")).toHaveLength(5)
      expect(contentJsonPath(`blog/${slug}`)).toBe(`/_content/blog/${slug}.json`)
      const result = executeAgentTool("read_page", { path: `/blog/${slug}` }) as { markdown: string }
      expect(result.markdown).toContain(articleBodies[slug].sections[4].paragraphs[0])
    }
  })
})
