// The page's local service, on 127.0.0.1 only: the page's own files, and four
// calls about the desktop client (state, install, cancel, open). It reads no
// other file and takes no address, path or command from the page.
//
// Who may call: a token made for this run is written in the page this server
// sends. Another site can't read that page (no CORS on it), can't frame it
// (frame-ancestors) and can't reach it under a name of its own (Host).
import { randomBytes, timingSafeEqual } from "node:crypto"
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"

const PAGE = fileURLToPath(new URL("../page/", import.meta.url))
const BRIDGE = fileURLToPath(new URL("./bridge/pagebridge.js", import.meta.url))
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png" }

export const DEFAULT_PORT = 3521

export function createServer(client) {
  const token = randomBytes(24).toString("hex")
  const files = new Map(fs.readdirSync(PAGE).filter((f) => TYPES[path.extname(f)]).map((f) => ["/" + f, path.join(PAGE, f)]))
  files.set("/", path.join(PAGE, "index.html"))
  files.set("/_magpie/bridge.js", BRIDGE)

  const said = (req) => {
    const got = Buffer.from(String(req.headers["x-token"] || "")), want = Buffer.from(token)
    return got.length === want.length && timingSafeEqual(got, want)
  }
  const json = (res, code, body) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(body)) }

  return http.createServer(async (req, res) => {
    try {
      const port = req.socket.localPort
      res.setHeader("cache-control", "no-store")
      res.setHeader("x-content-type-options", "nosniff")
      if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) return json(res, 403, { error: "host" })
      const at = new URL(req.url, "http://127.0.0.1").pathname

      if (at.startsWith("/api/")) {
        // the page's frame is sandboxed, so its origin is "null"
        res.setHeader("access-control-allow-origin", "null")
        if (req.method === "OPTIONS") {
          res.setHeader("access-control-allow-headers", "x-token")
          res.setHeader("access-control-allow-methods", "GET, POST")
          res.setHeader("access-control-allow-private-network", "true")
          res.statusCode = 204
          return res.end()
        }
        if (!said(req)) return json(res, 403, { error: "token" })
        if (req.method === "GET" && at === "/api/state") return json(res, 200, await client.state())
        if (req.method === "POST" && ["/api/install", "/api/cancel", "/api/open"].includes(at)) {
          await client[at.slice(5)]()
          return json(res, 200, await client.state())
        }
        return json(res, 404, { error: "no such call" })
      }

      const file = files.get(at)
      if (!file || req.method !== "GET") return json(res, 404, { error: "not found" })
      let body = await fs.promises.readFile(file)
      const type = TYPES[path.extname(file)]
      res.setHeader("content-type", type)
      if (path.extname(file) === ".html") {
        const own = `http://127.0.0.1:${port}`
        res.setHeader("content-security-policy", `default-src 'none'; script-src ${own}; style-src ${own} 'unsafe-inline'; img-src ${own} data:; connect-src ${own}; form-action 'none'; base-uri 'none'; frame-ancestors wails: http://wails.localhost http://127.0.0.1:* http://localhost:*`)
        body = String(body).replace("<head>", `<head>\n<meta name="service" content="${token}">`)
      }
      res.end(body)
    } catch (e) {
      if (!res.headersSent) json(res, 500, { error: e.code || "other" })
      else res.end()
    }
  })
}

// Listens, and tries again for a while when the port is held: magpie starts a
// new host while the last one is still closing.
export async function listen(server, port, tries = 40) {
  for (let i = 0; ; i++) {
    try {
      await new Promise((resolve, reject) => {
        server.once("error", reject)
        server.listen(port, "127.0.0.1", () => { server.off("error", reject); resolve() })
      })
      return server.address().port
    } catch (e) {
      if (e.code !== "EADDRINUSE" || i >= tries) throw e
      await new Promise((r) => setTimeout(r, 500))
    }
  }
}
