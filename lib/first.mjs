// Installing the plugin installs the client too: its listing says so, and
// magpie shows nothing to press once a plugin is in. Once only, right after
// the plugin was added. An update of the plugin, a later start of magpie, or a
// client the reader removed since never brings it (back) by itself: from then
// on it is the page's button.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = fileURLToPath(new URL("..", import.meta.url))
const NAME = "@aihubmix/magpie-cloud"
// long enough for magpie to start its plugin host again on the way (another
// plugin installed meanwhile does that), which begins the download anew
const FRESH_MS = 10 * 60_000

// When magpie added this plugin, from its own entry in the list magpie keeps
// two folders above node_modules. An update leaves it as it was. NaN when it
// isn't known: a plugin run from a folder, or a magpie that doesn't write it
export async function addedAt(home = HERE) {
  try {
    const list = JSON.parse(await fs.promises.readFile(path.resolve(home, "../../../../plugins.json"), "utf8"))
    const own = list.plugins.find((p) => p.spec === NAME || p.spec.startsWith(NAME + "@"))
    return Date.parse(own.addedAt)
  } catch { return NaN }
}

export async function firstInstall(client, { home = HERE, now = Date.now } = {}) {
  const age = now() - (await addedAt(home))
  if (!(age > -60_000 && age < FRESH_MS)) return false
  // settled once it went through or the reader cancelled it. A failure isn't:
  // the page says what went wrong, with Try again
  const mark = path.join(home, ".settled")
  if (await fs.promises.access(mark).then(() => true, () => false)) return false
  const settle = () => fs.promises.writeFile(mark, "").catch(() => {})
  if ((await client.state()).installed) { await settle(); return false }
  await client.install((end) => (end === "failed" ? null : settle()))
  return true
}
