// The installer against a feed of its own, in a folder of its own: nothing
// real is downloaded, and the real Applications folder is never touched.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { createClient, FEEDS, parseFeed, pickFile } from "../lib/client.mjs"
import { createServer, listen } from "../lib/server.mjs"

const box = fs.mkdtempSync(path.join(os.tmpdir(), "mp-test-"))
const sha = (b) => createHash("sha512").update(b).digest("base64")
const feedText = (name, sum, size) => `version: 1.2.3\nfiles:\n  - url: ${name}-x64-mac.zip\n    sha512: ${sum}\n    size: ${size}\n  - url: ${name}-arm64-mac.zip\n    sha512: ${sum}\n    size: ${size}\npath: x\nsha512: ${sum}\n`

const real = parseFeed("version: 0.1.25\nfiles:\n  - url: A-0.1.25-x64-mac.zip\n    sha512: aa==\n    size: 1\n  - url: A-0.1.25-arm64-mac.zip\n    sha512: bb==\n    size: 2\npath: A\n")
assert.equal(pickFile(real.files, "darwin", true).sha512, "bb==")
assert.equal(pickFile(real.files, "darwin", false).sha512, "aa==")
assert.throws(() => parseFeed("version: 1\nfiles:\n  - url: ../../evil-arm64-mac.zip\n    sha512: x\n    size: 1\n"), /feed/)

let zip = Buffer.from("not a zip"), sum = sha(zip), slow = false, cuts = 0, dead = false
const ranges = []
const web = http.createServer((q, r) => {
  if (q.url.endsWith(".yml")) return r.end(feedText("App", sum, zip.length))
  if (slow) { r.writeHead(200); r.write(zip.subarray(0, 4)); return }
  if (dead) return r.destroy()
  const from = Number(/bytes=(\d+)-/.exec(q.headers.range || "")?.[1] || 0)
  ranges.push(from)
  r.writeHead(from ? 206 : 200, { "content-length": zip.length - from })
  if (cuts-- > 0) { r.write(zip.subarray(from, from + 1000)); return setTimeout(() => r.destroy(), 40) }
  r.end(zip.subarray(from))
})
await new Promise((r) => web.listen(0, "127.0.0.1", r))
const feed = `http://127.0.0.1:${web.address().port}/`
const make = (n) => { const dir = path.join(box, n); fs.mkdirSync(dir); return { dir, c: createClient({ platform: "darwin", feeds: [feed], geo: null, apps: [dir], reveal: true, retryMs: 5 }) } }
const until = async (c, ...phases) => { for (let i = 0; i < 200; i++) { const s = await c.state(); if (phases.includes(s.job.phase)) return s; await new Promise((r) => setTimeout(r, 25)) } throw new Error("never " + phases) }
const quiet = console.error
console.error = () => {}

if (process.platform === "darwin") {
  { // a file that isn't the feed's
    const { c, dir } = make("sum"); sum = sha("else")
    await c.install()
    assert.equal((await until(c, "failed")).job.error, "checksum")
    assert.deepEqual(fs.readdirSync(dir), [])
  }
  { // the feed's own file, but an app our team didn't sign
    const app = path.join(box, "AIHubMix Cloud.app")
    fs.mkdirSync(path.join(app, "Contents/MacOS"), { recursive: true })
    fs.writeFileSync(path.join(app, "Contents/Info.plist"), `<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>com.aihubmix.cloud.desktop</string><key>CFBundleExecutable</key><string>x</string></dict></plist>`)
    fs.copyFileSync("/usr/bin/true", path.join(app, "Contents/MacOS/x"))
    execFileSync("/usr/bin/codesign", ["--force", "-s", "-", app], { stdio: "ignore" })
    execFileSync("/usr/bin/ditto", ["-ck", "--keepParent", app, path.join(box, "a.zip")])
    zip = fs.readFileSync(path.join(box, "a.zip")); sum = sha(zip)
    const { c, dir } = make("sign")
    await c.install()
    assert.equal((await until(c, "failed")).job.error, "signature")
    assert.deepEqual(fs.readdirSync(dir), [])
  }
  { // cut off twice: taken up where it was, and whole at the end (its check is
    // passed, so what stops it is the signature)
    cuts = 2; ranges.length = 0
    const { c } = make("resume")
    await c.install()
    assert.equal((await until(c, "failed")).job.error, "signature")
    assert.deepEqual(ranges, [0, 1000, 2000])
  }
  { // no way through at all
    dead = true
    const { c, dir } = make("dead")
    await c.install()
    assert.equal((await until(c, "failed")).job.error, "network")
    assert.deepEqual(fs.readdirSync(dir), [])
    dead = false
  }
  { // cancelled half way
    slow = true
    const { c, dir } = make("cancel")
    await c.install()
    await until(c, "downloading")
    c.cancel()
    await until(c, "idle")
    assert.deepEqual(fs.readdirSync(dir), [])
    slow = false
  }
  assert.deepEqual(fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith("aihubmix-magpie-")), [], "temporary files are gone")
}

