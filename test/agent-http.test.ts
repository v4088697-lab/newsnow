import { createServer } from "node:http"
import type { Server } from "node:http"
import { once } from "node:events"
import { createApp, defineEventHandler, setHeader, toNodeListener } from "h3"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import discovery from "../server/handlers/agent-discovery"
import mcp from "../server/routes/mcp"
import { site } from "../shared/site"

describe("agent HTTP transport", () => {
  let server: Server
  let base: string
  beforeAll(async () => {
    const app = createApp()
    app.use(discovery)
    app.use("/mcp", mcp)
    app.use(defineEventHandler((event) => {
      setHeader(event, "Content-Type", "text/html")
      return "<!doctype html><title>Reader</title>"
    }))
    server = createServer(toNodeListener(app))
    server.listen(0, "127.0.0.1")
    await once(server, "listening")
    const address = server.address()
    if (!address || typeof address === "string") throw new Error("Missing test server address")
    base = `http://127.0.0.1:${address.port}`
  })
  afterAll(async () => {
    server.closeAllConnections()
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  })
  const post = (body: unknown, extra: Record<string, string> = {}) => fetch(`${base}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream", ...extra }, body: JSON.stringify(body) })
  const rpc = (method: string, params?: object) => post({ jsonrpc: "2.0", id: 1, method, params })
  const json = async (response: Response | Promise<Response>): Promise<Record<string, any>> => (await response).json() as Promise<Record<string, any>>

  it("serves Markdown only when requested and varies the response cache", async () => {
    const html = await fetch(`${base}/`, { headers: { Accept: "text/html" } })
    expect(html.headers.get("content-type")).toContain("text/html")
    expect(html.headers.get("vary")).toContain("Accept")
    expect(html.headers.get("link")).toContain("/llms.txt")
    const markdown = await fetch(`${base}/`, { headers: { Accept: "text/markdown" } })
    expect(markdown.headers.get("content-type")).toContain("text/markdown")
    expect(await markdown.text()).toContain("## Explore sources")
    const alternate = await fetch(`${base}/index.md`)
    expect(alternate.headers.get("x-robots-tag")).toContain("noindex")
    expect(await alternate.text()).toContain("Canonical: https://feedvoyage.com/")
    const head = await fetch(`${base}/`, { method: "HEAD", headers: { Accept: "text/markdown" } })
    expect(await head.text()).toBe("")
    expect(head.headers.get("content-type")).toContain("text/markdown")
  })

  it("publishes the card and real endpoint with matching tool capabilities", async () => {
    const response = await fetch(`${base}/.well-known/mcp/server-card.json`)
    const card = await json(response)
    expect(response.headers.get("access-control-allow-origin")).toBe("*")
    expect(card.transport.endpoint).toBe(`${site.origin}/mcp`)
    const initialized = await json(rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1.0" } }))
    expect(initialized.result.serverInfo).toEqual(card.serverInfo)
    const tools = await json(rpc("tools/list"))
    expect(tools.result.tools).toEqual(card.tools)
    const listing = await json(rpc("tools/call", { name: "list_sources", arguments: { query: "cnn", limit: 1 } }))
    expect(listing.result.structuredContent.sources[0].id).toBe("cnn")
    const page = await json(rpc("tools/call", { name: "read_page", arguments: { path: "/about" } }))
    expect(page.result.structuredContent.markdown).toContain("# About FeedVoyage")
    const resource = await json(rpc("resources/read", { uri: `${site.origin}/about` }))
    expect(resource.result.contents[0].text).toBe(page.result.structuredContent.markdown)
    const notification = await post({ jsonrpc: "2.0", method: "notifications/initialized" })
    expect(notification.status).toBe(202)
    expect(await notification.text()).toBe("")
  })

  it("rejects hostile origins, unsupported methods, invalid JSON and oversized input", async () => {
    expect((await post({ jsonrpc: "2.0", id: 1, method: "ping" }, { Origin: "https://evil.test" })).status).toBe(403)
    const method = await fetch(`${base}/mcp`)
    expect(method.status).toBe(405)
    expect(method.headers.get("allow")).toContain("POST")
    expect((await post({}, { "Content-Type": "text/plain" })).status).toBe(415)
    expect((await post({}, { Accept: "text/html" })).status).toBe(406)
    expect((await post({}, { "MCP-Protocol-Version": "unsupported" })).status).toBe(400)
    expect((await post({ data: "a".repeat(65536) })).status).toBe(413)
    const invalid = await fetch(`${base}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" }, body: "{" })
    expect(invalid.status).toBe(400)
    expect((await json(invalid)).error.code).toBe(-32700)
    expect((await post([])).status).toBe(400)
    expect((await json(rpc("unknown"))).error.code).toBe(-32601)
    const privatePage = await json(rpc("tools/call", { name: "read_page", arguments: { path: "/c/focus" } }))
    expect(privatePage.result.isError).toBe(true)
    expect((await json(rpc("resources/read", { uri: "file:///etc/passwd" }))).error.code).toBe(-32002)
  })
})
