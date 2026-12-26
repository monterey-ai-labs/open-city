import { readFileSync } from 'node:fs'
import { ownerFrom } from '../src/skyline/data.js'
import { publishedPath } from '../src/skyline/links.js'
import { unpack } from '../src/skyline/snapshot.js'
import { drawSkylineCard } from '../src/skyline/scene.js'

export const skylinePolicy =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; connect-src 'self' https://api.github.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
let template, canvas
export function skylineHTML(base) {
  template ??= readFileSync(new URL('../public/skyline.html', import.meta.url), 'utf8')
  return template.replaceAll('https://opentoken2.vercel.app/skyline', base + '/skyline')
}
function page(owner, code, base) {
  const title = 'Explore @' + owner + '’s GitHub city'
  return skylineHTML(base)
    .replace(/<title>[^<]*<\/title>/, '<title>' + title + ' · OpenToken</title>')
    .replace(/<meta property="og:title"[^>]+>/, '<meta property="og:title" content="' + title + '">')
    .replace(
      /<meta property="og:url"[^>]+>/,
      '<meta property="og:url" content="' + base + publishedPath(owner, code) + '">',
    )
    .replace(
      /<meta property="og:image"[^>]+>/,
      '<meta property="og:image" content="' + base + publishedPath(owner, code, true) + '">',
    )
    .replace(
      /<meta property="og:image:alt"[^>]+>/,
      '<meta property="og:image:alt" content="Shared illustration of @' + owner + '’s city on OpenToken">',
    )
}
async function image(options) {
  if (!canvas) {
    const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas')
    GlobalFonts.registerFromPath(
      process.cwd() + '/node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
      'Geist',
    )
    canvas = createCanvas
  }
  const card = canvas(1200, 630)
  drawSkylineCard(card.getContext('2d'), options)
  return card.encode('png')
}

// No remote reads. The picture records building settings as shared by the
// visitor. Never use it as a source of project names, stats or outbound links.
export async function skylineResponse(req, res, { owner, code, picture }, base) {
  res.setHeader('Content-Type', 'text/plain')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cache-Control', 'private,no-store')
  res.setHeader('X-Robots-Tag', 'noindex')
  const end = (status) => {
    res.statusCode = status
    res.end()
  }
  if (!['HEAD', 'GET'].includes(req.method)) return end(405)
  if (
    typeof owner !== 'string' ||
    !owner ||
    ownerFrom(owner) !== owner ||
    typeof code !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,320}$/.test(code)
  )
    return end(404)
  const snapshot = unpack(code)
  if (!snapshot) return end(404)
  try {
    const body =
      req.method === 'HEAD'
        ? undefined
        : picture
          ? await image({ ...snapshot, owner })
          : page(owner, code, base)
    res.setHeader('Content-Type', picture ? 'image/png' : 'text/html; charset=utf-8')
    if (!picture) res.setHeader('Content-Security-Policy', skylinePolicy)
    res.setHeader('Cache-Control', picture ? 'public,max-age=604800' : 'public,max-age=0,must-revalidate')
    res.statusCode = 200
    res.end(body)
  } catch {
    return end(503)
  }
}