{ // a feed that doesn't answer: the state comes without it, one request waits, and what it brings is there later
  let asked = 0, arrive
  const c = createClient({ platform: "win32", geo: null, fetchImpl: () => { asked++; return new Promise((r) => { arrive = r }) } })
  const from = Date.now()
  assert.equal((await c.state()).latest, null)
  assert.equal((await c.state()).latest, null)
  assert.ok(Date.now() - from < 5000, "the page isn't kept waiting")
  assert.equal(asked, 1)
  arrive(new Response("version: 1.2.3\nfiles:\n  - url: App-x64.exe\n    sha512: aa==\n    size: 7\n"))
  await new Promise((r) => setTimeout(r, 20))
  assert.deepEqual((await c.state()).latest, { version: "1.2.3", size: 7 })
}

{ // the feeds: the one mainland China reaches is asked first, and the other only when it fails
  const yml = "version: 1.2.3\nfiles:\n  - url: App-x64.exe\n    sha512: aa==\n    size: 7\n"
  const said = async (answer) => {
    const asked = []
    const c = createClient({ platform: "win32", feedMs: 40, geo: null, fetchImpl: (u, { signal }) => { asked.push(new URL(u).host); return answer(new URL(u).host, signal) } })
    await c.state(); await new Promise((r) => setTimeout(r, 120))
    return { asked, state: await c.state() }
  }
  const [near, far] = FEEDS.map((f) => new URL(f).host)
  assert.deepEqual([near, far], ["updates.cloud.inferera.com", "updates.cloud.aihubmix.com"])
  const fine = await said(async () => new Response(yml))
  assert.deepEqual(fine.asked, [near])
  // refused, an error page, not a feed, and one that never answers
  const hang = (signal) => new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason)))
  for (const broken of [async () => { throw new Error("reset") }, async () => new Response("", { status: 503 }), async () => new Response("<html>"), (h, signal) => hang(signal)]) {
    const r = await said((h, signal) => (h === near ? broken(h, signal) : Promise.resolve(new Response(yml))))
    assert.deepEqual(r.asked, [near, far])
    assert.equal(r.state.latest.version, "1.2.3")
  }
}

{ // the links the reader sees: aihubmix.com, but where its page isn't sent on to
  const moved = () => new Response(null, { status: 302, headers: { location: "https://aihubmix.com/cloud" } })
  for (const [answer, site] of [[moved, "aihubmix"], [() => new Response("<html>"), "inferera"], [() => { throw new Error("reset") }, "aihubmix"], [() => new Response("", { status: 503 }), "aihubmix"]]) {
    const asked = []
    const c = createClient({ platform: "win32", fetchImpl: async (u, o) => {
      if (u.endsWith(".yml")) return new Response("version: 1.2.3\nfiles:\n  - url: App-x64.exe\n    sha512: aa==\n    size: 7\n")
      asked.push(u); assert.equal(o.redirect, "manual"); return answer()
    } })
    assert.equal((await c.state()).installer, null) // not known yet, and not waited for
    await new Promise((r) => setTimeout(r, 20))
    const s = await c.state()
    assert.equal(s.site, site)
    assert.equal(s.installer, `https://updates.cloud.${site}.com/desktop/latest/AIHubMix-Cloud-latest-x64.exe`)
    assert.deepEqual(asked, ["https://inferera.com/cloud"]) // once, and never aihubmix.com
  }
}

{ // a download the first feed gives out on goes on from the other, where it was
  const body = Buffer.from("0123456789"), asked = []
  const c = createClient({
    platform: "win32", retryMs: 1, geo: null,
    fetchImpl: async (u, { headers } = {}) => {
      const at = new URL(u)
      if (at.pathname.endsWith(".yml")) return new Response(`version: 1.2.3\nfiles:\n  - url: App-x64.exe\n    sha512: ${sha(Buffer.from("else"))}\n    size: 10\n`)
      const from = Number(/bytes=(\d+)-/.exec(headers?.range || "")?.[1] || 0)
      asked.push(`${at.host.split(".")[2]} ${from}`)
      if (at.host.includes("inferera")) { if (from) throw new Error("reset"); return new Response(body.subarray(0, 4)) }
      return new Response(body.subarray(from), { status: 206 })
    },
  })
  await c.install()
  // all of it came; the sum, which isn't this file's, keeps the test from running it
  assert.equal((await until(c, "failed")).job.error, "checksum")
  assert.deepEqual(asked, ["inferera 0", "inferera 4", "aihubmix 4"])
}

