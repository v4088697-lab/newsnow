import { agentCapabilities, agentInstructions, agentPaths, agentResources, agentServerInfo, agentTools, executeAgentTool, protocolVersion, renderMarkdown, serverCard } from "@shared/agent-content"
import { site } from "@shared/site"

const supportedVersions = [protocolVersion, "2025-06-18", "2025-03-26"]
export const isAgentProtocol = (version: string) => supportedVersions.includes(version)
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value)

export function handleAgentRpc(message: unknown, origin = site.origin) {
  const error = (id: unknown, code: number, text: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message: text } })
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string" || ("id" in message && typeof message.id !== "string" && typeof message.id !== "number") || (message.params !== undefined && !isObject(message.params))) return error(null, -32600, "Invalid JSON-RPC request")
  if (!("id" in message)) {
    // Only recognize protocol notifications. They never execute tool callbacks.
    if (["notifications/initialized", "notifications/cancelled"].includes(message.method)) return undefined
    return error(null, -32600, "Unsupported notification")
  }
  const params = (message.params ?? {}) as Record<string, unknown>
  const result = (value: unknown) => ({ jsonrpc: "2.0", id: message.id, result: value })
  switch (message.method) {
    case "initialize":
      if (typeof params.protocolVersion !== "string" || !isObject(params.capabilities) || !isObject(params.clientInfo) || typeof params.clientInfo.name !== "string" || typeof params.clientInfo.version !== "string") return error(message.id, -32602, "Invalid initialization parameters")
      return result({ protocolVersion: isAgentProtocol(params.protocolVersion) ? params.protocolVersion : protocolVersion, serverInfo: agentServerInfo, capabilities: agentCapabilities, instructions: agentInstructions })
    case "ping": return result({})
    case "tools/list": return result({ tools: agentTools })
    case "tools/call": {
      if (!agentTools.some(tool => tool.name === params.name)) return error(message.id, -32602, "Unknown tool")
      try {
        const data = executeAgentTool(params.name as string, params.arguments ?? {}, origin)
        return result({ content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data, isError: false })
      } catch (e) {
        return result({ content: [{ type: "text", text: e instanceof Error ? e.message : "Invalid arguments" }], isError: true })
      }
    }
    case "resources/list": return result({ resources: [...agentResources(origin), { uri: "mcp://server-card.json", name: "server-card", mimeType: "application/json" }] })
    case "resources/read": {
      if (params.uri === "mcp://server-card.json") return result({ contents: [{ uri: params.uri, mimeType: "application/json", text: JSON.stringify(serverCard(origin)) }] })
      const path = agentPaths.find(path => params.uri === `${origin}${path}`)
      return path ? result({ contents: [{ uri: params.uri, mimeType: "text/markdown", text: renderMarkdown(path, origin) }] }) : error(message.id, -32002, "Unknown public resource")
    }
    default: return error(message.id, -32601, "Method not found")
  }
}
