// Every address the page opens, in one place, for the window's language.
// Only utm_* marks: magpie's plugin check reads ref=, aff= and invite= as affiliate links.
globalThis.CloudLinks = (lang) => {
  const mark = (content) => `utm_source=magpie&utm_medium=plugin&utm_content=${content}`
  // The website doesn't pick Chinese from the browser's language: it is named.
  const l = globalThis.CloudText.pick({ en: "en", zh: "zh-CN", "zh-TW": "zh-TW", ja: "ja", de: "de" }, lang)
  const docs = { "zh-CN": "cn", "zh-TW": "zh-Hant", ja: "jp" }[l] || l
  return {
    // The website's download section. To hand out an installer directly, change this line.
    download: `https://aihubmix.com/cloud?lang=${l}&${mark("page_download")}#download`,
    // By way of the website: the web app itself has no analytics.
    web: `https://aihubmix.com/cloud?lang=${l}&${mark("page_web")}`,
    plus: `https://aihubmix.com/cloud?lang=${l}&${mark("page_plus")}`,
    guide: `https://docs.aihubmix.com/${docs}/cloud/sessions/manage-sessions?${mark("page_guide")}#export-import`,
  }
}
