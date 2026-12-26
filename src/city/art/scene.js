import { building, height, house } from './buildings.js'
import { centre, ground, jetty, lotPoint, water, ys } from './coast.js'
import { lampPost, meadow, tree } from './gardens.js'
import { beacon, gate, radioTower, shrine, square, station, terminus, wheel } from './landmarks.js'
import { iso, paint } from './paint.js'
import { traffic } from './traffic.js'

export const address = (a) =>
  a && Number.isInteger(a.x) && Number.isInteger(a.y) && a.x >= 0 && a.x < 8 && a.y >= 0 && a.y < 8
    ? a.y * 8 + a.x
    : -1
export const spot = (id) => ({ x: id % 8, y: Math.floor(id / 8) })
export const start = { x: 5, y: 5 }

const venue = (color, shape, feature = 'none') =>
  building({
    wall: '#ffe5b4',
    roof: color,
    accent: '#d05335',
    floors: 2,
    style: shape,
    feature,
    type: 'shop',
  })
const civic = [
  venue('#467d85', 'hip'),
  venue('#bc4d32', 'gable'),
  venue('#345968', 'flat', 'clock'),
  venue('#ca7643', 'hip', 'garden'),
  venue('#376873', 'dome'),
]

function item(x, y, draw, key, w = 114, up = 165, down = 60) {
  const [u, v] = iso(x, y)
  return { u, v, draw, key, w, up, down }
}

function waterfront(push) {
  const add = (...args) => push(item(...args))
  // All permanent, public scenery lives between blocks or beyond the coastline.
  for (const y of ys) {
    for (const x of [452, 538]) {
      add(x, y + 8, (p) => lampPost(p, 0, 0), 'lamp', 34, 66, 27)
      add(x, y + 158, (p) => tree(p, 0, 0, 1.25, 1), 'leaf', 40, 68, 19)
    }
    for (const x of [8, 398, 594, 986]) add(x, y - 4, (p) => lampPost(p, 0, 0, 0.84), 'lowLamp', 30, 53, 25)
  }
  add(495, 60, square, 'plaza', 68, 94, 41)
  add(495, 156, (p) => house(p, civic[4]), 'public4')
  add(495, 314, shrine, 'pagoda', 114, 224)
  add(495, 406, gate, 'gate', 96, 126)
  add(495, 569, radioTower, 'radio', 86, 244)
  add(495, 672, square, 'plaza', 68, 94, 41)
  add(495, 836, station, 'station', 140, 169, 86)
  add(1048, 720, (p) => jetty(p, 1), 'pier', 191, 43, 117)
  add(1048, 896, (p) => jetty(p), 'shortPier', 153, 50, 108)
  add(1048, 226, (p) => jetty(p), 'shortPier', 153, 50, 108)
  add(1160, 1041, terminus, 'terminus', 96, 95, 72)
  add(-438, 1041, terminus, 'terminus', 96, 95, 72)
  add(1163, 720, beacon, 'beacon', 130, 166, 103)
  add(1123, 226, wheel, 'wheel', 111, 194, 85)
  for (let i = 0; i < 10; i++) {
    const x = i * 104 - 94
    if (i % 3 !== 1) {
      add(-117, x, (p) => house(p, civic[i % 5]), 'public' + (i % 5))
      add(x, -117, (p) => house(p, civic[(i + 3) % 5]), 'public' + ((i + 3) % 5))
    }
    for (let j = 0; j < 3; j++) {
      const size = 1.42 + j * 0.46,
        kind = (i + j) % 2 === 0 ? 5 : 2
      add(-157, x - 12 + j * 30, (p) => tree(p, 0, 0, size, kind), 'hill' + j + '_' + kind, 74, 147, 27)
      add(x + j * 32, -163, (p) => tree(p, 0, 0, size, kind), 'hill' + j + '_' + kind, 74, 147, 27)
    }
    add(x, -64, (p) => tree(p, 0, 0, 1.45, i % 2 ? 3 : 0), 'cherry' + (i % 2), 51, 91, 21)
    add(-62, x, (p) => tree(p, 0, 0, 1.45, i % 2 ? 3 : 0), 'cherry' + (i % 2), 51, 91, 21)
  }
  for (let i = 0; i < 7; i++) {
    add(1041, 36 + i * 139, (p) => lampPost(p, 0, 0), 'lamp', 34, 66, 27)
    add(30 + i * 144, 1013, (p) => lampPost(p, 0, 0), 'lamp', 34, 66, 27)
  }
}

