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
  const links = () => globalThis.CloudLinks(lang)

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

  // ---- the packs: bars to one scale, so 10% looks like 10% ----
  let pack = 1
  const top = Math.max(...W.packs.map((p) => p.codex / p.pay))
  const money = (n) => "$" + n.toLocaleString("en-US")
  const seg = $("seg"), thumb = seg.querySelector(".thumb"), bars = [...$("bars").children]
  const still = matchMedia("(prefers-reduced-motion: reduce)")
  const tabs = W.packs.map((p, i) => {
    const b = document.createElement("button")
    b.type = "button"
    b.setAttribute("role", "radio")
    b.textContent = money(p.pay)
    b.onclick = () => choose(i)
    b.onkeydown = (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
      if (!d) return
      e.preventDefault()
      choose((i + d + W.packs.length) % W.packs.length)
      tabs[pack].focus()
    }
    seg.append(b)
    return b
  })
  const shown = [0, 0, 0]
  let counting
  function choose(i) {
    pack = i
    const p = W.packs[i], to = [p.pay, p.claude, p.codex], from = [...shown]
    tabs.forEach((b, j) => { b.setAttribute("aria-checked", j === i); b.tabIndex = j === i ? 0 : -1 })
    thumb.style.transform = `translateX(${i * 100}%)`
    bars.forEach((b, j) => { b.querySelector("i").style.clipPath = `inset(0 ${100 - to[j] / p.pay / top * 100}% 0 0 round 3px)` })
    cancelAnimationFrame(counting)
    const t0 = performance.now(), ms = still.matches ? 0 : 320
    const step = (now) => {
      const k = ms ? Math.min(1, Math.max(0, now - t0) / ms) : 1, e = 1 - (1 - k) ** 3
      bars.forEach((b, j) => { shown[j] = Math.round(from[j] + (to[j] - from[j]) * e); b.querySelector("b").textContent = money(shown[j]) })
      if (k < 1) counting = requestAnimationFrame(step)
    }
    step(t0)
  }

  // ---- the client ----
  const go = $("go"), more = $("more")
  let s = null, polling, lost = 0, act = () => {}, side = () => {}
  const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k])
  const mb = (n) => Math.round(n / 1e6)

  function view() {
    const site = { text: canOpen ? t.browser : t.copyLink, on: () => visit(links().download) }
    if (!s) return { go: canOpen ? t.install : t.copyLink, on: site.on }
    if (!s.supported) return { go: canOpen ? t.web : t.copyLink, on: () => visit(links().web) }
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
    put($("goText"), v.go)
    go.classList.toggle("busy", !!v.busy)
    go.setAttribute("aria-disabled", !!v.busy)
    go.style.setProperty("--at", v.busy ? v.at : 0)
    put($("metaText"), v.meta || "")
    $("meta").classList.toggle("bad", !!v.bad)
    $("meta").classList.toggle("good", !!v.good)
    more.hidden = !v.more
    more.textContent = v.more?.text || ""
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
    seg.setAttribute("aria-label", t.pack)
    draw()
  }

  go.onclick = () => act()
  more.onclick = () => side()
  $("pricing").onclick = () => visit(links().pricing)
  // the theme's colours the bridge paints itself; only a new language is ours
  magpie.onTheme((x) => { if (x.lang !== lang) { lang = x.lang; paint() } })
  magpie.onVisibility?.((seen) => { if (seen && token) look() })

  if (token) try { s = await ask("GET", "state") } catch {}
  paint()
  $("main").hidden = false
  requestAnimationFrame(() => choose(pack))
  if (token) next(working() ? 300 : 3000)
})()
