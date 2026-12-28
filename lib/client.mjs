// The desktop client on this computer: whether it is installed, installing it
// from AIHubMix's own update feeds, and opening it. Nothing is downloaded or
// run but by install(): the page's button, or the plugin just added (first.mjs).
//
// macOS: the zip's sha512 is the feed's, the app inside is signed by our
// team under our bundle id and passes Gatekeeper; only then is it put in
// Applications. Windows: the installer's sha512 is the feed's, then its own
// window takes over (where to install, and it opens the client when done).
import { execFile, spawn } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { promisify } from "node:util"

const run = promisify(execFile)

// One folder under two names. Mainland China can't reach aihubmix.com, and a
// try at it there can cut off what does work for some minutes, so the name
// that opens everywhere goes first. Not picked by language: that says little
// about the network.
export const FEEDS = ["https://updates.cloud.inferera.com/desktop/latest/", "https://updates.cloud.aihubmix.com/desktop/latest/"]
// Which name a link the reader sees should have: this page answers in mainland
// China, and sends everyone else to aihubmix.com. So aihubmix.com is shown
// wherever it opens, and isn't tried to find out.
const GEO = "https://inferera.com/cloud"
const APP = "AIHubMix Cloud.app"
const EXE = "AIHubMix Cloud.exe"
const BUNDLE = "com.aihubmix.cloud.desktop"
const TEAM = "YM77FWX6ZT"
const MIN_MACOS = 13
const STALL_MS = 30_000
const FEED_MS = 10_000
const PEEK_MS = 300
const RETRIES = 4
const TMP = "aihubmix-magpie-"

const fail = (code, cause) => Object.assign(new Error(code), { code, cause })
const exists = (p) => fs.promises.access(p).then(() => true, () => false)

// electron-builder's feed: version, and each file's url, sha512 and size
export function parseFeed(text) {
  const version = /^version:\s*([\w.-]+)\s*$/m.exec(text)?.[1]
  const files = [...text.matchAll(/-\s+url:\s*(\S+)\s+sha512:\s*(\S+)\s+size:\s*(\d+)/g)]
    .map(([, name, sha512, size]) => ({ name, sha512, size: Number(size) }))
    .filter((f) => /^[\w.-]+$/.test(f.name))
  if (!version || !files.length) throw fail("feed")
  return { version, files }
}

// The installers' fixed names, for the browser
export const installerName = (platform, arm) => `AIHubMix-Cloud-latest-${platform === "win32" ? "x64.exe" : arm ? "arm64.dmg" : "x64.dmg"}`

export const pickFile = (files, platform, arm) =>
  files.find((f) => (platform === "win32" ? /-x64\.exe$/ : arm ? /-arm64-mac\.zip$/ : /-x64-mac\.zip$/).test(f.name))

