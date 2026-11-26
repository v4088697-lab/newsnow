import { agentTools, executeAgentTool } from "@shared/agent-content"
import { site } from "@shared/site"

interface BrowserTool {
  name: string
  description: string
  inputSchema: object
  annotations: { readOnlyHint: boolean, untrustedContentHint: boolean }
  execute: (input: unknown) => Promise<string>
}

interface ModelContext {
  registerTool: (tool: BrowserTool, options?: { signal: AbortSignal }) => void | Promise<void>
  unregisterTool?: (name: string) => void
}

// The current API is document.modelContext. Some early browsers used navigator.
// No polyfill or synthetic modelContext is installed in unsupported browsers.
export async function registerBrowserTools(doc: Document, nav: Navigator) {
  const context = (doc as Document & { modelContext?: ModelContext }).modelContext
    ?? (nav as Navigator & { modelContext?: ModelContext }).modelContext
  if (typeof context?.registerTool !== "function") return () => {}
  const controller = new AbortController()
  const registered: string[] = []
  const cleanup = () => {
    controller.abort()
    for (const name of registered) context.unregisterTool?.(name)
  }
  try {
    for (const tool of agentTools) {
      const name = `feedvoyage_${tool.name}`
      await context.registerTool({
        name,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: { readOnlyHint: true, untrustedContentHint: false },
        execute: async input => JSON.stringify(executeAgentTool(tool.name, input, doc.documentElement.dataset.siteOrigin || site.origin)),
      }, { signal: controller.signal })
      registered.push(name)
    }
  } catch {
    // An unavailable experimental API must never interrupt ordinary reading.
    cleanup()
  }
  return cleanup
}
