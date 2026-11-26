import { appendHeader, defineEventHandler, getHeader, getRequestURL, sendNoContent, setHeader, setHeaders } from "h3"
import { agentPaths, discoveryLinks, markdownPath, renderLlms, renderMarkdown, renderRobots, renderSitemap, serverCard } from "@shared/agent-content"
import config from "#newsnow-site"

export function prefersMarkdown(accept = "") {
  const entries = accept.toLowerCase().split(",").map((part) => {
    const [type, ...params] = part.trim().split(";")
    const rawQuality = params.map(value => value.trim()).find(value => value.startsWith("q="))
    const quality = rawQuality ? Number(rawQuality.slice(2)) : 1
    return { type, quality: Number.isFinite(quality) && quality >= 0 && quality <= 1 ? quality : 0 }
  })
  const quality = (type: string) => entries.find(entry => entry.type === type)?.quality
  const markdown = quality("text/markdown") ?? 0
  const html = quality("text/html") ?? quality("text/*") ?? quality("*/*") ?? 0
  return markdown > 0 && markdown >= html
}

export default defineEventHandler((event) => {
  if (event.method === "OPTIONS" && ["/.well-known/mcp/server-card.json", "/.well-known/mcp.json"].includes(getRequestURL(event).pathname)) {
    setHeaders(event, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" })
    return sendNoContent(event, 204)
  }
  if (!["GET", "HEAD"].includes(event.method)) return
  const path = getRequestURL(event).pathname.replace(/\/+$/, "") || "/"
  const origin = config.origin
  if (path === "/robots.txt") {
    setHeader(event, "Content-Type", "text/plain; charset=utf-8")
    return renderRobots(origin)
  }
  if (path === "/sitemap.xml") {
    setHeader(event, "Content-Type", "application/xml; charset=utf-8")
    return renderSitemap(origin)
  }
  if (["/.well-known/mcp/server-card.json", "/.well-known/mcp.json"].includes(path)) {
    setHeaders(event, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS", "Cache-Control": "public, max-age=3600" })
    return serverCard(origin)
  }
  if (path === "/llms.txt") {
    setHeaders(event, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" })
    return renderLlms(origin)
  }
  const pagePath = path === "/index.md" ? "/" : path.endsWith(".md") ? path.slice(0, -3) : path
  if (!agentPaths.includes(pagePath)) return
  setHeader(event, "Link", discoveryLinks(pagePath, origin))
  appendHeader(event, "Vary", "Accept")
  if (path === markdownPath(pagePath) || prefersMarkdown(getHeader(event, "Accept"))) {
    setHeaders(event, { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "no-cache", "Content-Location": markdownPath(pagePath) })
    if (path.endsWith(".md")) setHeader(event, "X-Robots-Tag", "noindex, follow")
    return renderMarkdown(pagePath, origin)
  }
})
