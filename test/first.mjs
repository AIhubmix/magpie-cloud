// The client coming with the plugin: once, when the plugin was just added
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { firstInstall } from "../lib/first.mjs"

const box = fs.mkdtempSync(path.join(os.tmpdir(), "mp-first-"))
let n = 0
// a magpie folder as magpie lays it out; list: what its plugins.json says
function magpie(list) {
  const top = path.join(box, String(n++)), home = path.join(top, "plugins/node_modules/@aihubmix/magpie-cloud/")
  fs.mkdirSync(home, { recursive: true })
  if (list !== undefined) fs.writeFileSync(path.join(top, "plugins.json"), typeof list === "string" ? list : JSON.stringify({ plugins: list }))
  return home
}
const T = Date.parse("2026-12-28T10:00:00Z")
const own = (addedAt, spec = "@aihubmix/magpie-cloud@latest") => [{ spec: "@else/x@latest", addedAt: new Date(T).toISOString() }, { spec, addedAt }]
async function go(home, { at = T, installed = null, end } = {}) {
  let asked = 0
  const c = { state: async () => ({ installed }), install: async (ended) => { asked++; if (end) await ended(end) } }
  await firstInstall(c, { home, now: () => at })
  return asked
}
const added = "2026-12-28T09:59:50.123456Z"

assert.equal(await go(magpie(own(added))), 1, "just added")
assert.equal(await go(magpie(own(added, "@aihubmix/magpie-cloud"))), 1, "without a version")
assert.equal(await go(magpie(own("2026-12-27T10:00:00Z"))), 0, "added before: an update, or another start")
assert.equal(await go(magpie(own(undefined))), 0, "a magpie that doesn't say when")
assert.equal(await go(magpie([{ spec: "@aihubmix/magpie-cloud-x@latest", addedAt: added }])), 0, "another plugin's entry")
assert.equal(await go(magpie()), 0, "no list: run from a folder")
assert.equal(await go(magpie("{")), 0, "a list that can't be read")

for (const [end, again] of [["done", 0], ["cancelled", 0], ["failed", 1], [undefined, 1]]) {
  const home = magpie(own(added))
  assert.equal(await go(home, { end }), 1)
  assert.equal(await go(home, { at: T + 60_000 }), again, `a host started again after: ${end || "cut short"}`)
}
{ // there already: left alone, and not brought back when it is removed
  const home = magpie(own(added))
  assert.equal(await go(home, { installed: { version: "1" } }), 0)
  assert.equal(await go(home), 0)
}
fs.rmSync(box, { recursive: true, force: true })
console.log("first: passed")
