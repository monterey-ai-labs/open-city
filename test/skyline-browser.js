// The only GitHub response here is an offline replay of the sanitized sample.
// Live lookups and sending external links stay outside the automated tests.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { unpack } from '../src/skyline/snapshot.js'
const sample = JSON.parse(readFileSync('src/skyline/sample.json'))
const rows = sample.repos.map((repo) => ({
  name: repo.name,
  language: repo.language,
  owner: { login: sample.owner },
  full_name: sample.owner + '/' + repo.name,
  stargazers_count: repo.stars,
  size: repo.sizeKB,
  fork: repo.fork,
  archived: repo.archived,
  private: false,
  visibility: 'public',
}))
const site = process.env.SITE || 'http://127.0.0.1:4178'
assert.match(site, /^http:\/\/127\.0\.0\.1:\d+$/)
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' },
)
try {
  for (const width of [390, 1280, 320]) {
    const phone = width < 500
    const errors = [],
      calls = []
    const page = async (fail = false) => {
      const p = await browser.newPage({
        viewport: { width, height: width === 320 ? 568 : 820 },
        isMobile: phone,
        hasTouch: phone,
        serviceWorkers: 'block',
      })
      p.setDefaultTimeout(6900)
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) errors.push(m.text())
      })
      await p.addInitScript(() => {
        for (const k of ['clipboard', 'share']) Object.defineProperty(navigator, k, { value: undefined })
      })
      await p.route('**/*', async (r) => {
        const q = r.request(),
          url = new URL(q.url())
        if (url.origin === site || url.protocol === 'blob:') return r.continue()
        if (
          url.origin !== 'https://api.github.com' ||
          url.pathname !== '/users/' + sample.owner + '/repos'
        ) {
          errors.push(q.url())
          return r.abort()
        }
        for (const h of ['authorization', 'cookie', 'referer']) if (q.headers()[h]) errors.push(h)
        calls.push(url.href)
        return r.fulfill({
          status: fail ? 403 : 200,
          headers: { 'access-control-allow-origin': '*' },
          json: fail ? {} : rows,
        })
      })
      return p
    }
    const p = await page()
    const button = (name) => p.getByRole('button', { name, exact: true })
    const click = async (loc) => {
      await loc.scrollIntoViewIfNeeded()
      return phone ? loc.tap() : loc.click()
    }
    await p.goto(site + '/skyline')
    const canvas = p.locator('canvas')
    await canvas.waitFor()
    assert.equal(await p.locator('main h1').count(), 1)
    assert.equal(
      await p.getByRole('link', { name: 'Build a home in Open City' }).getAttribute('href'),
      '/city',
    )
    assert.equal(
      await p.getByRole('link', { name: /Source/ }).getAttribute('href'),
      'https://github.com/monterey-ai-labs/open-city',
    )
    assert.equal(await p.locator('.projects a').count(), sample.repos.length)
    await click(p.locator('.projects a').first())
    await click(button('Clear selection'))
    assert.equal(calls.length, 0)
    const field = p.getByLabel('GitHub username or profile URL')
    await field.fill('https://github.com.invalid/fake')
    await click(button('Map it'))
    await p.getByRole('alert').waitFor()
    assert.equal(calls.length, 0)
    await field.fill('https://github.com/' + sample.owner)
    await click(button('Map it'))
    await p.waitForURL('**/skyline#' + sample.owner)
    assert.equal(calls.length, 1)
    await click(button('night'))
    await p.getByLabel('Filter by project name').fill('FIRST-CHAIR')
    await click(p.locator('.projects a'))
    const project = sample.owner + '/first-chair'
    await p.locator('article h3').waitFor()
    assert.equal(await p.locator('article h3 a').getAttribute('href'), 'https://github.com/' + project)
    assert.equal(
      await p.locator('article a.primary').getAttribute('href'),
      'https://opentoken2.vercel.app/help#' + project,
    )
    assert.equal(
      await p.locator('article .buttons a').last().getAttribute('href'),
      'https://opentoken2.vercel.app/contribute/' + project,
    )
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await click(button('Share'))
    await p.locator('dialog img').waitFor()
    await click(button('Copy link'))
    const shared = new URL(await p.getByLabel('Public link').inputValue())
    assert.equal(shared.origin, site)
    assert.equal(shared.hash, '#first-chair')
    const code = shared.searchParams.get('v')
    assert.equal(unpack(code).time, 'night')
    assert.equal(unpack(code).lots.length, sample.repos.length)
    await click(p.locator('dialog summary'))
    await click(button('Copy Markdown'))
    const text = await p.getByLabel('README Markdown').inputValue()
    const target = site + '/skyline/' + sample.owner
    assert.ok(text.endsWith('(' + target + '.png?v=' + code + ')](' + target + '?v=' + code + ')'))
    assert.equal(await p.locator('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth), true)
    const download = p.waitForEvent('download')
    await click(p.locator('dialog a[download]'))
    const pic = readFileSync(await (await download).path())
    assert.deepEqual([pic.readUInt32BE(16), pic.readUInt32BE(20)], [1200, 630])
    await p.close()
    const other = await page()
    await other.goto(shared.href)
    await other.locator('article h3').waitFor()
    assert.equal(
      await other
        .locator('article h3 a')
        .innerText()
        .then((t) => t.trim()),
      'first-chair',
    )
    assert.equal(
      await other.getByRole('button', { name: 'night', exact: true }).getAttribute('aria-pressed'),
      'true',
    )
    assert.equal(
      await other.locator('meta[property="og:image"]').getAttribute('content'),
      target + '.png?v=' + code,
    )
    const image = await other.request.get(site + '/skyline/' + sample.owner + '.png?v=' + code)
    assert.equal(image.status(), 200)
    assert.equal((await other.request.get(shared.href.split('#')[0] + '&v=' + code)).status(), 404)
    assert.equal(
      (await other.request.get(site + '/skyline/' + sample.owner + '.png?v=invalid')).status(),
      404,
    )
    const png = await image.body()
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
    await click(other.getByRole('button', { name: 'Next project' }))
    assert.notEqual(await other.locator('article h3 a').innerText(), 'first-chair')
    await click(other.getByRole('button', { name: 'Fit city' }))
    await other.locator('article h3').waitFor({ state: 'detached' })
    assert.equal(calls.length, 2)
    await other.close()
    const offline = await page(true)
    await offline.goto(shared.href)
    await offline.getByRole('alert').waitFor()
    await offline.locator('.fallback img').evaluate((img) => img.decode())
    assert.equal(await offline.locator('.projects a').count(), 0)
    await click(offline.getByRole('button', { name: 'Show example' }))
    await offline.locator('canvas').waitFor()
    await offline.close()
    assert.deepEqual(errors, [])
    console.log(
      width,
      'profile lookup, filtering, issue links, share, PNG, Markdown, second browser and throttled fallback passed',
    )
  }
} finally {
  await browser.close()
}
