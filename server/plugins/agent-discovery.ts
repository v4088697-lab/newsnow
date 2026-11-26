import { defineNitroPlugin } from "nitropack/runtime"
import discovery from "../handlers/agent-discovery"

export default defineNitroPlugin((nitroApp) => {
  // Nitro prepends its static handler ahead of scanned middleware. Negotiation
  // must run before it, while HTML and hashed assets keep Nitro's compression.
  nitroApp.h3App.stack.unshift({ route: "/", handler: discovery })
})
