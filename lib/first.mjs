// Installing the plugin installs the client too: its listing says so, and
// magpie shows nothing to press once a plugin is in. Once only, right after
// the plugin was added. An update of the plugin, a later start of magpie, or a
// client the reader removed since never brings it (back) by itself: from then
// on it is the page's button.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { DEFAULT_PORT } from "./server.mjs"

const HERE = fileURLToPath(new URL("..", import.meta.url))
const NAME = "@aihubmix/magpie-cloud"
// long enough for magpie to start its plugin host again on the way (another
// plugin installed meanwhile does that), which begins the download anew
const FRESH_MS = 10 * 60_000

// magpie's plugins folder, which holds node_modules; its list is beside it.
// The mark is kept there: an update of the plugin replaces the plugin's own
const pluginsOf = (home) => path.resolve(home, "../../..")
const markOf = (home) => path.join(pluginsOf(home), ".aihubmix-cloud-settled")

// This plugin's own entry in that list: when it was added, which an update
// leaves as it was, and the port the reader set, if any. at is NaN when it
// isn't known: a plugin run from a folder, or a magpie that doesn't write it
export async function entry(home = HERE) {
  try {
    const list = JSON.parse(await fs.promises.readFile(path.join(pluginsOf(home), "../plugins.json"), "utf8"))
    const own = list.plugins.find((p) => p.spec === NAME || p.spec.startsWith(NAME + "@"))
    return { at: Date.parse(own.addedAt), port: Number(own.options?.port) || DEFAULT_PORT }
  } catch { return { at: NaN, port: DEFAULT_PORT } }
}

// An install that went through, or that the reader cancelled, from the page
// or not, settles it for this time the plugin was added. A failure doesn't:
// the page says what went wrong, with Try again
export async function settle(how, home = HERE) {
  if (how === "failed") return
  const { at } = await entry(home)
  if (!Number.isNaN(at)) await fs.promises.writeFile(markOf(home), String(at)).catch(() => {})
}

// port: the one magpie handed the plugin. A magpie command (magpie plugin add)
// has a host of its own for as long as it runs, and hands it a free port: an
// install there would be cut short, or run beside the app's host's
export async function firstInstall(client, { home = HERE, port, now = Date.now } = {}) {
  if (!client.supported) return false
  const own = await entry(home), age = now() - own.at
  if (!(age > -60_000 && age < FRESH_MS)) return false
  if (port && port !== own.port) return false
  if ((await fs.promises.readFile(markOf(home), "utf8").catch(() => "")) === String(own.at)) return false
  if ((await client.state()).installed) { await settle("done", home); return false }
  await client.install()
  return true
}
