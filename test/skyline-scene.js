// Offline Chrome and server canvas checks. Run with node test/skyline-scene.js.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { firstPlan, spotAt } from '../src/city/blueprint.js'
import { district } from '../src/city/art/scene.js'
import { drawSkylineCard } from '../src/skyline/scene.js'

const lot = { address: 46, building: firstPlan }
const data = { owner: 'monterey-ai-labs', lots: [lot], time: 'day' }
const lots = [{ ...spotAt(46), building: firstPlan }]
const city = district({ lots })
assert.equal(city.near.length, 4)
assert.equal(city.addresses[0].id, 0)
const skyline = district({ lots, readOnly: true, selected: spotAt(1), preview: firstPlan })
assert.equal(skyline.active, -1)
assert.deepEqual(skyline.near, [])
assert.deepEqual(
  skyline.addresses.filter((a) => a.id !== undefined).map((a) => a.id),
  [45],
)

GlobalFonts.registerFromPath(
  resolve('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'),
  'Geist',
)
const ctx = createCanvas(1200, 630).getContext('2d')
function paint(changes) {
  drawSkylineCard(ctx, { ...data, ...changes })
  return Buffer.from(ctx.getImageData(18, 18, 1164, 484).data)
}
const day = paint()
assert.ok(day.equals(paint({ owner: 'a'.repeat(39) })))
assert.ok(!day.equals(paint({ time: 'sunset' })))
assert.ok(!day.equals(paint({ lots: [{ ...lot, building: { ...firstPlan, roof: '#003377' } }] })))
assert.throws(() => paint({ owner: 'invalid/owner' }))

const { outputFiles } = await build({
  entryPoints: ['src/skyline/scene.js'],
  format: 'iife',
  globalName: 'skyline',
  bundle: true,
  write: false,
})
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' },
)
try {
  for (const [width, height] of [
    [960, 600],
    [320, 252],
  ]) {
    const phone = width === 320
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: phone,
      isMobile: phone,
      deviceScaleFactor: phone ? 2 : 1,
      offline: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><canvas style="width:100%;height:100vh;display:block"></canvas>',
    )
    await page.addScriptTag({ content: outputFiles[0].text })
    await page.evaluate((data) => {
      window.canvas = document.querySelector('canvas')
      window.taps = []
      window.scene = skyline.createSkyline(canvas, { ...data, onSelect: (n) => taps.push(n) })
    }, data)
    const tap = (x = width / 2, y = height / 2) =>
      phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)
    await tap(8, height - 8)
    await tap()
    assert.deepEqual(await page.evaluate(() => taps), [46])

    // A six-storey foreground temple completely covers this little house.
    await page.evaluate((building) => {
      scene.update({
        lots: [
          { address: 19, building },
          { address: 28, building: { ...building, type: 'temple', floors: 6 } },
        ],
        active: 19,
      })
      scene.update({ time: 'night' })
    }, firstPlan)
    await tap()
    await page.evaluate(() => scene.update({ active: 28 }))
    await tap()
    assert.deepEqual(await page.evaluate(() => taps), [46, 19, 28])

    await page.evaluate((lots) => {
      scene.update({ lots })
      scene.home()
      scene.zoom(1.2)
    }, data.lots)
    await page.mouse.move(width / 2, height / 2)
    await page.mouse.down()
    await page.mouse.move(width / 2 + 70, height / 2 + 25, { steps: 3 })
    await page.mouse.up()
    await tap(width / 2 + 70, height / 2 + 25)
    assert.deepEqual(await page.evaluate(() => taps), [46, 19, 28, 46])
    const image = await page.evaluate(async (data) => {
      const blob = await skyline.skylineCard({ ...data, time: 'night' })
      const bitmap = await createImageBitmap(blob)
      scene.destroy()
      return [blob.type, bitmap.width, bitmap.height, canvas.style.touchAction]
    }, data)
    assert.deepEqual(image, ['image/png', 1200, 630, ''])
    await tap()
    assert.equal(await page.evaluate(() => taps.length), 4)
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('Skyline camera, repo selection and postcards passed on desktop, mobile and Node.')
} finally {
  await browser.close()
}
