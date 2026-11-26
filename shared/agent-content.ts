import { canonicalPath, indexablePaths, pageCopy, pageForPath, pageSchema, pageSources } from "./seo"
import { informationPages, site } from "./site"
import type { InformationPage } from "./site"
import { sources } from "./sources"
import { translate } from "./i18n"

export const agentPaths = [...indexablePaths, "/c/hottest"]
export const protocolVersion = "2025-11-25"
export const agentServerInfo = { name: "com.feedvoyage/reader", title: "FeedVoyage Reader", version: "1.0.0" }
export const agentCapabilities = { tools: {}, resources: {} }
export const agentInstructions = "Read-only access to FeedVoyage's public page documents and source directory. Source links are not platform rankings or a live headline snapshot. Follow original publishers' policies. No account data or write operations."

export const agentTools = [
  {
    name: "list_sources",
    description: "Find FeedVoyage sources by name, topic or source ID; returns official source links and recommendation scope, not live headlines.",
    inputSchema: { type: "object", properties: { query: { type: "string", maxLength: 120 }, limit: { type: "integer", minimum: 1, maximum: 100, default: 30 } }, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "read_page",
    description: "Read a public FeedVoyage page as Markdown, including its source directory or site information. Does not read account or following data.",
    inputSchema: { type: "object", properties: { path: { type: "string", enum: agentPaths } }, required: ["path"], additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
] as const

const markdownText = (value: string) => value.replace(/[\\`*_[\]<>]/g, "\\$&").replace(/[\r\n]+/g, " ")

export function sourceDirectory(query = "", limit = 30) {
  const search = query.toLocaleLowerCase("en")
  return Object.entries(sources)
    .filter(([id, source]) => !source.redirect && !source.disable && /^https?:\/\//.test(source.home ?? "") && `${id} ${source.name} ${source.title ?? ""} ${source.desc ?? ""}`.toLocaleLowerCase("en").includes(search))
    .slice(0, limit)
    .map(([id, source]) => ({ id, name: source.name, url: source.home, scope: source.title ? translate("en", source.title) : "", description: source.desc ?? "" }))
}

export function renderMarkdown(path: string, origin = site.origin) {
  const page = pageForPath(path)
  const copy = pageCopy[page]
  const lines = [`# ${copy.heading}`, "", copy.description, "", `Canonical: ${origin}${canonicalPath(page)}`, ""]
  if (page in informationPages) {
    for (const section of informationPages[page as InformationPage].sections) lines.push(`## ${section.heading}`, "", section.text, "")
    if (page === "contact") {
      lines.push(site.email ? `Email: [${site.email}](mailto:${site.email})` : "Email support is not currently available. For corrections to an article, contact the original publisher through its website.", "")
    }
  } else {
    lines.push("## Explore sources", "", "This is a source directory, not a live headline feed. Open the original publisher for content, dates, rights and access conditions. Recommendation scope differs by source.", "")
    for (const id of pageSources(page)) {
      const source = sources[id]
      lines.push(`- [${markdownText(source.name)}](${source.home})${source.title ? ` — ${markdownText(translate("en", source.title))}` : ""}`)
    }
    lines.push("")
  }
  lines.push("## Site information", "", ...Object.keys(informationPages).map(key => `- [${informationPages[key as InformationPage].heading}](${origin}/${key})`), `- [Agent guide](${origin}/llms.txt)`, "")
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

export function markdownPath(path: string) {
  return path === "/" ? "/index.md" : `${path}.md`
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
  if (!args || typeof args !== "object" || Array.isArray(args)) throw new Error("Arguments must be an object")
  const input = args as Record<string, unknown>
  if (name === "list_sources") {
    if (Object.keys(input).some(key => !["query", "limit"].includes(key))) throw new Error("Unknown argument")
    if (input.query !== undefined && (typeof input.query !== "string" || input.query.length > 120)) throw new Error("query must be a string of at most 120 characters")
    if (input.limit !== undefined && (typeof input.limit !== "number" || !Number.isInteger(input.limit) || input.limit < 1 || input.limit > 100)) throw new Error("limit must be an integer from 1 to 100")
    return { sources: sourceDirectory(input.query as string | undefined, input.limit as number | undefined), note: "Source directory only; not live headlines or global rankings." }
  }
  if (name === "read_page") {
    if (Object.keys(input).some(key => key !== "path") || typeof input.path !== "string" || !agentPaths.includes(input.path)) throw new Error("path must be a listed public page")
    return { path: input.path, markdown: renderMarkdown(input.path, origin), schema: pageSchema(pageForPath(input.path), origin) }
  }
  throw new Error("Unknown tool")
}
