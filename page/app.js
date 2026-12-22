// The page. It declares no magpie.permissions and its frame has no network:
// all it does is open a link or copy text, each on the reader's click.
(async () => {
  const links = () => globalThis.CloudLinks(lang), W = globalThis.CloudText
  const $ = (id) => document.getElementById(id)
  const theme = await magpie.ready
  let lang = theme.lang, t = W.text(lang)
  // magpie.open is from 2026-12-20, magpie.copy from 2026-12-12: an older
  // magpie copies the link, or shows it to be selected
  const canOpen = typeof magpie.open === "function"
  const canCopy = typeof magpie.copy === "function"

  let hiding
  function say(text, value, ms = 3200) {
    clearTimeout(hiding)
    $("sayText").textContent = text
    $("sayValue").hidden = !value
    $("sayValue").value = value || ""
    $("say").classList.add("on")
    if (value) $("sayValue").select()
    hiding = setTimeout(() => $("say").classList.remove("on"), value ? 15000 : ms)
  }

  async function copy(text) {
    if (!canCopy) return false
    try { await magpie.copy(text); return true } catch { return false }
  }

  async function go(url) {
    if (canOpen) {
      try { await magpie.open(url); return } catch {}
    }
    if (await copy(url)) say(t.linkCopied)
    else say(t.failed, url)
  }

  const copyBtn = $("copyPrompt"), pre = $("prompt")
  let done
  async function copyPrompt() {
    if (await copy(W.prompt(lang))) {
      clearTimeout(done)
      copyBtn.classList.add("done")
      copyBtn.setAttribute("aria-label", t.copied)
      done = setTimeout(() => { copyBtn.classList.remove("done"); copyBtn.removeAttribute("aria-label") }, 1800)
      say(t.next, "", 6000)
      return
    }
    // no clipboard: the prompt itself, shown and selected
    pre.hidden = false
    getSelection().selectAllChildren(pre)
    say(t.failed)
  }

  function paint() {
    t = W.text(lang)
    document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = t[e.dataset.t] })
    document.querySelectorAll("[data-flow]").forEach((e, i) => { e.textContent = t.flow[i] })
    $("download").textContent = canOpen ? t.download : t.copyLink
    $("web").textContent = canOpen ? t.web : t.copyWeb
    pre.textContent = W.prompt(lang)
  }

  copyBtn.onclick = copyPrompt
  $("download").onclick = () => go(links().download)
  $("web").onclick = () => go(links().web)
  $("guide").onclick = () => go(links().guide)
  $("plus").onclick = () => go(links().plus)
  // the theme's colours the bridge paints itself; only a new language is ours
  magpie.onTheme((x) => { if (x.lang !== lang) { lang = x.lang; paint() } })

  paint()
  $("main").hidden = false
})()