// apps: the folders the client may be in, the first that can be written is
// where it goes. reveal: show it in Finder rather than open it (the preview).
// onEnd is told how each install went: "done", "cancelled" or "failed".
export function createClient({ platform = process.platform, feeds = FEEDS, feedMs = FEED_MS, geo = GEO, apps, reveal = false, retryMs = 1000, fetchImpl = fetch, onEnd = () => {} } = {}) {
  apps ||= ["/Applications", path.join(os.homedir(), "Applications")]
  let job = { phase: "idle" }
  let abort = null
  let latest = null

  let arm
  const armMac = () => (arm ||= isArm())
  async function isArm() {
    if (process.arch === "arm64") return true
    // an x64 Bun under Rosetta is on an Apple silicon Mac all the same
    return run("/usr/sbin/sysctl", ["-n", "hw.optional.arm64"]).then((r) => r.stdout.trim() === "1", () => false)
  }

  async function macApp() {
    for (const dir of apps) {
      const at = path.join(dir, APP)
      if (!(await exists(path.join(at, "Contents/Info.plist")))) continue
      const version = await run("/usr/bin/defaults", ["read", path.join(at, "Contents/Info"), "CFBundleShortVersionString"]).then((r) => r.stdout.trim(), () => "")
      return { at, version }
    }
    return null
  }

  async function winApp() {
    const dirs = [path.join(process.env.LOCALAPPDATA || "", "Programs", "aihubmix-cloud")]
    // the installer lets the reader choose the folder, and writes it here
    const reg = await run("reg", ["query", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall", "/s", "/f", "AIHubMix Cloud", "/d"], { windowsHide: true }).then((r) => r.stdout, () => "")
    for (const m of reg.matchAll(/(?:DisplayIcon|InstallLocation)\s+REG_SZ\s+"?([^"\r\n]+)/g)) dirs.push(/\.exe/i.test(m[1]) ? path.dirname(m[1]) : m[1].trim())
    for (const dir of dirs) if (await exists(path.join(dir, EXE))) return { at: path.join(dir, EXE), version: "" }
    return null
  }

  const installed = () => (platform === "darwin" ? macApp() : platform === "win32" ? winApp() : Promise.resolve(null))

  async function look(signal) {
    if (latest && Date.now() - latest.at < 10 * 60_000) return latest
    let why
    for (const feed of feeds) {
      try {
        const late = AbortSignal.timeout(feedMs)
        const r = await fetchImpl(feed + (platform === "win32" ? "latest.yml" : "latest-mac.yml"), { signal: signal ? AbortSignal.any([signal, late]) : late, cache: "no-store" })
        if (!r.ok) throw new Error("HTTP " + r.status)
        const { version, files } = parseFeed(await r.text())
        const file = pickFile(files, platform, platform === "darwin" && (await armMac()))
        if (!file) throw fail("feed")
        latest = { at: Date.now(), version, file, feed }
        return latest
      } catch (e) {
        if (signal?.aborted) throw fail("cancelled")
        why = e.code === "feed" ? e : fail("network", e)
      }
    }
    throw why
  }

  // For the page's note, which can do without it: a feed that is slow, or out
  // of reach, doesn't hold the page back. It goes on, for a later call to find
  let looking = null
  function peek() {
    looking ||= look().catch(() => null).finally(() => { looking = null })
    return Promise.race([looking, new Promise((r) => setTimeout(r, PEEK_MS, null))])
  }

  // "aihubmix" or "inferera"; null until it is known, which nothing waits for.
  // Kept a while, and less when nobody answered
  let site = null, siteUntil = 0, asking = false
  function where() {
    if (!geo || asking || Date.now() < siteUntil) return site
    asking = true
    fetchImpl(geo, { redirect: "manual", signal: AbortSignal.timeout(feedMs), cache: "no-store" }).then((r) => {
      r.body?.cancel().catch(() => {})
      if (r.status !== 200 && !(r.status >= 300 && r.status < 400)) throw new Error("HTTP " + r.status)
      site = r.status === 200 ? "inferera" : "aihubmix"
      siteUntil = Date.now() + 10 * 60_000
    }).catch(() => {
      site ||= "aihubmix"
      siteUntil = Date.now() + 30_000
    }).finally(() => { asking = false })
    return site
  }

  // A connection that drops or says nothing for a while is taken up again
  // where it was; it is given up after a few that brought nothing. After two
  // of those the other feed is tried: its files are the same
  async function download(file, feed, to, signal) {
    const out = await fs.promises.open(to, "wx", 0o600)
    let hash = createHash("sha512")
    try {
      for (let idle = 0; job.got < file.size;) {
        const before = job.got, stall = new AbortController()
        let timer
        const alive = () => { clearTimeout(timer); timer = setTimeout(() => stall.abort(), STALL_MS) }
        try {
          alive()
          const r = await fetchImpl(feed + file.name, { headers: before ? { range: `bytes=${before}-` } : {}, signal: AbortSignal.any([signal, stall.signal]) })
          if (!r.ok || !r.body) throw new Error("HTTP " + r.status)
          if (before && r.status !== 206) { // no ranges here: from the start
            await out.truncate(0)
            hash = createHash("sha512")
            job.got = 0
          }
          for await (const chunk of r.body) {
            alive()
            if (job.got + chunk.length > file.size) throw fail("checksum")
            await out.write(chunk, 0, chunk.length, job.got)
            hash.update(chunk)
            job.got += chunk.length
          }
          if (job.got < file.size) throw new Error("cut short")
        } catch (e) {
          if (signal.aborted) throw fail("cancelled")
          if (e.code === "ENOSPC") throw fail("space", e)
          if (e.code === "checksum") throw e
          idle = job.got > before ? 1 : idle + 1
          if (idle % 2 === 0) feed = feeds[(feeds.indexOf(feed) + 1) % feeds.length]
          if (idle > RETRIES) throw fail("network", e)
          await new Promise((r) => setTimeout(r, retryMs * idle))
          if (signal.aborted) throw fail("cancelled")
        } finally { clearTimeout(timer) }
      }
    } finally { await out.close() }
    if (hash.digest("base64") !== file.sha512) throw fail("checksum")
  }

  async function installMac(zip, tmp) {
    const box = path.join(tmp, "app")
    await run("/usr/bin/ditto", ["-xk", zip, box]).catch((e) => { throw fail("space", e) })
    const app = path.join(box, APP)
    try {
      await run("/usr/bin/codesign", ["--verify", "--deep", "--strict", "-R", `=anchor apple generic and identifier "${BUNDLE}" and certificate leaf[subject.OU] = "${TEAM}"`, app])
      await run("/usr/sbin/spctl", ["-a", "-t", "exec", app])
    } catch (e) { throw fail("signature", e) }
    job.phase = "installing"
    let why
    for (const dir of apps) {
      const at = path.join(dir, APP), part = path.join(dir, `.${APP}.${process.pid}.part`)
      try {
        await fs.promises.mkdir(dir, { recursive: true })
        // a copy that magpie's plugin host was stopped in the middle of
        for (const f of await fs.promises.readdir(dir)) if (f.startsWith(`.${APP}.`) && f.endsWith(".part")) await fs.promises.rm(path.join(dir, f), { recursive: true, force: true }).catch(() => {})
        await run("/usr/bin/ditto", [app, part])
        // whole or not at all; an app that came meanwhile is left as it is
        if (!(await exists(at))) await fs.promises.rename(part, at)
        return at
      } catch (e) { why = e } finally { await fs.promises.rm(part, { recursive: true, force: true }).catch(() => {}) }
    }
    throw fail("permission", why)
  }

  // resolves once it has started, and fails when it can't be
  const start = (exe, args) => new Promise((resolve, reject) => {
    const p = spawn(exe, args, { detached: true, stdio: "ignore" })
    p.once("error", reject)
    p.once("spawn", () => { p.unref(); resolve() })
  })

  // On Windows magpie ends all that its plugin host started when the host
  // stops, as adding any plugin makes it do. So the desktop is asked to open
  // it (explorer hands it to the one that is running), and it stays. What
  // becomes of it there isn't told: the page goes on offering the button
  async function open(at) {
    if (platform === "darwin") return void (await run("/usr/bin/open", reveal ? ["-R", at] : [at]))
    await fs.promises.access(at)
    await start(path.join(process.env.SystemRoot || "C:\\Windows", "explorer.exe"), [at]).catch(() => start(at, []))
  }

  async function work(signal) {
    // an install cut short (magpie quit) leaves its folder: it goes now
    for (const f of await fs.promises.readdir(os.tmpdir()).catch(() => [])) if (f.startsWith(TMP)) await fs.promises.rm(path.join(os.tmpdir(), f), { recursive: true, force: true }).catch(() => {})
    if (platform === "darwin") {
      const v = await run("/usr/bin/sw_vers", ["-productVersion"]).then((r) => parseInt(r.stdout, 10), () => MIN_MACOS)
      if (v < MIN_MACOS) throw fail("system")
    }
    const { version, file, feed } = await look(signal).catch((e) => { throw signal.aborted ? fail("cancelled") : e })
    job = { phase: "downloading", got: 0, total: file.size, version }
    const tmp = await fs.promises.mkdtemp(path.join(os.tmpdir(), TMP))
    let keep = false
    try {
      const to = path.join(tmp, file.name)
      await download(file, feed, to, signal)
      if (signal.aborted) throw fail("cancelled")
      abort = null // past here it is quick, and is left to finish
      job.phase = "verifying"
      if (platform === "darwin") {
        const at = await installMac(to, tmp)
        job = { phase: "done", version }
        await open(at).catch(() => {})
      } else {
        await open(to)
        keep = true // the installer is running from it
        job = { phase: "handed", version }
      }
    } finally {
      if (!keep) await fs.promises.rm(tmp, { recursive: true, force: true }).catch(() => {})
    }
  }

  const supported = platform === "darwin" || (platform === "win32" && process.arch !== "ia32")
  const busy = () => ["checking", "downloading", "verifying", "installing"].includes(job.phase)

  return {
    supported,
    async state() {
      const have = busy() ? null : await installed()
      if (have && job.phase === "handed") job = { phase: "idle" }
      let next = null
      if (supported && !have && !busy()) next = await peek()
      const site = where()
      const installer = supported && site ? `https://updates.cloud.${site}.com/desktop/latest/${installerName(platform, platform === "darwin" && (await armMac()))}` : null
      return { platform, supported, installed: have && { version: have.version }, latest: next && { version: next.version, size: next.file.size }, site, installer, job: { ...job } }
    },
    async install() {
      if (!supported || busy() || (await installed()) || busy()) return
      job = { phase: "checking" }
      abort = new AbortController()
      work(abort.signal).then(() => onEnd("done"), (e) => {
        onEnd(e.code === "cancelled" ? "cancelled" : "failed")
        if (e.code !== "cancelled") console.error("[aihubmix] install:", e.code || e.message, e.cause?.message || "")
        job = e.code === "cancelled" ? { phase: "idle" } : { phase: "failed", error: ["network", "feed", "checksum", "signature", "space", "permission", "system"].includes(e.code) ? e.code : "other" }
      })
    },
    cancel() { abort?.abort() },
    async open() {
      const have = await installed()
      if (!have) throw fail("missing")
      await open(have.at)
    },
  }
}
