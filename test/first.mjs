// The client coming with the plugin: once, when the plugin was just added
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { createClient } from "../lib/client.mjs"
import { firstInstall, settle } from "../lib/first.mjs"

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
async function go(home, { at = T, installed = null, end, supported = true, port } = {}) {
  let asked = 0
  const c = { supported, state: async () => { asked += supported ? 0 : 1; return { installed } }, install: async () => { asked++; if (end) await settle(end, home) } }
  await firstInstall(c, { home, port, now: () => at })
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
{ // an update of the plugin puts a new folder in the old one's place
  const home = magpie(own(added))
  assert.equal(await go(home, { end: "cancelled" }), 1)
  fs.rmSync(home, { recursive: true })
  fs.mkdirSync(home, { recursive: true })
  assert.equal(await go(home, { at: T + 60_000 }), 0, "updated right after")
  // removed and added again is a first time again
  const list = path.resolve(home, "../../../../plugins.json")
  fs.writeFileSync(list, JSON.stringify({ plugins: own("2026-12-28T10:02:00Z") }))
  assert.equal(await go(home, { at: T + 130_000 }), 1, "added again")
}
{ // a magpie command's own short-lived host is handed a free port, which the
  // reader's list doesn't have: the install is left to the app's host
  assert.equal(await go(magpie(own(added)), { port: 49152 }), 0, "a command's host")
  assert.equal(await go(magpie(own(added)), { port: 3521 }), 1, "the page's own port")
  const [other, mine] = own(added)
  assert.equal(await go(magpie([other, { ...mine, options: { port: 4000 } }]), { port: 4000 }), 1, "a port the reader set")
}
assert.equal(await go(magpie(own(added)), { supported: false }), 0, "no client for this system: nothing is even asked")

{ // the real client: cancelled from the page, by no hand of firstInstall's
  const home = magpie(own(added))
  const never = (_u, { signal }) => new Promise((_, no) => { signal.throwIfAborted(); signal.addEventListener("abort", () => no(signal.reason)) })
  let told
  const ended = new Promise((r) => { told = r })
  const c = createClient({ platform: "win32", geo: null, fetchImpl: never, onEnd: async (how) => { await settle(how, home); told(how) } })
  await c.install()
  c.cancel()
  assert.equal(await ended, "cancelled")
  assert.equal(await go(home), 0, "cancelled from the page")
}
fs.rmSync(box, { recursive: true, force: true })
console.log("first: passed")
