import { createError, defineEventHandler, getHeader, getRequestWebStream, sendNoContent, setHeader, setHeaders, setResponseStatus } from "h3"
import config from "#newsnow-site"
import { handleAgentRpc, isAgentProtocol } from "#/utils/agent-rpc"

export default defineEventHandler(async (event) => {
  setHeader(event, "Cache-Control", "no-store")
  const requestOrigin = getHeader(event, "Origin")
  if (requestOrigin && requestOrigin !== config.origin) throw createError({ statusCode: 403, message: "Origin not allowed" })
  if (requestOrigin) setHeaders(event, { "Access-Control-Allow-Origin": requestOrigin, "Vary": "Origin" })
  if (event.method === "OPTIONS") {
    setHeaders(event, { "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version", "Access-Control-Max-Age": "600" })
    return sendNoContent(event, 204)
  }
  if (event.method !== "POST") {
    setHeader(event, "Allow", "POST, OPTIONS")
    throw createError({ statusCode: 405, message: "Use POST for this stateless JSON MCP endpoint; SSE is not offered" })
  }
  const version = getHeader(event, "MCP-Protocol-Version")
  if (version && !isAgentProtocol(version)) throw createError({ statusCode: 400, message: "Unsupported MCP protocol version" })
  if (!getHeader(event, "Content-Type")?.toLowerCase().startsWith("application/json")) throw createError({ statusCode: 415, message: "Content-Type must be application/json" })
  const accept = getHeader(event, "Accept") ?? ""
  if (!accept.includes("application/json") || !accept.includes("text/event-stream")) throw createError({ statusCode: 406, message: "Accept must include application/json and text/event-stream" })
  const maxBytes = 65536
  if (Number(getHeader(event, "Content-Length")) > maxBytes) throw createError({ statusCode: 413, message: "Request too large" })
  const reader = getRequestWebStream(event)?.getReader()
  if (!reader) throw createError({ statusCode: 400, message: "Missing JSON body" })
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) {
        await reader.cancel()
        throw createError({ statusCode: 413, message: "Request too large" })
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  let message: unknown
  try {
    message = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes))
  } catch {
    setResponseStatus(event, 400)
    return { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }
  }
  const response = handleAgentRpc(message, config.origin)
  if (!response) return sendNoContent(event, 202)
  if ("error" in response && response.id === null) setResponseStatus(event, 400)
  return response
})
