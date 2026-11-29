import { canonicalPath, indexablePaths, pageCopy, pageForPath, pageSchema, pageSources } from "./seo"
import { informationLinks, site } from "./site"
import { sources } from "./sources"
import { articleCatalog } from "./content-catalog"
import { getPageDocument } from "./documents"
import { agentCapabilities, agentInstructions, agentPaths, agentServerInfo, agentTools, markdownPath, protocolVersion, sourceDirectory, validateAgentInput } from "./agent-catalog"

export { agentPaths, agentTools, agentServerInfo, agentCapabilities, agentInstructions, protocolVersion, markdownPath, sourceDirectory } from "./agent-catalog"

export function renderMarkdown(path: string, origin = site.origin) {
  const page = pageForPath(path)
  const copy = pageCopy[page]
  const document = getPageDocument(page)
  const lines = [`# ${copy.heading}`, "", copy.description, "", `Canonical: ${origin}${canonicalPath(page)}`, `Updated: ${document.updated}`, ""]
  if (document.note) lines.push(document.note, "")
  for (const section of document.sections) {
    lines.push(`## ${section.heading}`, "", ...section.paragraphs.flatMap(text => [text, ""]))
    if (section.items) lines.push(...section.items.map((text, i) => (section.ordered ? `${i + 1}. ` : "- ") + text), "")
    for (const link of section.links ?? []) lines.push(`- [${link.label}](${link.href.startsWith("/") ? origin : ""}${link.href})`)
  }
  if (document.cards) {
    lines.push("## Articles", "", ...document.cards.map(slug => `- [${articleCatalog[slug].title}](${origin}/blog/${slug}): ${articleCatalog[slug].description}`), "")
  }
  if (pageSources(page).length) {
    lines.push("## Explore sources", "", "Source directory only; not a live headline snapshot.", "", ...pageSources(page).map(id => `- [${sources[id].name}](${sources[id].home})`), "")
  }
  lines.push("## Frequently asked questions", "")
  for (const item of document.faq) lines.push(`### ${item.question}`, "", item.answer, "")
  if (document.related?.length) lines.push("## Keep exploring", "", ...document.related.map(link => `- [${link.label}](${origin}${link.href})`), "")
  lines.push("## Site information", "", ...informationLinks.map(([href, label]) => `- [${label}](${origin}${href})`), "")
  return lines.join("\n")
}

export function renderLlms(origin = site.origin) {
  return `# FeedVoyage\n\n> ${site.description}\n\n${agentInstructions}\n\n## Public pages\n\n${indexablePaths.map(path => `- [${pageCopy[pageForPath(path)].heading}](${origin}${path}): ${pageCopy[pageForPath(path)].description}`).join("\n")}\n\n## Agent access\n\n- [Homepage Markdown](${origin}/index.md)\n- [Sitemap](${origin}/sitemap.xml)\n- [Content signals](${origin}/robots.txt)\n- [MCP Server Card](${origin}/.well-known/mcp/server-card.json)\n- [Source code](${site.repository})\n\nPublic HTML pages accept \`Accept: text/markdown\`; explicit alternates use \`/index.md\` for home and \`<path>.md\` for other pages. Responses advertise these resources with Link headers. POST MCP JSON-RPC to ${origin}/mcp; tools: list_sources, read_page. Browser WebMCP is feature-detected using document.modelContext (with a legacy navigator fallback) and requires a supporting browser.\n\n## Content and freshness\n\nThe Markdown documents describe the site and its sources; they do not represent live headlines or exhaustive platform charts. Check each original publisher for dates, rights and access conditions. Follow Content-Signal preferences for FeedVoyage-controlled content: search=yes, ai-input=yes, ai-train=no. Third-party rights are unchanged.\n`
}

export function renderRobots(origin = site.origin) {
  return `# Content preferences apply to FeedVoyage-controlled content only.\nUser-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\nDisallow: /api/\nDisallow: /c/focus\n\nSitemap: ${origin}/sitemap.xml\n`
}

export function renderSitemap(origin = site.origin) {
  const escapeXml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexablePaths.map(path => `<url><loc>${escapeXml(origin + path)}</loc></url>`).join("")}</urlset>\n`
}

export function discoveryLinks(path: string, origin = site.origin) {
  return `<${origin}/llms.txt>; rel="describedby"; type="text/plain", <${origin}${markdownPath(path)}>; rel="alternate"; type="text/markdown", <${origin}/sitemap.xml>; rel="sitemap"; type="application/xml", <${origin}/.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"`
}

export function serverCard(origin = site.origin) {
  return { version: "1.0", protocolVersion, serverInfo: agentServerInfo, description: site.description, documentationUrl: `${origin}/agents`, transport: { type: "streamable-http", endpoint: `${origin}/mcp` }, capabilities: agentCapabilities, authentication: { required: false, schemes: [] }, instructions: agentInstructions, tools: agentTools, resources: agentResources(origin), _meta: { discoveryStatus: "experimental SEP-1649" } }
}

export function agentResources(origin = site.origin) {
  return agentPaths.map(path => ({ uri: `${origin}${path}`, name: pageForPath(path), title: pageCopy[pageForPath(path)].heading, description: pageCopy[pageForPath(path)].description, mimeType: "text/markdown" }))
}

export function executeAgentTool(name: string, args: unknown, origin = site.origin) {
  const input = validateAgentInput(name, args)
  if (name === "list_sources") return { sources: sourceDirectory(input.query as string | undefined, input.limit as number | undefined), note: "Source directory only; not live headlines or global rankings." }
  const path = input.path as string
  const page = pageForPath(path)
  return { path, markdown: renderMarkdown(path, origin), schema: pageSchema(page, origin, "en", getPageDocument(page)) }
}
