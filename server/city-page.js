import { firstPlan, publicPath, validAddress, shareTitle } from '../src/city/blueprint.js'
import { drawHero } from '../src/city/art/index.js'

export const cityPolicy =
  "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
const base = 'https://opentoken2.vercel.app'
export function cityHTML(plot = null) {
  // All text here is generated from enumerated types and a numeric public address.
  const address = plot?.address
  const title = shareTitle(address, plot?.building)
  const description = plot
    ? 'A new building in Open City. Visit this neighborhood, remix the design or add a building of your own.'
    : 'Make a building in your browser, or design it with Codex or Claude. Invite someone to live next door. One open-source city, built together.'
  const link = base + publicPath(address)
  const card = base + '/city/card/' + (plot ? address : 0) + '.png' + (plot ? '?v=' + plot.revision : '')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${plot ? title + ' · ' : ''}Open City · OpenToken</title>
<link rel="canonical" href="${link}">
<meta name="description" content="${description}">
<meta property="og:title" content="${title} · Open City">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${link}">
<meta property="og:site_name" content="OpenToken">
<meta property="og:image" content="${card}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A building on the waterfront in Open City">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/opentoken-favicon.svg?v=2">
<link rel="preload" href="/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/city.css">
<script type="module" src="/city.js"></script>
</head>
<body><div id="town"><noscript><h1>Open City</h1><p>${description}</p><p>Enable JavaScript to build or <a href="/projects">explore more projects</a>.</p></noscript></div></body>
</html>`
}
export async function cityPostcard(plot) {
  const { createCanvas } = await import('@napi-rs/canvas')
  const canvas = createCanvas(1200, 630)
  const ctx = canvas.getContext('2d')
  drawHero(ctx, plot?.building || firstPlan)
  return canvas.encode('png')
}
export async function cityPage(req, res, store, { card = false, id } = {}) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cache-Control', 'private,no-store')
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.statusCode = 405
    return res.end()
  }
  const address = Number(id)
  if (!validAddress(address) && !(card && String(id) === '0')) {
    res.statusCode = 404
    return res.end()
  }
  let plot
  try {
    if (address) plot = await store.atAddress(address)
    if (card && address && !plot) {
      res.statusCode = 404
      return res.end()
    }
    res.setHeader('Content-Type', card ? 'image/png' : 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
    if (!card) res.setHeader('Content-Security-Policy', cityPolicy)
    if (!plot && address) res.setHeader('X-Robots-Tag', 'noindex')
    res.setHeader('Vercel-CDN-Cache-Control', plot || !address ? 'public,s-maxage=60' : 'public,s-maxage=3')
    const body = req.method === 'HEAD' ? undefined : card ? await cityPostcard(plot) : cityHTML(plot)
    return res.end(body)
  } catch {
    res.statusCode = 503
    res.setHeader('Cache-Control', 'private,no-store')
    res.setHeader('Content-Type', 'text/plain')
    return res.end('Open City is unavailable. Try again in a moment.')
  }
}
