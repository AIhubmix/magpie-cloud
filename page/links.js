// Every address the page opens, in one place, for the window's language.
// Only utm_* marks: magpie's plugin check reads ref=, aff= and invite= as affiliate links.
// site: the name that opens here, as the service found (lib/client.mjs), if it did
globalThis.CloudLinks = (lang, site) => {
  const mark = (content) => `utm_source=magpie&utm_medium=plugin&utm_content=${content}`
  // The website doesn't pick Chinese from the browser's language: it is named.
  const l = globalThis.CloudText.pick({ en: "en", zh: "zh-CN", "zh-TW": "zh-TW", ja: "ja", de: "de" }, lang)
  const docs = { "zh-CN": "cn", "zh-TW": "zh-Hant", ja: "jp" }[l] || l
  return {
    // Mainland China can't reach aihubmix.com. inferera.com opens there, and
    // sends everyone else on to the same page of aihubmix.com.
    // Only where the page can't tell which installer: no local service (a
    // browser through magpie web, an old magpie). With it, a failed install
    // gives the installer itself (lib/client.mjs).
    download: `https://inferera.com/cloud?lang=${l}&${mark("page_download")}#download`,
    // Linux, which has no client. In mainland China the web version itself:
    // the website's button there goes to aihubmix.com
    web: site === "inferera" ? "https://cloud.inferera.com/" : `https://${site || "inferera"}.com/cloud?lang=${l}&${mark("page_web")}`,
    plan: `https://docs.aihubmix.com/${docs}/cloud/account/plus?${mark("page_plan")}`,
  }
}
