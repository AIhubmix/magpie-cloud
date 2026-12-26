// The page. magpie opens it in a frame with no network, and it goes on to the
// plugin's own service on 127.0.0.1 (lib/server.mjs), which sends the same
// page with a token: there the button installs the client. Where there is no
// service (a browser through magpie web, whose 127.0.0.1 is another computer)
// it stays as it is, and the button opens the website's download.
(async () => {
  const $ = (id) => document.getElementById(id)
  const W = globalThis.CloudText, PORT = 3521
  const token = document.querySelector('meta[name="service"]')?.content
  const theme = await magpie.ready
  let lang = theme.lang, t = W.text(lang)
  const links = (site) => globalThis.CloudLinks(lang, site)

  if (!token && !magpie.service) {
    const o = await magpie.options.get().catch(() => null)
    const to = `http://127.0.0.1:${Number(o?.port) || PORT}/`
    // the host may still be starting. A frame that can't get there stays here
    for (const wait of [700, 1000, 1500, 2000]) {
      location.replace(to)
      await new Promise((r) => setTimeout(r, wait))
    }
  }

  // ---- links: magpie.open is from 2026-12-20, magpie.copy from 2026-12-12 ----
  const canOpen = typeof magpie.open === "function"
  let hiding
  function say(text, value) {
    clearTimeout(hiding)
    $("sayText").textContent = text
    $("sayValue").hidden = !value
    $("sayValue").value = value || ""
    $("say").classList.add("on")
    if (value) $("sayValue").select()
    hiding = setTimeout(() => $("say").classList.remove("on"), value ? 15000 : 3200)
  }
  async function visit(url) {
    if (canOpen) try { await magpie.open(url); return } catch {}
    try { await magpie.copy(url); say(t.linkCopied) } catch { say(t.failed, url) }
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)")
  const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k])

  // ---- the client ----
  // the button is at the top and again at the end, and both say the same
  const acts = [...document.querySelectorAll(".acts")].map((el) => {
    const at = (s) => el.querySelector(s)
    return { go: at(".primary"), text: at(".goText"), meta: at(".meta"), metaText: at(".metaText"), more: at(".more") }
  })
  let s = null, polling, lost = 0, act = () => {}, side = () => {}
  const mb = (n) => Math.round(n / 1e6)

  function view() {
    const site = { text: canOpen ? t.browser : t.copyLink, on: () => visit(s?.installer || links().download) }
    if (!s) return { go: canOpen ? t.install : t.copyLink, on: site.on }
    if (!s.supported) return { go: canOpen ? t.web : t.copyLink, on: () => visit(links(s.site).web) }
    const j = s.job, cancel = { text: t.cancel, on: () => call("cancel") }
    switch (j.phase) {
      case "checking": return { go: t.checking, busy: true, at: 0, more: cancel }
      case "downloading": {
        const at = j.total ? j.got / j.total : 0
        return { go: fill(t.downloading, { p: Math.floor(at * 100) }), busy: true, at, meta: fill(t.got, { got: mb(j.got), total: mb(j.total) }), more: cancel }
      }
      case "verifying": return { go: t.verifying, busy: true, at: 1 }
      case "installing": return { go: t.installing, busy: true, at: 1 }
      case "failed": return { go: t.retry, on: () => call("install"), meta: t.errors[j.error] || t.errors.other, bad: true, more: site }
      case "handed": return { go: t.install, on: () => call("install"), meta: t.handed }
    }
    if (s.installed) return { go: t.open, on: () => call("open"), meta: j.phase === "done" ? t.done : [t.have, s.installed.version && "v" + s.installed.version].filter(Boolean).join(" · "), good: j.phase === "done" }
    const size = s.latest && mb(s.latest.size)
    return { go: t.install, on: () => call("install"), meta: size ? fill(s.platform === "win32" ? t.readyWin : t.ready, { os: "macOS", size }) : "" }
  }

  // words that change cross over; a number that ticks is only written
  function put(el, text) {
    if (el.textContent === text) return
    const same = el.textContent.replace(/\d+/g, "") === text.replace(/\d+/g, "")
    el.textContent = text
    if (!same && !still.matches) el.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" })
  }
  function draw() {
    const v = view()
    const get = !v.busy && [t.install, t.browser].includes(v.go)
    for (const { go, text, meta, metaText, more } of acts) {
      put(text, v.go)
      go.classList.toggle("busy", !!v.busy)
      go.classList.toggle("gets", get)
      go.setAttribute("aria-disabled", !!v.busy)
      go.style.setProperty("--at", v.busy ? v.at : 0)
      put(metaText, v.meta || "")
      meta.classList.toggle("bad", !!v.bad)
      meta.classList.toggle("good", !!v.good)
      more.hidden = !v.more
      more.textContent = v.more?.text || ""
    }
    act = v.busy ? () => {} : v.on
    side = v.more?.on || (() => {})
  }

  async function ask(method, name) {
    const r = await fetch(`/api/${name}`, { method, headers: { "x-token": token } })
    if (!r.ok) throw new Error("HTTP " + r.status)
    return r.json()
  }
  const working = () => ["checking", "downloading", "verifying", "installing"].includes(s?.job.phase)
  // Watched closely while it works, and now and then while the page is seen:
  // the reader may finish the setup, or remove the app, elsewhere
  function next(ms) { clearTimeout(polling); polling = setTimeout(look, ms) }
  async function look() {
    if (!working() && magpie.visible === false) return
    try { took(await ask("GET", "state")) } catch (e) { gone(e) }
  }
  function took(now) {
    s = now
    lost = 0
    magpie.busy?.(working())
    draw()
    next(working() ? 300 : 3000)
  }
  // magpie started its plugin host again: an install under way went with it.
  // One that answers but refuses the token is the new one, whose page has its own
  function gone(e) {
    if (e?.message === "HTTP 403") return location.reload()
    if (++lost === 6) {
      if (working()) s.job = { phase: "failed", error: "other" }
      magpie.busy?.(false)
      draw()
    }
    next(1000)
  }
  async function call(name) {
    try { took(await ask("POST", name)) } catch (e) { gone(e) }
  }

  function paint() {
    t = W.text(lang)
    document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = t[e.dataset.t] })
    $("win").setAttribute("aria-label", t.wLabel)
    draw()
  }

  for (const { go, more } of acts) { go.onclick = () => act(); more.onclick = () => side() }
  $("plan").onclick = () => visit(links().plan)
  // the theme's colours the bridge paints itself; only a new language is ours
  magpie.onTheme((x) => { if (x.lang !== lang) { lang = x.lang; paint() } })
  magpie.onVisibility?.((seen) => { if (seen && token) look() })

  if (token) try { s = await ask("GET", "state") } catch {}
  paint()
  $("main").hidden = false
  demo(still.matches)
  if (token) next(working() ? 300 : 3000)
})()

