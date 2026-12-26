import { createCity } from '../city/art/index.js'
import { district, drawScene } from '../city/art/scene.js'
import { addressAt, blueprint, capacity, spotAt } from '../city/blueprint.js'

// Public repo addresses are one-based. Never pass repo fields through to the painter.
function plots(lots) {
  const map = new Map()
  if (!Array.isArray(lots)) return map
  for (const lot of lots.slice(0, capacity)) {
    const id = lot?.address
    if (!Number.isInteger(id) || id < 1 || id > capacity) continue
    const building = blueprint(lot.building)
    if (building) map.set(id, { ...spotAt(id), building })
  }
  return map
}

function frame(scene, { w, h }, focus) {
  if (focus) {
    const a = scene.addresses[focus - 1]
    // Reserve space above the roof for the pin and the map controls.
    const headroom = Math.min(100, h * 0.4)
    const scale = Math.min(1.8, w / 390, (h - headroom) / (a.height + 64))
    const offset = Math.max(a.height * 0.35, a.height + (headroom - h / 2) / scale)
    return { x: a.u, y: a.v - offset, scale }
  }
  // Frame actual rooftops and sidewalks, including unusually tall rear buildings.
  const built = scene.addresses.filter((a) => a.height)
  if (!built.length) return { x: 12, y: 422, scale: Math.min(w / 2140, h / 1310) }
  const left = Math.min(...built.map((a) => a.u)) - 126
  const right = Math.max(...built.map((a) => a.u)) + 126
  const top = Math.min(...built.map((a) => a.v - a.height)) - 65
  const bottom = Math.max(...built.map((a) => a.v)) + 95
  // If both coasts are built out, include the hilltops and railway piers too.
  const island = right - left > 1640
  const fit = island ? Math.min(w / 2050, h / 1460) : Math.min(1.8, w / (right - left), h / (bottom - top))
  // Keep buildings tappable on portrait screens. Pan to explore the outer blocks.
  const scale = Math.max(fit, Math.min(0.3, w / 1380, h / 1290))
  const y = island ? Math.min(460, top + h / (2 * scale)) : (top + bottom) / 2
  return { x: island ? 0 : (left + right) / 2, y, scale }
}

export function createSkyline(canvas, { lots, active, time, onSelect }) {
  let map = plots(lots)
  let selected = map.has(active) ? active : null
  let focus = selected
  const city = createCity(canvas, {
    lots: [...map.values()],
    selected: map.get(selected),
    time,
    readOnly: true,
    frame: (scene, view) => frame(scene, view, focus),
    onSelect: (point) => onSelect?.(addressAt(1, point)),
  })
  city.fit()
  return {
    update(changes) {
      const next = {}
      if ('time' in changes) next.time = changes.time
      if ('lots' in changes) {
        map = plots(changes.lots)
        next.lots = [...map.values()]
      }
      if ('active' in changes || next.lots) {
        const id = 'active' in changes ? changes.active : selected
        selected = map.has(id) ? id : null
        next.selected = map.get(selected)
        focus = selected
      }
      city.update(next)
      if ('selected' in next) city.fit()
    },
    home() {
      focus = null
      city.fit()
    },
    zoom: city.zoom,
    destroy: city.destroy,
  }
}

function caption(ctx, owner, count, night) {
  const label = '@' + owner
  const ink = night ? '#f2f8ff' : '#122035'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = ink
  ctx.font = '660 48px Geist, system-ui, sans-serif'
  const size = Math.min(48, (48 * 880) / ctx.measureText(label).width)
  ctx.font = '660 ' + size + 'px Geist, system-ui, sans-serif'
  ctx.fillText(label, 21, 561)
  ctx.font = '510 26px Geist, system-ui, sans-serif'
  ctx.fillStyle = night ? '#b2c8e5' : '#425572'
  ctx.fillText(count + (count === 1 ? ' public GitHub repo' : ' public GitHub repos'), 24, 603)
  ctx.textAlign = 'right'
  ctx.font = '510 22px Geist, system-ui, sans-serif'
  ctx.fillText('opentoken2.vercel.app/skyline', 1176, 603)
  ctx.font = '700 32px Geist, system-ui, sans-serif'
  ctx.fillStyle = ink
  ctx.fillText('OpenToken', 1176, 561)
  // The same mark as public/icon.svg, with no image or network dependency.
  ctx.translate(1176 - ctx.measureText('OpenToken').width - 48, 531)
  ctx.scale(0.65, 0.65)
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.lineWidth = 4.2
  ctx.strokeStyle = night ? '#89afff' : '#184ee9'
  ctx.beginPath()
  ctx.rect(10, 10, 44, 44)
  for (const i of [21, 32, 43]) {
    const bend = i === 32 ? 8 : 6
    ctx.moveTo(i, 10)
    ctx.bezierCurveTo(i, 25, i + bend, 39, i, 54)
    ctx.moveTo(10, i)
    ctx.bezierCurveTo(25, i, 39, i - bend, 54, i)
  }
  ctx.stroke()
}

// The link preview and the downloaded postcard share the same 1200×630 painting.
export function drawSkylineCard(ctx, { lots, owner, time }) {
  if (typeof owner !== 'string' || !/^[a-z0-9-]{1,39}$/i.test(owner))
    throw new Error('Invalid GitHub owner')
  const map = plots(lots)
  const scene = district({ lots: [...map.values()], readOnly: true })
  const size = { w: 1164, h: 484 }
  const night = time === 'night'
  ctx.save()
  ctx.fillStyle = night ? '#0c1830' : time === 'sunset' ? '#fff4e5' : '#fffdf8'
  ctx.fillRect(0, 0, 1200, 630)
  ctx.save()
  ctx.translate(18, 18)
  ctx.beginPath()
  ctx.rect(0, 0, size.w, size.h)
  ctx.clip()
  drawScene(ctx, scene, { ...size, ...frame(scene, size) }, time)
  ctx.restore()
  caption(ctx, owner, map.size, night)
  ctx.restore()
}

export async function skylineCard(options) {
  await document.fonts?.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  drawSkylineCard(canvas.getContext('2d', { alpha: false }), options)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not create your skyline image.'))),
      'image/png',
    ),
  )
}
