import { site } from "@shared/site"
import { describe, expect, it, vi } from "vitest"
import { registerBrowserTools } from "./agent-tools"

describe("browser agent tools", () => {
  const doc = (modelContext?: object) => ({ modelContext, documentElement: { dataset: {} } }) as unknown as Document
  const nav = (modelContext?: object) => ({ modelContext }) as unknown as Navigator

  it("does nothing in an unsupported browser", async () => {
    const document = doc()
    const cleanup = await registerBrowserTools(document, nav())
    cleanup()
    expect(document).not.toHaveProperty("modelContext.registerTool")
  })

  it("registers working read-only tools on the current document API", async () => {
    const registerTool = vi.fn()
    const unregisterTool = vi.fn()
    const oldRegister = vi.fn()
    const cleanup = await registerBrowserTools(doc({ registerTool, unregisterTool }), nav({ registerTool: oldRegister }))
    expect(registerTool).toHaveBeenCalledTimes(2)
    expect(oldRegister).not.toHaveBeenCalled()
    const tool = registerTool.mock.calls[0][0]
    expect(tool).toMatchObject({ name: "feedvoyage_list_sources", inputSchema: { type: "object" }, annotations: { readOnlyHint: true } })
    expect(JSON.parse(await tool.execute({ query: "cnn", limit: 1 })).sources[0].id).toBe("cnn")
    await expect(registerTool.mock.calls[1][0].execute({ path: "/c/focus" })).rejects.toThrow()
    const signal = registerTool.mock.calls[0][1].signal
    cleanup()
    expect(signal.aborted).toBe(true)
    expect(unregisterTool).toHaveBeenCalledTimes(2)
  })

  it("supports the legacy navigator location and handles rejected registration", async () => {
    const legacy = vi.fn()
    await registerBrowserTools(doc(), nav({ registerTool: legacy }))
    expect(legacy).toHaveBeenCalledTimes(2)
    const unavailable = vi.fn().mockRejectedValue(new Error("Origin trial unavailable"))
    await expect(registerBrowserTools(doc({ registerTool: unavailable }), nav())).resolves.toBeTypeOf("function")
  })
})

describe("public browser agent tools", () => {
  it("lets the browser tool read article Markdown without bundling the article library", async () => {
    const registered: Record<string, any> = {}
    const fetcher = vi.fn().mockResolvedValue(new Response("# An article\n\nPublic text.", { headers: { "content-type": "text/markdown; charset=utf-8" } }))
    vi.stubGlobal("fetch", fetcher)
    try {
      const doc = { location: { origin: "https://reader.test" }, documentElement: { dataset: { siteOrigin: site.origin } }, modelContext: { registerTool: (tool: any) => {
        registered[tool.name] = tool
      } } } as unknown as Document
      const cleanup = await registerBrowserTools(doc, {} as Navigator)
      const result = JSON.parse(await registered.feedvoyage_read_page.execute({ path: "/blog/your-first-reading-session" }))
      expect(result.markdown).toContain("Public text.")
      expect(fetcher.mock.calls[0][0].href).toBe("https://reader.test/blog/your-first-reading-session.md")
      await expect(registered.feedvoyage_read_page.execute({ path: "/api/me/sync" })).rejects.toThrow()
      expect(fetcher).toHaveBeenCalledTimes(1)
      cleanup()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