export function district({ lots, selected, preview, readOnly }) {
  const plots = new Array(64)
  for (const lot of Array.isArray(lots) ? lots : []) {
    const k = address(lot)
    if (k >= 0 && lot.building) plots[k] = building(lot.building)
  }
  const requested = address(selected)
  const active = readOnly && !plots[requested] ? -1 : requested
  if (!readOnly && preview && active >= 0) plots[active] = building(preview)
  const fixed = [],
    addresses = []
  waterfront((obj) => fixed.push(obj))
  for (let id = 0; id < 64; id++) {
    const { x, y } = spot(id),
      b = plots[id]
    const obj = item(
      ...centre(x, y),
      b ? (p) => house(p, b) : (p) => meadow(p, id + 74),
      b ? 'lot' + JSON.stringify(b) : 'meadow' + id,
      b ? 128 : 108,
      b ? Math.max(102, height(b) + 46) : 90,
    )
    if (b || !readOnly) obj.id = id
    obj.height = b ? height(b) : 0
    fixed.push(obj)
    addresses.push(obj)
  }
  fixed.sort((a, b) => a.v - b.v)
  if (readOnly) {
    // A tall foreground structure can hide a building selected from a list.
    const target = addresses[active]
    if (target) {
      for (const obj of fixed) {
        const depth = obj.v - target.v
        if (
          depth > 0 &&
          Math.abs(obj.u - target.u) < 70 &&
          (obj.height ?? obj.up) > depth + target.height * 0.45
        )
          obj.obscures = true
      }
    }
    return { fixed, addresses, active, near: [] }
  }
  const centreId = active < 0 ? address(start) : active
  const distance = (n) => (n.u - addresses[centreId].u) ** 2 + 4 * (n.v - addresses[centreId].v) ** 2
  const near = addresses
    .filter(
      (a) =>
        !a.height &&
        a.id !== active &&
        !addresses.some(
          (b) => b.height && Math.abs(b.u - a.u) < 78 && b.v > a.v && b.v - a.v < b.height + 30,
        ),
    )
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 4)
  return { fixed, addresses, active, near }
}

const base = { u: 0, v: 0, key: 'ground', w: 1540, up: 230, down: 1250, draw: ground }
export function visible(obj, { x, y, w, h, scale }) {
  const rx = w / (scale * 2),
    ry = h / (scale * 2)
  return Math.abs(x - obj.u) < rx + obj.w && y - ry < obj.v + obj.down && y + ry > obj.v - obj.up
}
export function drawScene(ctx, scene, view, time, t = 0, blit, onGround) {
  const { w, h, x, y, scale } = view
  const p = paint(ctx, time)
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.scale(scale, scale)
  ctx.translate(-x, -y)
  const rx = w / (scale * 2),
    ry = h / (scale * 2)
  water(p, x - rx, y - ry, 2 * rx, 2 * ry, t)
  const draw = (obj) => {
    if (!visible(obj, view)) return
    if (blit && obj.key) blit(ctx, obj)
    else {
      ctx.save()
      ctx.translate(obj.u, obj.v)
      obj.draw(p)
      ctx.restore()
    }
  }
  draw(base)
  onGround?.()
  const moving = []
  traffic(t, (...values) => moving.push(item(...values)))
  const all = scene.fixed.concat(moving).sort((a, b) => a.v - b.v)
  for (const obj of all) draw(obj)
  ctx.restore()
}

export function drawHero(ctx, value, { time = 'day' } = {}) {
  const b = building(value)
  const focus = { x: 7, y: 7 }
  const [x, y] = lotPoint(focus.x, focus.y)
  const h = height(b)
  const scene = district({ lots: [{ ...focus, building: b }] })
  const view = { w: 1200, h: 630, x, y: y - h * 0.33, scale: Math.min(2.8, 505 / (h + 66)) }
  drawScene(ctx, scene, view, time)
}
