// What magpie's plugin host loads: it starts the page's local service, which
// installs and opens the desktop client. No provider, no hooks, no tools.
import { createClient } from "./lib/client.mjs"
import { createServer, DEFAULT_PORT, listen } from "./lib/server.mjs"

let started

export default {
  id: "aihubmix-token-plan",
  server: async (_input, options) => {
    started ||= listen(createServer(createClient()), Number(options?.port) || DEFAULT_PORT)
      .catch((e) => { started = null; console.error("[aihubmix] service:", e.message) })
    // a port still held is waited for in the background, not by magpie
    await Promise.race([started, new Promise((r) => setTimeout(r, 1000))])
    return {}
  },
}