// What moves below the button. Each part comes in a little before it is
// reached, so the page's end never looks empty. The two that tell something
// wait to be seen: the price that shrinks to a tenth, and the window, which
// plays one task through, once, and rests on it finished.
function demo(still) {
  const parts = document.querySelectorAll(".see"), price = document.querySelector(".fall"), win = document.getElementById("win")
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const rows = [...win.querySelectorAll(".tr")], small = [...win.querySelectorAll(".sum .pr:has(.ck)")]
  const at = (n) => {
    for (const list of [rows, small]) list.forEach((r, i) => { r.classList.toggle("ok", i < n); r.classList.toggle("doing", i === n) })
    win.querySelectorAll(".n").forEach((b) => { b.textContent = Math.min(n, 4) })
    win.classList.toggle("over", n > 3)
  }
  async function play() {
    for (const s of win.querySelectorAll(".step")) { s.classList.add("on"); await wait(s.matches(".me") ? 500 : 420) }
    at(0)
    for (const [n, ms] of [[1, 1100], [2, 1500], [3, 1900], [4, 1500]]) { await wait(ms); at(n) }
  }
  if (still || !globalThis.IntersectionObserver) {
    for (const p of [...parts, price]) p.classList.add("seen")
    win.querySelectorAll(".step").forEach((s) => s.classList.add("on"))
    return at(4)
  }
  const when = (els, opts, then) => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); then(e.target) } }, opts)
    els.forEach((el) => io.observe(el))
  }
  const seen = (el) => el.classList.add("seen")
  when(parts, { rootMargin: "0px 0px 240px" }, seen)
  when([price], { threshold: 0.8 }, seen)
  when([win], { threshold: 0.2 }, play)
}
