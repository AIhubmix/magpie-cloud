// Opens the page as magpie does: a frame with sandbox="allow-scripts", magpie's
// page policy and its own bridge.js, going on to the plugin's service.
//   node test/page.cjs             WebKit and Chromium, with a client that only pretends
//   SHOTS=<folder> …               keeps screenshots
//   SERVE=1 node test/page.cjs     a preview that really downloads, checks and installs the
//                                  client, into a folder of its own and shown in Finder
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), os = require("node:os")
const root = path.join(__dirname, "..", "page")
const bridge = fs.readFileSync(process.env.BRIDGE || path.join(__dirname, "../lib/bridge/pagebridge.js"), "utf8")
const PORT = Number(process.env.PORT || 4237)
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" }
const LIGHT = { bg: "#f4f4f6", card: "#ffffff", fg: "#1c1c21", "fg-2": "#4b4b53", muted: "#68686f", faint: "#8a8a92", line: "#e3e3e8", accent: "#4f46e5", "accent-soft": "#eeedfd", "accent-fg": "#ffffff", green: "#15803d", red: "#dc2626" }
const DARK = { bg: "#1a1a1e", card: "#232327", fg: "#ededf1", "fg-2": "#b9b9c1", muted: "#9c9ca6", faint: "#90909a", line: "#333339", accent: "#a5b4fc", "accent-soft": "#2b2c47", "accent-fg": "#14142a", green: "#4ade80", red: "#f87171" }
const host = (service) => `<!doctype html><meta charset="utf-8"><title>preview</title><style>body{margin:0}iframe{border:0;width:100vw;height:100vh;display:block}</style>
<script>
const q = new URLSearchParams(location.search), L = ${JSON.stringify(LIGHT)}, D = ${JSON.stringify(DARK)}
window.log = []
window.theme = () => { const dark = q.get("dark") === "1", tokens = { ...(dark ? D : L) }; tokens.pane = tokens.card; return { dark, lang: q.get("lang") || "en", tokens, wall: false } }
addEventListener("message", (e) => {
  const m = e.data, f = document.querySelector("iframe")
  if (e.source !== f.contentWindow || m?.magpie !== 1) return
  if (m.method === "size") return
  log.push({ method: m.method, params: m.params })
  const answer = (r) => e.source.postMessage({ magpie: 1, id: m.id, ...r }, "*")
  if (m.method === "hello") return answer({ result: { ...theme(), context: {}, service: q.get("web") === "1" ? "x/" : "", visible: true } })
  if (m.method === "options.get") return answer({ result: { port: ${service} } })
  if (q.get("refuse") === "1") return answer({ error: "refused" })
  if (m.method === "url.open") { if (q.get("live") === "1") window.open(m.params.url); return answer({ result: { ok: true } }) }
  if (m.method === "text.copy") { if (q.get("live") === "1") navigator.clipboard.writeText(m.params.text); return answer({ result: { ok: true } }) }
  answer({ error: "no such call" })
})
window.setLang = (l) => { q.set("lang", l); document.querySelector("iframe").contentWindow.postMessage({ magpie: 1, event: "theme", data: theme() }, "*") }
</script><iframe sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>
<script>document.querySelector("iframe").src = "/p/" + (q.get("old") || "new") + "/index.html"</script>`
let servicePort = 0
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x")
  if (u.pathname === "/") { res.setHeader("content-type", "text/html"); return res.end(host(servicePort)) }
  const m = u.pathname.match(/^\/p\/(\w+)\/(.+)$/)
  if (!m) { res.statusCode = 404; return res.end() }
  const own = `http://127.0.0.1:${PORT}/p/${m[1]}/`
  res.setHeader("content-security-policy", `sandbox allow-scripts; default-src 'none'; script-src ${own}; style-src ${own} 'unsafe-inline'; img-src ${own} data:; font-src ${own}; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors http://127.0.0.1:${PORT}`)
  res.setHeader("content-type", TYPES[path.extname(m[2])] || "text/plain")
  if (m[2] === "_magpie/bridge.js") {
    // an older magpie: no open (before 12-20), and no copy either (before 12-12)
    let b = bridge
    if (m[1] !== "new") b = b.replace(/^\s*open: \(url\).*$/m, "")
    if (m[1] === "older") b = b.replace(/^\s*copy: \(text\).*$/m, "")
    return res.end(b)
  }
  const f = path.join(root, m[2])
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end() }
  res.end(fs.readFileSync(f))
})

