// Run only on a disposable local server. No live addresses or external apps.
import { chromium } from 'playwright-core'
import { designFragment, firstPlan, districtOf, spotAt } from '../src/city/blueprint.js'
import assert from 'node:assert/strict'

const site = process.env.SITE || 'http://127.0.0.1:4178'
assert.match(site, /^http:\/\/127\.0\.0\.1:\d+$/)
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'})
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
    Object.defineProperty(navigator, 'share', { value: undefined, writable: true })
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
const cityMap = async (p, count) => {
  const trigger = button(p, 'City map')
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) await trigger.tap()
  else await trigger.click()
  const map = p.getByRole('dialog', { name: 'City map' })
  await map.locator('.city-block').first().waitFor()
  assert.equal(await map.locator('.city-change').count(), Math.min(count, 3))
  assert.equal(
    await map.locator('.city-totals strong').textContent(),
    count + (count === 1 ? ' building' : ' buildings'),
  )
  assert(await map.evaluate((el) => el.scrollWidth <= el.clientWidth))
  return map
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
const copyPreview = async (p, plan) => {
  await button(p, 'Share preview').press('Enter')
  await button(p, 'Link copied').waitFor()
  const link = await p.evaluate(() => navigator.clipboard.readText())
  assert.equal(link, site + '/city' + designFragment(plan))
  return link.slice(site.length)
}
const tryPreview = async (path, plan) => {
  const phone = await visitor(320)
  await phone.setViewportSize({ width: 320, height: 568 })
  const writes = []
  phone.on('request', (r) => {
    if (r.method() !== 'GET' || r.url().includes('design=')) writes.push(r.url())
  })
  const saved = () => phone.evaluate(() => localStorage.getItem('opentoken:city:draft'))
  await enter(phone, path)
  assert.equal(phone.url(), site + '/city')
  await phone.getByText('Your copy stays off the map until you publish.').waitFor()
  assert.equal(await saved(), null)
  await phone.reload()
  await button(phone, 'Code').tap()
  assert.deepEqual(JSON.parse(await phone.locator('#blueprint').inputValue()), plan)
  await button(phone, 'Design').tap()
  await phone.evaluate(() => {
    navigator.share = async () => {
      throw new DOMException('Dismissed', 'AbortError')
    }
  })
  await button(phone, 'Share preview').tap()
  assert.equal(await phone.evaluate(() => navigator.clipboard.readText()), '')
  assert.equal(await saved(), null)
  await button(phone, 'One less floor').tap()
  await phone.evaluate(() => {
    navigator.share = async (message) => (window.shared = message)
  })
  await button(phone, 'Share preview').tap()
  const changed = { ...plan, floors: plan.floors - 1 }
  assert.equal(await phone.evaluate(() => window.shared.url), site + '/city' + designFragment(changed))
  const before = await saved()
  assert.deepEqual(JSON.parse(before).building, changed)
  // Opening someone else's preview must leave the saved design alone.
  await enter(phone, path)
  await phone.waitForFunction(
    (floors) => document.querySelector('.counter output')?.value === String(floors),
    plan.floors,
  )
  assert.equal(await saved(), before)
  await phone.evaluate(() => {
    navigator.share = undefined
    navigator.clipboard.writeText = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  await button(phone, 'Share preview').tap()
  const manual = phone.getByLabel('Copy preview link')
  assert.equal(await manual.inputValue(), site + path)
  await checkPanel(phone)
  await button(phone, 'One less floor').tap()
  await manual.waitFor({ state: 'detached' })
  assert.equal(await phone.evaluate(() => localStorage.getItem('opentoken:city:home')), null)
  assert.deepEqual(writes, [])
  await phone.close()
}
try {
  const author = await visitor()
  const fetched = []
  author.on('request', (r) => {
    if (r.url().includes('/api/city?overview=')) fetched.push(r)
  })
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
  assert.equal(fetched.length, 0)
  const empty = await cityMap(author, 0)
  assert.match(await empty.locator('.city-caption').textContent(), /64 open/)
  assert.equal(fetched.length, 1)
  assert.equal(fetched[0].url(), site + '/api/city?overview=1')
  assert.equal(fetched[0].headers().referer, undefined)
  await author.keyboard.press('Escape')
  await empty.waitFor({ state: 'hidden' })
  assert.deepEqual(JSON.parse(await code.inputValue()), plan)
  await code.fill('{"raw":"bad"}')
  assert.equal(await button(author, 'Publish my building').isDisabled(), true)
  assert.equal(await button(author, 'Share preview').isDisabled(), true)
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
  await tryPreview(await copyPreview(author, plan), plan)
  await publish(author)
  const id = address(author)
  assert.ok(id > 0)
  const key = await author.evaluate(() => JSON.parse(localStorage.getItem('opentoken:city:home')).key)
  const own = await cityMap(author, 1)
  assert.equal(await own.locator('.city-flag').innerText(), 'Your building')
  assert.equal(await own.locator('.city-change strong').innerText(), 'No. ' + id)
  assert.ok(!fetched.some((r) => r.url().includes(key)))
  await button(author, 'Close city map').click()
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
  await friend.clock.install()
  const updates = []
  friend.on('request', (r) => {
    if (r.method() === 'GET' && r.url().includes('/api/city')) updates.push(r.url())
  })
  await enter(friend, '/city/' + id)
  await button(friend, 'Build next door').waitFor()
  assert.equal(await button(friend, 'Edit your building').count(), 0)
  await button(friend, 'Remix this design').click()
  await button(friend, 'Code').click()
  assert.deepEqual(JSON.parse(await friend.locator('#blueprint').inputValue()), plan)
  await copyPreview(friend, plan)
  await friend.locator('#blueprint').fill(JSON.stringify({ ...plan, feature: 'clock' }))
  await publish(friend)
  const house = address(friend)
  const a = spotAt(id),
    b = spotAt(house)
  assert.equal(districtOf(id), districtOf(house))
  assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1)
  const watching = await cityMap(friend, 2)
  updates.length = 0
  const second = await visitor(320)
  await enter(second, '/city/' + id + designFragment({ ...firstPlan, type: 'shop' }))
  assert.equal(await button(second, 'Shop').getAttribute('aria-pressed'), 'true')
  assert.equal(await button(second, 'Publish my building').isDisabled(), false)
  assert.ok(!second.url().includes('#design'))
  await publish(second)
  const third = address(second)
  assert.ok(third !== house && third !== id)
  await friend.clock.fastForward(31000)
  await watching.getByText('3 buildings', { exact: true }).waitFor()
  assert.deepEqual(updates, [site + '/api/city?overview=1'])
  await button(friend, 'Close city map').tap()
  await friend.locator('dialog.city-map').waitFor({ state: 'detached' })
  await friend.clock.runFor(100) // Flush the effect that resumes street updates.
  const street = friend.waitForResponse((r) => r.url().includes('/api/city?district='))
  await friend.clock.fastForward(33000)
  await street
  assert.equal(updates.filter((url) => url.includes('overview=')).length, 1)
  const shared = await cityMap(second, 3)
  await shared.getByText('No. ' + id, { exact: true }).tap()
  await second.locator('aside').getByRole('button', { name: 'My building' }).waitFor()
  assert.equal(address(second), id)
  const away = await cityMap(second, 3)
  await away.locator('.city-home').tap()
  await button(second, 'Edit your building').waitFor()
  assert.equal(address(second), third)
  await author.reload()
  await button(author, 'Edit your building').click()
  await button(author, 'Park').click()
  await button(author, 'Code').click()
  await copyPreview(author, JSON.parse(await code.inputValue()))
  await button(author, 'Save changes').click()
  await button(author, 'Edit your building').waitFor()
  assert.equal(address(author), id)
  const list = await cityMap(friend, 3)
  assert.match(await list.locator('.city-change').first().textContent(), /Edited/)
  assert.equal(await list.locator('.city-change strong').first().innerText(), 'No. ' + id)
  await button(friend, 'Close city map').click()
  const read = await friend.request.get(site + '/api/city?district=' + districtOf(id))
  const state = await read.json()
  assert.equal(state.plots.find((x) => x.address === id).building.type, 'park')
  assert.ok(!JSON.stringify(state).includes(key))
  await retire(friend)
  await retire(second)
  await retire(author)
  const closed = await cityMap(author, 0)
  assert.match(await closed.locator('.city-caption').textContent(), /61 open/)
  await button(author, 'Close city map').click()
  const archived = await author.request.get(site + '/city/card/' + id + '.png')
  assert.equal(archived.status(), 404)
  assert.deepEqual(errors, [])
  console.log('✓ Keyboard and phone preview links, refresh, cancellation and manual copy passed.')
  console.log(
    '✓ A desktop author published, a phone neighbor remixed the same building next door, and a third visitor imported a private design.',
  )
  console.log('✓ On-demand map, private drafts, refresh and cleanup, phone visits, and return home passed.')
  console.log('✓ Code validation, social card, editing, retirement and ownership passed.')
} finally {
  await browser.close()
}
