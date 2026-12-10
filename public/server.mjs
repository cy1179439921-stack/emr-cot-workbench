// ===================== 静态托管 + SPA 路由回退 =====================
// 产线用 python http.server 只能命中真实文件，刷新 /expertWorkbench 这类前端路由会 404。
// 这里用 Node 内置 http 起一个最小服务：
//   - 存在的文件直接返回（带正确 MIME）
//   - 带扩展名但不存在 → 404（避免把缺失的 js 当 html 返回）
//   - 其他路径 → 回退 index.html，交给前端 vue-router 处理
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3000
const INDEX = join(ROOT, 'index.html')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8'
}

const readOrNull = async (filePath) => {
  try {
    const info = await stat(filePath)
    if (!info.isFile()) return null
    return await readFile(filePath)
  } catch (e) {
    return null
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
    let pathname = decodeURIComponent(url.pathname)
    // 去掉可能的目录穿越
    pathname = normalize(pathname).replace(/^(\.\.[/\\])+/, '')
    if (pathname.endsWith('/')) pathname += 'index.html'

    let filePath = join(ROOT, pathname)
    let body = await readOrNull(filePath)

    // 目录 → 目录下的 index.html
    if (!body && !extname(pathname)) {
      body = await readOrNull(join(filePath, 'index.html'))
      if (body) filePath = join(filePath, 'index.html')
    }

    if (!body) {
      // 静态资源缺失：明确 404，不要回退成 HTML
      if (extname(pathname)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Not Found')
        return
      }
      // 前端路由（/login、/expertWorkbench…）→ 回退入口页
      body = await readFile(INDEX)
      filePath = INDEX
    }

    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      // 入口页不缓存，保证发版后立刻生效；带 hash 的静态资源可以长缓存
      'Cache-Control': extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable'
    })
    res.end(body)
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Server Error')
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[prod-site] listening on 0.0.0.0:${PORT}`)
})
