// What magpie's plugin host loads: it starts the page's local service, which
// installs and opens the desktop client, and once, when the plugin was just
// added, installs it right away. No provider, no hooks, no tools.
import { createClient } from "./lib/client.mjs"
import { firstInstall, settle } from "./lib/first.mjs"
import { createServer, DEFAULT_PORT, listen } from "./lib/server.mjs"

let started

async function serve(port) {
  const client = createClient({ onEnd: settle })
  await listen(createServer(client), port || DEFAULT_PORT)
  // the port is ours: a host before this one is gone, and its install with it
  firstInstall(client, { port }).catch((e) => console.error("[aihubmix] first install:", e.message))
}

export default {
  id: "aihubmix-token-plan",
  server: async (_input, options) => {
    started ||= serve(Number(options?.port) || 0)
      .catch((e) => { started = null; console.error("[aihubmix] service:", e.message) })
    // a port still held is waited for in the background, not by magpie
    await Promise.race([started, new Promise((r) => setTimeout(r, 1000))])
    return {}
  },
}
