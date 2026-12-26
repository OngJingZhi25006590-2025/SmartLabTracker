import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'
import { createBackend, appBase } from './backend.mjs'

const publicOrigin = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL
const backend = await createBackend({ seed: process.env.SEED_TEST_USERS === '1', publicOrigin })
const dist = resolve(import.meta.dirname, '../dist')
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' }
const server = createServer(async (req, res) => {
  if (['GET', 'HEAD'].includes(req.method) && new URL(req.url, 'http://localhost').pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(req.method === 'HEAD' ? undefined : '{"ok":true}')
    return
  }
  if (await backend.handle(req, res)) return
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname
    if (pathname === '/' || pathname === appBase.slice(0, -1)) {
      res.writeHead(302, { Location: appBase }); res.end(); return
    }
    if (!['GET', 'HEAD'].includes(req.method) || !pathname.startsWith(appBase)) { res.writeHead(404); res.end('Not found'); return }
    const relative = decodeURIComponent(pathname.slice(appBase.length)) || 'index.html'
    const filename = resolve(dist, relative)
    if (!filename.startsWith(dist + sep) || !(await stat(filename)).isFile()) { res.writeHead(404); res.end('Not found'); return }
    res.writeHead(200, { 'Content-Type': types[extname(filename)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': filename.endsWith('.html') ? 'no-cache' : 'public, max-age=3600' })
    if (req.method === 'HEAD') res.end()
    else createReadStream(filename).on('error', () => res.destroy()).pipe(res)
  } catch { res.writeHead(404); res.end('Not found') }
})
server.requestTimeout = 15000
server.headersTimeout = 10000
const host = process.env.HOST || (process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1')
server.listen(Number(process.env.PORT || 8443), host, () => {
  console.log(`Smart Lab Tracker: http://${host}:${server.address().port}${appBase}`)
})
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => { backend.close(); process.exit(0) }))
