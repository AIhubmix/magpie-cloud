// Every address the page opens, in one place, for the window's language.
// Only utm_* marks: magpie's plugin check reads ref=, aff= and invite= as affiliate links.
globalThis.CloudLinks = (lang) => {
  const mark = (content) => `utm_source=magpie&utm_medium=plugin&utm_content=${content}`
  // The website doesn't pick Chinese from the browser's language: it is named.
  const l = globalThis.CloudText.pick({ en: "en", zh: "zh-CN", "zh-TW": "zh-TW", ja: "ja", de: "de" }, lang)
  const docs = { "zh-CN": "cn", "zh-TW": "zh-Hant", ja: "jp" }[l] || l
  return {
    // Only where the page can't install by itself: no local service (a browser
    // through magpie web, an old magpie), a failed install, or Linux.
    download: `https://aihubmix.com/cloud?lang=${l}&${mark("page_download")}#download`,
    web: `https://aihubmix.com/cloud?lang=${l}&${mark("page_web")}`,
    pricing: `https://docs.aihubmix.com/${docs}/cloud/account/pricing-and-usage?${mark("page_pricing")}`,
  }
}
