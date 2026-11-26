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
