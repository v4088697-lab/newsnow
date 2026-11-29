import { agentTools, markdownPath, sourceDirectory, validateAgentInput } from "@shared/agent-catalog"
import { site } from "@shared/site"
import { pageForPath, pageSchema } from "@shared/seo"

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
        execute: async (args) => {
          const input = validateAgentInput(tool.name, args)
          if (tool.name === "list_sources") return JSON.stringify({ sources: sourceDirectory(input.query as string | undefined, input.limit as number | undefined), note: "Source directory only; not live headlines or global rankings." })
          const path = input.path as string
          const response = await fetch(new URL(markdownPath(path), doc.location?.origin || site.origin), { credentials: "omit", signal: AbortSignal.timeout(15000) })
          if (!response.ok || !response.headers.get("content-type")?.includes("text/markdown")) throw new Error("Public Markdown document is unavailable")
          return JSON.stringify({ path, markdown: await response.text(), schema: pageSchema(pageForPath(path), doc.documentElement.dataset.siteOrigin || site.origin) })
        },
      }, { signal: controller.signal })
      registered.push(name)
    }
  } catch {
    // An unavailable experimental API must never interrupt ordinary reading.
    cleanup()
  }
  return cleanup
}
