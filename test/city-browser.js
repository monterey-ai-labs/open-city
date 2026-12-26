// Run only on a disposable local server. No live addresses or external apps.
import { chromium } from 'playwright-core'
import { designFragment, firstPlan, districtOf, spotAt } from '../src/city/blueprint.js'
import assert from 'node:assert/strict'

const site = process.env.SITE || 'http://127.0.0.1:4178'
assert.match(site, /^http:\/\/127\.0\.0\.1:\d+$/)
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' },
)
const errors = []
const visitor = async (width = 1380) => {
  const phone = width < 500
  const page = await browser.newPage({
    viewport: { width, height: phone ? 816 : 854 },
    isMobile: phone,
    hasTouch: phone,
  })
  // Keep sharing inside the test context, away from the OS clipboard.
  await page.addInitScript(() => {
    let copy = ''
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (s) => {
          copy = s
        },
        readText: async () => copy,
      },
    })
  })
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (res) => {
    if (res.url().startsWith(site + '/api/city') && res.status() >= 500) errors.push('city ' + res.status())
  })
  await page.route('https://**/*', (r) => {
    errors.push('outbound request')
    return r.abort()
  })
  return page
}
const button = (page, name) => page.getByRole('button', { name, exact: true })
const address = (page) => +page.url().split('/').pop()
const checkPanel = async (p) =>
  assert.ok(
    await p.evaluate(
      () => document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight,
    ),
  )
const enter = async (page, path = '/city') => {
  await page.goto(site + path, { waitUntil: 'domcontentloaded' })
  await page.locator('canvas').waitFor()
  await checkPanel(page)
}
const publish = async (p) => {
  await button(p, 'Publish my building').click()
  await button(p, 'Edit your building').waitFor()
  await checkPanel(p)
}
const retire = async (p) => {
  await button(p, 'Remove building').click()
  await button(p, 'Remove it').click()
  await p.getByText('Your building was removed.').waitFor()
}
try {
  const author = await visitor()
  await enter(author)
  assert.equal(await button(author, 'Publish my building').isDisabled(), true)
  await button(author, 'Tower').click()
  await button(author, 'night').click()
  await button(author, 'One more floor').click()
  await button(author, 'Seaside').click()
  await button(author, 'Code').click()
  const code = author.locator('#blueprint')
  const plan = JSON.parse(await code.inputValue())
  assert.equal(plan.floors, 5)
  assert.equal(plan.type, 'tower')
  await code.fill('{"raw":"bad"}')
  assert.equal(await button(author, 'Publish my building').isDisabled(), true)
  await code.fill(JSON.stringify(plan))
  await button(author, 'Codex or Claude').click()
  await author.locator('#describe').fill('Build a small home for a gardener.')
  const app = author.getByRole('link', { name: 'Codex', exact: true })
  assert.ok((await app.getAttribute('href')).startsWith('codex://new?'))
  const request = new URL(await app.getAttribute('href')).searchParams.get('prompt')
  assert.ok(request.includes('for a gardener.'))
  assert.ok(request.includes(designFragment(plan)))
  assert.ok(!request.includes('key='))
  await author.locator('#imported').fill(JSON.stringify(plan))
  await publish(author)
  const id = address(author)
  assert.ok(id > 0)
  const key = await author.evaluate(() => JSON.parse(localStorage.getItem('opentoken:city:home')).key)
  await button(author, 'Invite a neighbor').click()
  await button(author, 'Address copied').waitFor()
  const link = await author.evaluate(() => navigator.clipboard.readText())
  assert.equal(link, site + '/city/' + id)
  const meta = await author.request.get(link)
  const body = await meta.text()
  assert.ok(body.includes('/city/card/' + id + '.png?v=1'))
  assert.ok(!body.includes(key))
  const png = await author.request.get(site + '/city/card/' + id + '.png')
  assert.equal(png.status(), 200)
  const pixels = await png.body()
  assert.equal(pixels.readInt32BE(16), 1200)
  assert.equal(pixels.readInt32BE(20), 630)
  const friend = await visitor(390)
  await enter(friend, '/city/' + id)
  await button(friend, 'Build next door').waitFor()
  assert.equal(await button(friend, 'Edit your building').count(), 0)
  await button(friend, 'Remix this design').click()
  await button(friend, 'Code').click()
  assert.deepEqual(JSON.parse(await friend.locator('#blueprint').inputValue()), plan)
  await friend.locator('#blueprint').fill(JSON.stringify({ ...plan, feature: 'clock' }))
  await publish(friend)
  const house = address(friend)
  const a = spotAt(id),
    b = spotAt(house)
  assert.equal(districtOf(id), districtOf(house))
  assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1)
  const second = await visitor(320)
  await enter(second, '/city/' + id + designFragment({ ...firstPlan, type: 'shop' }))
  assert.equal(await button(second, 'Shop').getAttribute('aria-pressed'), 'true')
  assert.equal(await button(second, 'Publish my building').isDisabled(), false)
  assert.ok(!second.url().includes('#design'))
  await publish(second)
  const third = address(second)
  assert.ok(third !== house && third !== id)
  await author.reload()
  await button(author, 'Edit your building').click()
  await button(author, 'Park').click()
  await button(author, 'Save changes').click()
  await button(author, 'Edit your building').waitFor()
  assert.equal(address(author), id)
  const read = await friend.request.get(site + '/api/city?district=' + districtOf(id))
  const state = await read.json()
  assert.equal(state.plots.find((x) => x.address === id).building.type, 'park')
  assert.ok(!JSON.stringify(state).includes(key))
  await retire(friend)
  await retire(second)
  await retire(author)
  const archived = await author.request.get(site + '/city/card/' + id + '.png')
  assert.equal(archived.status(), 404)
  assert.deepEqual(errors, [])
  console.log(
    '✓ A desktop author published, a phone neighbor remixed the same building next door, and a third visitor imported a private design.',
  )
  console.log('✓ Code validation, social card, editing, retirement and ownership passed.')
} finally {
  await browser.close()
}
