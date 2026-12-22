// Opens the page as magpie does: a frame with sandbox="allow-scripts", magpie's
// page policy and its own bridge.js. BRIDGE is another
// copy of magpie's internal/gui/pagebridge.js than vendor's; SHOTS a folder for screenshots; SERVE=1 keeps
// the preview running.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path")
const root = path.join(__dirname, "..", "page")
const bridge = fs.readFileSync(process.env.BRIDGE || path.join(__dirname, "vendor/pagebridge.js"), "utf8")
const PORT = Number(process.env.PORT || 4237)
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" }
const LIGHT = { bg: "#f4f4f6", card: "#ffffff", fg: "#1c1c21", "fg-2": "#4b4b53", muted: "#68686f", faint: "#8a8a92", line: "#e3e3e8", accent: "#4f46e5", "accent-soft": "#eeedfd", "accent-fg": "#ffffff", green: "#15803d" }
const DARK = { bg: "#1a1a1e", card: "#232327", fg: "#ededf1", "fg-2": "#b9b9c1", muted: "#9c9ca6", faint: "#90909a", line: "#333339", accent: "#a5b4fc", "accent-soft": "#2b2c47", "accent-fg": "#14142a", green: "#4ade80" }
const host = `<!doctype html><meta charset="utf-8"><title>preview</title><style>body{margin:0}iframe{border:0;width:100vw;height:100vh;display:block}</style>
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
  if (m.method === "hello") return answer({ result: { ...theme(), context: {}, service: "", visible: true } })
  if (q.get("refuse") === "1") return answer({ error: "refused" })
  if (m.method === "url.open") { if (q.get("live") === "1") window.open(m.params.url); return answer({ result: { ok: true } }) }
  if (m.method === "text.copy") { if (q.get("live") === "1") navigator.clipboard.writeText(m.params.text); return answer({ result: { ok: true } }) }
  answer({ error: "no such call" })
})
window.setLang = (l) => { q.set("lang", l); document.querySelector("iframe").contentWindow.postMessage({ magpie: 1, event: "theme", data: theme() }, "*") }
</script><iframe sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>
<script>document.querySelector("iframe").src = "/p/" + (q.get("old") || "new") + "/index.html"</script>`
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x")
  if (u.pathname === "/") { res.setHeader("content-type", "text/html"); return res.end(host) }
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

let bad = 0, n = 0
const ok = (cond, what) => { n++; if (!cond) { bad++; console.log("FAIL", what) } }
server.listen(PORT, "127.0.0.1", async () => {
  if (process.env.SERVE) return console.log(`http://127.0.0.1:${PORT}/?lang=zh&live=1`)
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
      await f.locator("#main").waitFor()
      page.calls = (m) => page.evaluate((m) => log.filter((x) => x.method === m).map((x) => x.params), m)
      return { page, f, ctx }
    }
    for (const lang of ["zh", "en", "zh-TW", "ja", "de"]) for (const [w, dark] of [[1000, 0], [380, 1]]) {
      const { page, f, ctx } = await open(`lang=${lang}&dark=${dark}`, { viewport: { width: w, height: 860 } })
      const at = `${engine} ${lang} ${w}`
      const over = await f.locator("html").evaluate((h) => h.scrollWidth - h.clientWidth)
      ok(over <= 0, `${at}: overflows ${over}px`)
      const tall = await f.locator("html").evaluate((h) => h.scrollHeight)
      ok(tall <= 860, `${at}: ${tall}px, more than one screen`)
      const empty = await f.locator("[data-t], [data-flow]").evaluateAll((es) => es.filter((e) => !e.textContent.trim() || e.textContent === "undefined").length)
      ok(!empty, `${at}: ${empty} empty texts`)
      ok(!page.errs.length, `${at}: ${page.errs}`)
      ok(!(await page.calls("error")).length, `${at}: page error`)
      if (process.env.SHOTS && engine === "webkit") { await page.waitForTimeout(600); await page.screenshot({ path: `${process.env.SHOTS}/${lang}-${w}.png` }) }
      await ctx.close()
    }
    {
      const { page, f, ctx } = await open("lang=zh")
      for (const id of ["download", "web", "plus", "guide"]) await f.locator("#" + id).click()
      await page.waitForFunction(() => log.filter((x) => x.method === "url.open").length === 4)
      const urls = (await page.calls("url.open")).map((p) => p.url)
      ok(urls.length === 4 && urls.every((u) => /^https:\/\/([a-z]+\.)?aihubmix\.com\//.test(u) && u.includes("utm_source=magpie")) && urls[0].includes("lang=zh-CN") && urls[3].includes("/cn/cloud/sessions/manage-sessions"), `${engine}: links ${urls}`)
      const box = await f.locator("#copyPrompt").boundingBox()
      await f.locator("#copyPrompt").click()
      await f.locator("#copyPrompt.done").waitFor()
      const box2 = await f.locator("#copyPrompt").boundingBox()
      ok(Math.abs(box.width - box2.width) < 0.5, `${engine}: copy button jumps`)
      const got = (await page.calls("text.copy"))[0]?.text || ""
      ok(got.includes("交接") && got.includes(".env"), `${engine}: prompt copied`)
      ok((await f.locator("#sayText").textContent()).includes("贴进 AIHubMix Cloud"), `${engine}: says what to do next`)
      if (process.env.SHOTS && engine === "webkit") { await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.SHOTS}/zh-copied.png` }) }
      await page.waitForTimeout(2100)
      ok(!(await f.locator("#copyPrompt.done").count()), `${engine}: copied goes back`)
      ok(!(await f.locator("#prompt").isVisible()), `${engine}: prompt stays out of the way`)
      await page.evaluate(() => setLang("de"))
      await f.getByText("Am Rechner starten").waitFor()
      await ctx.close()
    }
    {
      const { page, f, ctx } = await open("lang=zh&old=old")
      ok((await f.locator("#download").textContent()) === "复制下载链接", `${engine} old: label`)
      ok((await f.locator("#web").textContent()) === "复制网页版链接", `${engine} old: web label`)
      await f.locator("#download").click()
      await f.locator("#say.on").waitFor()
      ok((await page.calls("text.copy"))[0]?.text.includes("aihubmix.com/cloud"), `${engine} old: link copied`)
      if (process.env.SHOTS && engine === "webkit") { await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.SHOTS}/zh-old.png` }) }
      await ctx.close()
    }
    for (const q of ["lang=zh&old=older", "lang=zh&refuse=1"]) {
      const { page, f, ctx } = await open(q)
      await f.locator("#download").click()
      await f.locator("#sayValue").waitFor()
      ok((await f.locator("#sayValue").inputValue()).startsWith("https://aihubmix.com/cloud"), `${engine} ${q}: link shown`)
      await f.locator("#copyPrompt").click()
      await f.locator("#prompt").waitFor()
      const sel = await f.locator("html").evaluate(() => getSelection().toString().length)
      ok(sel > 200, `${engine} ${q}: prompt selected (${sel})`)
      ok(!(await page.calls("error")).length, `${engine} ${q}: page error`)
      await ctx.close()
    }
    {
      const { f, ctx } = await open("lang=zh", { reducedMotion: "reduce" })
      const moving = await f.locator("html").evaluate(() => document.getAnimations().length)
      ok(!moving, `${engine}: reduced motion ${moving}`)
      await ctx.close()
    }
    await browser.close()
  }
  console.log(`${n - bad}/${n} passed`)
  server.close()
  process.exit(bad ? 1 : 0)
})