{ // where there is no client (Linux) nothing is fetched or run, whoever asks:
  // the plugin just added does, without a page to say so
  const asked = [], ended = []
  const c = createClient({ platform: "linux", feeds: [feed], geo: null, onEnd: (how) => ended.push(how), fetchImpl: (u) => { asked.push(u); return fetch(u) } })
  await c.install()
  await new Promise((r) => setTimeout(r, 200))
  const s = await c.state()
  assert.equal(s.supported, false)
  assert.equal(s.job.phase, "idle")
  assert.deepEqual([asked, ended], [[], []])
}

if (process.platform !== "win32") { // an installer that can't be started, with no desktop to ask, is a failure the page shows,
  // not one taken for handed over
  const body = Buffer.from("not a program"), ended = []
  const c = createClient({ platform: "win32", geo: null, onEnd: (how) => ended.push(how), fetchImpl: async (u) => new Response(u.endsWith(".yml") ? `version: 1.2.3\nfiles:\n  - url: App-x64.exe\n    sha512: ${sha(body)}\n    size: ${body.length}\n` : body) })
  await c.install()
  assert.equal((await until(c, "failed", "handed")).job.phase, "failed")
  assert.deepEqual(ended, ["failed"])
}

if (process.platform !== "win32") { // on Windows it is the desktop that opens the installer, not
  // this process: what this one starts ends with magpie's plugin host
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "mp-win-")), log = path.join(root, "log")
  fs.writeFileSync(path.join(root, "explorer.exe"), `#!/bin/sh\necho "$#:$1" >> "${log}"\nexit 1\n`, { mode: 0o755 })
  const was = process.env.SystemRoot
  process.env.SystemRoot = root
  const body = Buffer.from("not a program"), ended = []
  const c = createClient({ platform: "win32", geo: null, onEnd: (how) => ended.push(how), fetchImpl: async (u) => new Response(u.endsWith(".yml") ? `version: 1.2.3\nfiles:\n  - url: App-x64.exe\n    sha512: ${sha(body)}\n    size: ${body.length}\n` : body) })
  await c.install()
  assert.equal((await until(c, "failed", "handed")).job.phase, "handed")
  for (let i = 0; i < 500 && !fs.existsSync(log); i++) await new Promise((r) => setTimeout(r, 20))
  const said = fs.readFileSync(log, "utf8").trim()
  assert.match(said, /^1:.*App-x64\.exe$/)
  assert.ok(fs.existsSync(said.slice(2)), "the installer is left for it")
  assert.deepEqual(ended, ["done"])
  if (was === undefined) delete process.env.SystemRoot; else process.env.SystemRoot = was
  fs.rmSync(path.dirname(said.slice(2)), { recursive: true, force: true })
  fs.rmSync(root, { recursive: true, force: true })
}

{ // who may call the service
  let called = 0
  const c = { state: async () => ({ ok: 1 }), install: async () => { called++ }, cancel() {}, open: async () => {} }
  const s = createServer(c), port = await listen(s, 0)
  const at = `http://127.0.0.1:${port}`
  const page = await fetch(at + "/"), html = await page.text()
  const token = /name="service" content="(\w+)"/.exec(html)[1]
  assert.equal(page.headers.get("access-control-allow-origin"), null)
  assert.match(page.headers.get("content-security-policy"), /frame-ancestors wails:/)
  assert.equal((await fetch(at + "/api/install", { method: "POST" })).status, 403)
  assert.equal((await fetch(at + "/api/install", { method: "POST", headers: { "x-token": "0".repeat(48) } })).status, 403)
  assert.equal((await fetch(at + "/api/install", { headers: { "x-token": token } })).status, 404)
  assert.equal(called, 0)
  const status = await new Promise((r) => http.get({ port, host: "127.0.0.1", path: "/", headers: { host: "evil.example" } }, (x) => { x.resume(); r(x.statusCode) }))
  assert.equal(status, 403)
  for (const p of ["/../package.json", "/%2e%2e/package.json", "/lib/client.mjs"]) assert.equal((await fetch(at + p)).status, 404)
  assert.equal((await fetch(at + "/api/install", { method: "POST", headers: { "x-token": token } })).status, 200)
  assert.equal(called, 1)
  s.closeAllConnections(); s.close()
}
console.error = quiet
web.closeAllConnections(); web.close()
fs.rmSync(box, { recursive: true, force: true })
console.log("client: passed")
