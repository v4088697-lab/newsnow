import { indexablePaths } from "./seo"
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

export function sourceDirectory(query = "", limit = 30) {
  const search = query.toLocaleLowerCase("en")
  return Object.entries(sources)
    .filter(([id, source]) => !source.redirect && !source.disable && /^https?:\/\//.test(source.home ?? "") && `${id} ${source.name} ${source.title ?? ""} ${source.desc ?? ""}`.toLocaleLowerCase("en").includes(search))
    .slice(0, limit)
    .map(([id, source]) => ({ id, name: source.name, url: source.home, scope: source.title ? translate("en", source.title) : "", description: source.desc ?? "" }))
}

export function markdownPath(path: string) {
  return path === "/" ? "/index.md" : `${path}.md`
}

export function validateAgentInput(name: string, args: unknown) {
  if (!args || typeof args !== "object" || Array.isArray(args)) throw new Error("Arguments must be an object")
  const input = args as Record<string, unknown>
  if (name === "list_sources") {
    if (Object.keys(input).some(key => !["query", "limit"].includes(key))) throw new Error("Unknown argument")
    if (input.query !== undefined && (typeof input.query !== "string" || input.query.length > 120)) throw new Error("query must be a string of at most 120 characters")
    if (input.limit !== undefined && (typeof input.limit !== "number" || !Number.isInteger(input.limit) || input.limit < 1 || input.limit > 100)) throw new Error("limit must be an integer from 1 to 100")
  } else if (name === "read_page") {
    if (Object.keys(input).some(key => key !== "path") || typeof input.path !== "string" || !agentPaths.includes(input.path)) throw new Error("path must be a listed public page")
  } else {
    throw new Error("Unknown tool")
  }
  return input
}
