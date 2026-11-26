import assert from "node:assert/strict"
import process from "node:process"
import { load } from "cheerio"
import { canonicalPath, indexablePaths, pageCopy, pageForPath, publicPaths } from "../shared/seo"
import { informationLinks } from "../shared/site"
import { agentPaths, markdownPath, renderMarkdown } from "../shared/agent-content"

// Run against a started production preview, not Vite's development fallback.
const base = process.argv[2] ?? "http://127.0.0.1:4173"
for (const path of [...publicPaths, ...informationLinks.map(([path]) => path), "/c/focus", "/newsnow-seo-missing-page", "/c/invalid-column"]) {
  const response = await fetch(new URL(path, base))
  const page = pageForPath(path)
  const $ = load(await response.text())
  assert.equal(response.status, page === "notFound" ? 404 : 200, `${path}: HTTP status`)
  assert.equal($("title").text(), pageCopy[page].title, `${path}: title`)
  assert.equal($("main h1").length, 1, `${path}: single H1`)
  assert.equal($("meta[name='description']").attr("content"), pageCopy[page].description, `${path}: description`)
  assert.equal($("meta[property='og:title']").attr("content"), pageCopy[page].title, `${path}: share title`)
  assert.ok(!$.html().includes("newsnow.busiyi.world"), `${path}: no template-owner domain`)
  if (page === "focus" || page === "notFound") assert.ok($("meta[name='robots']").attr("content")?.includes("noindex"))
  console.log(`${response.status} ${path}: title, description, H1 and robots verified`)
}
const home = load(await (await fetch(new URL("/", base))).text())
const origin = home("html").attr("data-site-origin") ?? ""
assert.ok(origin, "configured public origin")
for (const path of agentPaths) {
  const response = await fetch(new URL(path, base), { headers: { Accept: "text/html" } })
  const $ = load(await response.text())
  assert.equal($("link[rel='canonical']").attr("href"), `${origin}${canonicalPath(pageForPath(path))}`)
  const graph = JSON.parse($("script[type='application/ld+json']").text())["@graph"] as { "@type": string }[]
  assert.ok(graph.some(node => node["@type"] === "Organization"), `${path}: Organization`)
  assert.ok(graph.some(node => node["@type"] === "WebSite"), `${path}: WebSite`)
  assert.ok(response.headers.get("link")?.includes(`${origin}/llms.txt`), `${path}: resource discovery Link header`)
  assert.ok(response.headers.get("vary")?.includes("Accept"), `${path}: content negotiation cache separation`)
  for (const [href] of informationLinks) assert.equal($(`footer a[href='${href}']`).length, 1)
  const markdown = await fetch(new URL(path, base), { headers: { Accept: "text/markdown" } })
  assert.equal(markdown.status, 200)
  assert.ok(markdown.headers.get("content-type")?.includes("text/markdown"), `${path}: negotiated Markdown MIME`)
  assert.equal(await markdown.text(), renderMarkdown(path, origin), `${path}: Markdown matches public page`)
  const alternate = await fetch(new URL(markdownPath(path), base))
  assert.equal(alternate.status, 200)
  assert.ok(alternate.headers.get("content-type")?.includes("text/markdown"))
  assert.equal(await alternate.text(), renderMarkdown(path, origin))
}
console.log("Public entity graphs, footer links, Markdown negotiation, alternates and Link/Vary headers verified")
const entry = home("script[type='module'][src]").attr("src")
assert.ok(entry, "built entry script")
const asset = await fetch(new URL(entry, base), { headers: { "Accept-Encoding": "br, gzip" } })
assert.equal(asset.status, 200)
assert.ok(asset.headers.get("cache-control")?.includes("immutable"), "hashed assets have immutable cache headers")
assert.ok(["br", "gzip"].includes(asset.headers.get("content-encoding") ?? ""), "production serves precompressed assets")
console.log(`Entry script: ${asset.headers.get("content-length")} bytes transferred with ${asset.headers.get("content-encoding")}`)
const robots = await (await fetch(new URL("/robots.txt", base))).text()
assert.ok(robots.includes("Disallow: /api/"))
assert.ok(robots.includes("Content-Signal: search=yes, ai-input=yes, ai-train=no"))
assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`))
const sitemap = await fetch(new URL("/sitemap.xml", base))
assert.equal(sitemap.status, 200)
assert.ok(sitemap.headers.get("content-type")?.includes("xml"))
const xml = load(await sitemap.text(), { xmlMode: true })
assert.deepEqual(xml("loc").map((_, node) => xml(node).text()).get(), indexablePaths.map(path => origin + path))
const llms = await fetch(new URL("/llms.txt", base))
assert.equal(llms.status, 200)
assert.ok(llms.headers.get("content-type")?.includes("text/plain"))
assert.ok((await llms.text()).includes(`${origin}/agents`))
const cardResponse = await fetch(new URL("/.well-known/mcp/server-card.json", base))
assert.equal(cardResponse.status, 200)
assert.equal(cardResponse.headers.get("access-control-allow-origin"), "*")
const card = await cardResponse.json() as { transport: { endpoint: string }, serverInfo: object, tools: object[] }
assert.equal(card.transport.endpoint, `${origin}/mcp`)
async function call(method: string, params?: object) {
  const response = await fetch(new URL("/mcp", base), { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream", "Origin": origin }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })
  assert.equal(response.status, 200, `${method}: MCP HTTP status`)
  return response.json() as Promise<Record<string, any>>
}
const initialized = await call("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "feedvoyage-check", version: "1.0.0" } })
assert.deepEqual(initialized.result.serverInfo, card.serverInfo)
assert.deepEqual((await call("tools/list")).result.tools, card.tools)
const sources = await call("tools/call", { name: "list_sources", arguments: { query: "cnn", limit: 1 } })
assert.equal(sources.result.structuredContent.sources[0].id, "cnn")
const page = await call("tools/call", { name: "read_page", arguments: { path: "/about" } })
assert.equal(page.result.structuredContent.markdown, renderMarkdown("/about", origin))
console.log("Content signals, sitemap, llms.txt, MCP card, initialization and real tool calls verified")
console.log("Hashed asset caching and robots.txt verified")