// a client that pretends, moved by the test
const LATEST = { version: "0.1.25", size: 130293779 }
const INSTALLER = "https://updates.cloud.inferera.com/desktop/latest/AIHubMix-Cloud-latest-arm64.dmg"
let st
const reset = (x = {}) => { st = { platform: "darwin", supported: true, installed: null, latest: LATEST, installer: INSTALLER, job: { phase: "idle" }, ...x } }
const calls = []
const pretend = {
  state: async () => st,
  install: async () => { calls.push("install"); st.job = { phase: "downloading", got: 0, total: LATEST.size, version: LATEST.version } },
  cancel: () => { calls.push("cancel"); st.job = { phase: "idle" } },
  open: async () => { calls.push("open") },
}

let bad = 0, n = 0
const ok = (cond, what) => { n++; if (!cond) { bad++; console.log("FAIL", what) } }
server.listen(PORT, "127.0.0.1", async () => {
  const { createServer, listen } = await import("../lib/server.mjs")
  if (process.env.SERVE) {
    const { createClient } = await import("../lib/client.mjs")
    const dir = process.env.APPS || path.join(os.tmpdir(), "AIHubMix-preview")
    fs.rmSync(path.join(dir, "AIHubMix Cloud.app"), { recursive: true, force: true })
    servicePort = await listen(createServer(createClient({ apps: [dir], reveal: true })), PORT + 1)
    return console.log(`http://127.0.0.1:${PORT}/?lang=zh&live=1  installs to ${dir}`)
  }
  const service = createServer(pretend)
  const up = await listen(service, 0)
  const pw = require("playwright")
  for (const engine of ["webkit", "chromium"]) {
    const browser = await pw[engine].launch()
    const open = async (query, opts = {}) => {
      const ctx = await browser.newContext({ viewport: { width: 1000, height: 860 }, deviceScaleFactor: 2, ...opts })
      const page = await ctx.newPage()
      page.errs = []
      page.on("console", (m) => m.type() === "error" && page.errs.push(m.text()))
      page.on("pageerror", (e) => page.errs.push(String(e)))
      await page.goto(`http://127.0.0.1:${PORT}/?${query}`)
      const f = page.frameLocator("iframe")
      await f.locator("#main").waitFor({ timeout: 15000 })
      page.calls = (m) => page.evaluate((m) => log.filter((x) => x.method === m).map((x) => x.params), m)
      return { page, f, ctx }
    }
    const shot = async (page, name) => { if (process.env.SHOTS && engine === "webkit") { await page.waitForTimeout(700); await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) } }
    const says = (f, id, re) => f.locator(id).filter({ hasText: re }).waitFor({ timeout: 5000 }).then(() => true, () => false)
    servicePort = up
    for (const lang of ["zh", "en", "zh-TW", "ja", "de"]) for (const [w, dark] of [[1000, 0], [380, 1]]) {
      reset()
      const { page, f, ctx } = await open(`lang=${lang}&dark=${dark}`, { viewport: { width: w, height: 860 } })
      const at = `${engine} ${lang} ${w}`
      // each state the page has, none of which may push it wider or taller
      const states = { idle: {}, half: { job: { phase: "downloading", got: 58e6, total: LATEST.size } }, failed: { job: { phase: "failed", error: "network" } }, done: { installed: { version: "0.1.25" }, job: { phase: "done" } }, win: { platform: "win32" } }
      for (const [name, x] of Object.entries(states)) {
        reset(x)
        await page.waitForTimeout(name === "idle" ? 700 : 3200)
        const m = await f.locator("html").evaluate((h) => [h.scrollWidth - h.clientWidth, h.scrollHeight])
        ok(m[0] <= 0, `${at} ${name}: overflows ${m[0]}px`)
        ok(m[1] >= 2400 && m[1] <= (w === 1000 ? 2800 : 4200), `${at} ${name}: ${m[1]}px tall`)
        const end = await f.locator("#meta").evaluate((e) => e.getBoundingClientRect().bottom)
        ok(end <= 560, `${at} ${name}: the button ends at ${end}px, below the first look`)
        const cut = await f.locator(".primary").evaluateAll((bs) => Math.max(...bs.map((b) => b.scrollWidth - b.clientWidth)))
        ok(cut <= 0, `${at} ${name}: button text cut`)
        const same = await f.locator(".acts").evaluateAll((as) => new Set(as.map((a) => a.innerText.trim() + a.querySelector(".primary").className)).size)
        ok(same === 1, `${at} ${name}: the two buttons differ`)
        if (w === 1000 || name === "idle") await shot(page, `${lang}-${w}-${name}`)
      }
      const empty = await f.locator("[data-t]").evaluateAll((es) => es.filter((e) => !e.textContent.trim() || e.textContent === "undefined").length)
      ok(!empty, `${at}: ${empty} empty texts`)
      ok(!page.errs.length, `${at}: ${page.errs}`)
      ok(!(await page.calls("error")).length, `${at}: page error`)
      await ctx.close()
    }
    { // the whole way: install, progress, cancel, again, done, open
      reset(); calls.length = 0
      const { page, f, ctx } = await open("lang=zh")
      ok(await says(f, "#go", "安装客户端"), `${engine}: install`)
      ok(await says(f, "#metaText", "130 MB"), `${engine}: size`)
      await f.locator("#go").click()
      ok(await says(f, "#go", "正在下载 0%"), `${engine}: downloading`)
      st.job.got = LATEST.size / 2
      ok(await says(f, "#go", "正在下载 50%"), `${engine}: half`)
      await f.locator("#go").click({ force: true }) // a press while it works does nothing
      await f.locator("#more").click()
      ok(await says(f, "#go", "安装客户端"), `${engine}: cancelled`)
      ok(calls.join() === "install,cancel", `${engine}: calls ${calls}`)
      await f.locator("#go").click()
      await says(f, "#go", "正在下载 0%")
      st.job = { phase: "verifying" }
      ok(await says(f, "#go", "正在校验"), `${engine}: verifying`)
      st.job = { phase: "installing" }
      ok(await says(f, "#go", "正在安装"), `${engine}: installing`)
      Object.assign(st, { installed: { version: "0.1.25" }, job: { phase: "done" } })
      ok(await says(f, "#go", "打开 AIHubMix"), `${engine}: done`)
      await f.locator("#go").click()
      await page.waitForTimeout(200)
      ok(calls.at(-1) === "open", `${engine}: opens`)
      ok(!(await page.calls("url.open")).length, `${engine}: nothing sent to the browser`)
      const busy = (await page.calls("busy")).map((p) => p.busy)
      ok(busy.includes(true) && busy.at(-1) === false, `${engine}: says when it is at work`)
      ok((await f.locator(".perks > li").count()) === 6, `${engine}: perks`)
      ok(!/[$€]\s?\d|\d\s?\$/.test(await f.locator("#main").innerText()), `${engine}: no amounts`)
      await f.locator("#plan").click()
      await page.waitForFunction(() => log.some((x) => x.method === "url.open"))
      ok((await page.calls("url.open"))[0].url.startsWith("https://docs.aihubmix.com/cn/cloud/account/plus?utm_source=magpie"), `${engine}: about Plus`)
      await page.evaluate(() => setLang("de"))
      ok(await says(f, "#go", "AIHubMix Cloud öffnen"), `${engine}: language changes in place`)
      await ctx.close()
    }
    { // a failure says why, and gives the browser as the way round
      reset({ job: { phase: "failed", error: "signature" } })
      const { page, f, ctx } = await open("lang=zh")
      ok(await says(f, "#metaText", "签名不对"), `${engine}: failed`)
      await f.locator("#more").click()
      await page.waitForFunction(() => log.some((x) => x.method === "url.open"))
      ok((await page.calls("url.open"))[0].url === INSTALLER, `${engine}: browser download`)
      await ctx.close()
    }
    { // Linux has no client
      reset({ platform: "linux", supported: false, latest: null })
      const { page, f, ctx } = await open("lang=zh")
      ok(await says(f, "#go", "打开网页版"), `${engine}: linux`)
      await f.locator("#go").click()
      await page.waitForFunction(() => log.some((x) => x.method === "url.open"))
      const opened = async (site) => {
        st.site = site
        await page.waitForTimeout(3300) // the page asks every 3 s
        const n = (await page.calls("url.open")).length
        await f.locator("#go").click()
        await page.waitForFunction((n) => log.filter((x) => x.method === "url.open").length > n, n)
        return (await page.calls("url.open")).at(-1).url
      }
      ok((await page.calls("url.open"))[0].url.startsWith("https://inferera.com/cloud?lang=zh-CN&"), `${engine}: web version, not known where`)
      ok((await opened("aihubmix")).startsWith("https://aihubmix.com/cloud?lang=zh-CN&"), `${engine}: web version`)
      ok((await opened("inferera")) === "https://cloud.inferera.com/", `${engine}: web version in mainland China`)
      await ctx.close()
    }
    { // through magpie web, and with older magpies: the page as it is
      const { page, f, ctx } = await open("lang=zh&web=1")
      await f.locator("#go").click()
      await page.waitForFunction(() => log.some((x) => x.method === "url.open"))
      ok(!(await page.calls("options.get")).length, `${engine}: stays put in magpie web`)
      ok(/^https:\/\/inferera\.com\/cloud\?lang=zh-CN&.*#download$/.test((await page.calls("url.open"))[0].url), `${engine}: the website`)
      await ctx.close()
      const old = await open("lang=zh&web=1&old=old")
      await old.f.locator("#go").click()
      await old.f.locator("#say.on").waitFor()
      ok((await old.page.calls("text.copy"))[0]?.text.includes("inferera.com/cloud"), `${engine}: link copied`)
      await old.ctx.close()
      const older = await open("lang=zh&web=1&old=older")
      await older.f.locator("#go").click()
      await older.f.locator("#sayValue").waitFor()
      ok((await older.f.locator("#sayValue").inputValue()).startsWith("https://inferera.com/cloud"), `${engine}: link shown`)
      await older.ctx.close()
    }
    { // a big window has no empty end, and the window plays its task to the finish
      reset(); calls.length = 0
      const { page, f, ctx } = await open("lang=zh", { viewport: { width: 2350, height: 1330 } })
      await f.locator(".perks.seen").waitFor({ timeout: 3000 })
      await page.waitForTimeout(800) // until they stand still
      const top = await f.locator(".perks").evaluate((e) => e.getBoundingClientRect().top)
      ok(top <= 1330 - 80, `${engine}: the cards start at ${top}px, out of a big window's sight`)
      ok(!(await f.locator("#win.over").count()), `${engine}: the task is under way`)
      await f.locator("#win.over").waitFor({ timeout: 15000 })
      ok((await f.locator("#win .n").allInnerTexts()).join() === "4,4", `${engine}: plan done`)
      const [ww, wh] = await f.locator("#win").evaluate((e) => [e.offsetWidth, e.offsetHeight])
      ok(Math.abs(ww / wh - 1.5) < 0.01, `${engine}: the window is ${ww} by ${wh}, not 3:2`)
      await f.locator(".fall").scrollIntoViewIfNeeded()
      await f.locator(".fall.seen").waitFor({ timeout: 3000 })
      await f.locator(".last-call .primary").click()
      ok(await says(f, "#go", "正在下载 0%"), `${engine}: the second button installs too`)
      await f.locator(".last-call .more").click()
      ok(await says(f, "#go", "安装客户端") && calls.join() === "install,cancel", `${engine}: and cancels`)
      ok((await f.locator(".see:not(.seen), .fall:not(.seen)").count()) === 0, `${engine}: every part came in`)
      await ctx.close()
    }
    for (const w of [1220, 960, 800, 700]) { // nothing cut or spilt between the two sizes, nor in a card
      reset()
      const { page, f, ctx } = await open("lang=de", { viewport: { width: w, height: 860 } })
      await page.waitForTimeout(800)
      const bad = await f.locator("html").evaluate((h) => {
        const out = h.scrollWidth > h.clientWidth ? ["page"] : []
        for (const li of document.querySelectorAll(".perks > li")) {
          const box = li.getBoundingClientRect(), art = li.querySelector(".art"), tx = li.querySelector(".tx").getBoundingClientRect()
          if (tx.bottom > box.bottom + 1 || tx.top < box.top) out.push(li.className + " words")
          for (const e of art.querySelectorAll(".host, .menu, .says, .night, .note, .clock")) { const r = e.getBoundingClientRect(); if (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom) out.push(li.className + " " + e.className) }
        }
        return out
      })
      ok(!bad.length, `${engine} ${w}: spilt ${bad}`)
      await ctx.close()
    }
    { // reduced motion: straight to the result
      reset()
      const { f, ctx } = await open("lang=zh", { reducedMotion: "reduce" })
      ok(!(await f.locator("html").evaluate(() => document.getAnimations().length)), `${engine}: reduced motion`)
      ok(await f.locator("html").evaluate(() => document.querySelector("#win").classList.contains("over") && !document.querySelector(".see:not(.seen), .step:not(.on)")), `${engine}: reduced motion shows it all`)
      await ctx.close()
    }
    await browser.close()
  }
  console.log(`page: ${n - bad}/${n} passed`)
  process.exit(bad ? 1 : 0)
})
