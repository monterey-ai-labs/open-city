import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { build } from 'esbuild'
import { cityHTML, cityPage, cityPolicy } from './server/city-page.js'
import { cityResponse, localStore } from './server/city.js'
import { skylineHTML, skylinePolicy, skylineResponse } from './server/skyline-page.js'

const port = Number(process.env.PORT || 4178)
const origin = 'http://127.0.0.1:' + port
const store = localStore()
const { outputFiles } = await build({
  entryPoints: { city: 'preview.js', skyline: 'src/skyline/view.jsx' },
  bundle: true,
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  jsxImportSource: 'preact',
  external: ['/geist.woff2'],
  outdir: 'dist',
  write: false,
})
const font = readFileSync('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')
// A standalone local map pin.
const icon =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#204cff" d="m1 9 11-8 11 8v13h-8V12H9v10H1Z"/></svg>'
const files = new Map([
  ...outputFiles.map(({ path, contents }) => [
    '/' + basename(path),
    [path.endsWith('.css') ? 'text/css' : 'text/javascript', contents],
  ]),
  ['/skyline', ['text/html; charset=utf-8', skylineHTML(origin)]],
  ['/skyline.png', ['image/png', readFileSync('public/skyline.png')]],
  ['/assets/opentoken-favicon.svg', ['image/svg+xml', icon]],
  ['/geist.woff2', ['font/woff2', font]],
  ['/city', ['text/html; charset=utf-8', cityHTML().replaceAll('https://opentoken2.vercel.app', origin)]],
])
const server = createServer(async (req, res) => {
  if (req.headers.host !== '127.0.0.1:' + port) {
    res.writeHead(403)
    return res.end()
  }
  const url = new URL(req.url, origin)
  const path = url.pathname
  if (path === '/api/city') return cityResponse(req, res, origin, store)
  if (!['HEAD', 'GET'].includes(req.method)) {
    res.writeHead(405)
    return res.end()
  }
  if (path === '/' || path === '/city/' || path === '/skyline/') {
    res.writeHead(302, { Location: path === '/skyline/' ? '/skyline' : '/city' })
    return res.end()
  }
  if (path === '/privacy' || path === '/projects') {
    res.writeHead(302, { Location: 'https://opentoken2.vercel.app' + path })
    return res.end()
  }
  const profile = /^\/skyline\/([a-z0-9-]{1,39})(\.png)?$/.exec(path)
  if (profile) {
    const codes = url.searchParams.getAll('v')
    return skylineResponse(
      req,
      res,
      {
        owner: profile[1],
        code: codes.length === 1 ? codes[0] : null,
        picture: !!profile[2],
      },
      origin,
    )
  }
  const card = /^\/city\/card\/(\d+)\.png$/.exec(path)
  const address = /^\/city\/(\d+)$/.exec(path)
  if (address || card)
    return cityPage(req, res, store, {
      id: (address || card)[1],
      card: !!card,
    })
  if (!files.has(path)) {
    res.writeHead(404)
    return res.end()
  }
  const [type, data] = files.get(path)
  res.writeHead(200, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'Content-Security-Policy': path.startsWith('/skyline') ? skylinePolicy : cityPolicy,
    'Referrer-Policy': 'no-referrer',
  })
  res.end(req.method === 'HEAD' ? undefined : data)
})
server.listen(port, '127.0.0.1', () => {
  console.log('Open City is running at ' + origin + '/city')
  console.log('Try the GitHub city at ' + origin + '/skyline')
})
