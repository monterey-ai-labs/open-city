import { clamp } from './paint.js'
import { bed, bench, pond, shrub, tree } from './gardens.js'

export const types = ['house', 'shop', 'tower', 'temple', 'park']
export const styles = ['gable', 'hip', 'flat', 'dome']
export const features = ['garden', 'sign', 'solar', 'balcony', 'clock', 'none']

const color = (v, fallback) => (typeof v === 'string' && /^#[a-f0-9]{6}$/i.test(v) ? v : fallback)
export function building(value) {
  const b = value || {}
  return {
    type: types.includes(b.type) ? b.type : 'house',
    style: styles.includes(b.style) ? b.style : 'gable',
    floors: Number.isInteger(b.floors) ? clamp(b.floors, 1, 6) : 2,
    wall: color(b.wall, '#fff0cd'),
    roof: color(b.roof, '#eb5a42'),
    accent: color(b.accent, '#147774'),
    feature: features.includes(b.feature) ? b.feature : 'garden',
  }
}

const floorHeight = (b, i) =>
  b.type === 'park' ? 19 : b.type === 'temple' ? 32 : b.type === 'shop' && !i ? 35 : 28
const baseHeight = (b) => (b.type === 'temple' || b.type === 'park' ? 8 : 3)
const radius = (b, i) => {
  switch (b.type) {
    case 'tower':
      return i === 0 ? 33 : 27 - 1.5 * Math.floor(i / 2)
    case 'shop':
      return i ? 30 : 33
    case 'temple':
      return 29 - i * 2.3
    case 'park':
      return 21 - i
    default:
      return 28
  }
}
export function height(b) {
  let h = baseHeight(b)
  for (let i = 0; i < b.floors; i++) h += floorHeight(b, i)
  return h + { gable: 26, hip: 24, flat: 8, dome: 32 }[b.style] + (b.type === 'temple' ? 14 : 0)
}

function roofTop(p, b, r, z) {
  const { c, face, edge, round, box } = p
  const { roof, style, type } = b
  const l = -r - 4,
    h = r - 4,
    a = -4
  const peak = z + Math.min(22, r * 0.74)
  box(l, l, z - 3, 2 * r, 2 * r, 3, roof)
  if (style === 'gable') {
    const ridge = [a, h, peak],
      back = [a, l, peak]
    face([[l, l, z], [l, h, z], ridge, back], c(roof, 0.16))
    face([[h, l, z], [h, h, z], ridge, back], c(roof, -0.13))
    face([[l, h, z], [h, h, z], ridge], c(b.wall, 0.08))
    for (let i = 1; i < 9; i++) {
      const x = h - (i * r) / 9,
        t = z + ((peak - z) * i) / 9
      edge(
        [
          [x, l, t],
          [x, h, t],
        ],
        c(roof, -0.28),
        0.95,
      )
    }
    edge(
      [
        [l, h, z],
        [a, h, peak],
        [h, h, z],
      ],
      c(roof, -0.23),
      5,
    )
    edge(
      [
        [l, h, z + 2],
        [a, h, peak + 2],
        [h, h, z + 2],
      ],
      c(roof, 0.1),
      3.1,
    )
    edge(
      [
        [a, l, peak + 2],
        [a, h, peak + 2],
      ],
      c(roof, 0.24),
      3.4,
    )
    const vent = c(b.accent, -0.22)
    for (let i = 0; i < 3; i++) {
      const d = 5.6 - i * 1.1
      edge(
        [
          [a - d, h, z + 4 + i * 2.7],
          [a + d, h, z + 4 + i * 2.7],
        ],
        vent,
        1.65,
      )
    }
    if (type === 'house') {
      box(a + 9, l + 7, z + 9, 8, 9, 16, b.wall)
      box(a + 8, l + 6, z + 25, 10, 11, 3, '#b65f42', '#554745')
    }
  } else if (style === 'hip') {
    const f = type === 'temple' ? 5 : 0
    const A = [l, l, z + f],
      B = [h, l, z + f],
      C = [h, h, z + f],
      D = [l, h, z + f]
    const P = [a, a - r * 0.32, peak],
      Q = [a, a + r * 0.32, peak]
    face([A, D, Q, P], c(roof, 0.2))
    face([A, B, P], c(roof))
    face([B, C, Q, P], c(roof, -0.17))
    face([D, C, Q], c(roof, 0.14))
    for (let i = 1; i < 7; i++) {
      const x = l + (i * 2 * r) / 7
      edge(
        [
          [h, x, z + f],
          [a, a + (x - a) * 0.32, peak],
        ],
        c(roof, -0.26),
        0.85,
      )
    }
    edge([B, P, Q, D], c(roof, 0.26), 2.6)
    edge([C, Q], c(roof, 0.17), 2)
    edge([D, C, B], c(roof, -0.32), 2.6)
  } else if (style === 'flat') {
    box(l, l, z, 2 * r, 2 * r, 4, roof)
    p.rect(l + 4, l + 4, z + 4, 2 * r - 8, 2 * r - 8, c(roof, -0.13))
    box(l + 6, l + 6, z + 4, r * 0.54, r * 0.42, 5, b.wall)
    p.oval(l + 12, l + 12, z + 9, 4, 2, c(b.accent, -0.37))
    box(h - 6, l + 5, z + 4, 2, 2, 10, b.accent)
    edge(
      [
        [h - 5, l + 1, z + 14],
        [h - 5, l + 11, z + 14],
      ],
      c(b.accent, -0.15),
      1.3,
    )
  } else {
    round(a, a, z, r * 0.9, 5, b.accent, r * 0.9, 14)
    let t = 0
    const amp = r * 0.8
    for (let i = 1; i <= 6; i++) {
      const q = (i * Math.PI) / 12
      round(
        a,
        a,
        z + 5 + amp * Math.sin(t),
        r * 0.89 * Math.cos(t),
        amp * (Math.sin(q) - Math.sin(t)),
        roof,
        r * 0.89 * Math.cos(q),
        14,
      )
      t = q
    }
    round(a, a, z + 4 + amp, 3, 5, '#e6b356', 1, 8)
  }
  if (type === 'temple') {
    const t = style === 'flat' ? z + 3 : style === 'dome' ? z + 5 + r * 0.8 : peak
    round(a, a, t, 3.2, 16, '#da9c47', 0.4, 8)
    for (let i = 0; i < 3; i++) round(a, a, t + i * 4, 4.4 - i, 1.5, '#ffcf5e', 3 - i, 8)
  }
}

function panel(p, side, plane, a, z, w, h, ink) {
  const points = side
    ? [
        [plane, a, z],
        [plane, a + w, z],
        [plane, a + w, z + h],
        [plane, a, z + h],
      ]
    : [
        [a, plane, z],
        [a + w, plane, z],
        [a + w, plane, z + h],
        [a, plane, z + h],
      ]
  p.face(points, ink)
}
function windows(p, b, r, z, h, level, side) {
  const { c, night, dusk, lamp, glow } = p
  const pane = (a, t, w, d, ink) => panel(p, side, r - 4, a, t, w, d, ink)
  const width = r * 2
  const lo = -r - 4
  const tower = b.type === 'tower',
    shop = b.type === 'shop' && !level
  const n = tower ? 5 : shop ? 4 : 3
  const padding = tower ? 3.5 : 5
  const jump = (width - padding * 2) / n
  const bottom = tower || shop ? z + 3 : z + 6,
    top = z + h - 7
  const trim = c(b.accent, side ? -0.21 : 0.03)
  const frame = c(b.wall, 0.32)
  const dim = c('#194459', side ? -0.25 : 0)
  if (tower || shop) pane(lo + padding - 1, bottom - 1, width - padding * 2 + 2, top - bottom + 2, dim)
  for (let i = 0; i < n; i++) {
    const a = lo + padding + jump * i
    const openDoor = !level && !side && i === 1
    const base = openDoor ? z : bottom
    const w = jump - (tower || shop ? 1.4 : 4)
    const lit = (night || dusk) && (i * 7 + level * 5 + (side ? 1 : 0)) % 4 !== (night ? 3 : 1)
    const glass = lit ? lamp : c(tower ? '#4495ac' : '#407789', side ? -0.14 : 0.03)
    if (openDoor) {
      pane(a - 1.5, z, w + 3, h - 5, trim)
      pane(a + 0.7, z, w - 1.4, h - 6, dim)
      pane(a + 1.5, z + 7, w - 3, h - 16, glass)
      pane(a + 1.4, z + 5, 1.6, 1.6, c('#ffe29c'))
      continue
    }
    if (!shop && !tower) {
      pane(a - 1.8, base - 1.7, w + 3.6, top - base + 3.4, trim)
      pane(a - 0.5, base - 0.5, w + 1, top - base + 1, dim)
      pane(a - 2.4, base - 2.5, w + 4.8, 1.8, frame)
    }
    pane(a, base, w, top - base, glass)
    if (lit && !side && !tower) glow(a + w / 2, r - 4, (top + base) / 2, 15, undefined, 0.25)
    if (!lit) pane(a + 1, top - 4, w - 2, 3, c('#c9f1ef', side ? -0.36 : -0.16))
    if (!tower && !shop) {
      pane(a + w * 0.48, base, 0.9, top - base, frame)
      pane(a, base + (top - base) * 0.55, w, 0.8, frame)
    } else if (tower) {
      pane(a - 1.1, base, 1, top - base, trim)
      pane(a + 1, base + 1, w - 2, 2.5, c(b.accent, side ? -0.15 : 0.16))
    }
  }
  pane(lo, z + h - 4, width, 4, 'rgba(32,35,47,0.20)')
}

function awning(p, b, r, z) {
  const { face, box, c } = p
  const n = 11,
    w = (2 * r + 4) / n,
    front = r - 4
  for (let i = 0; i < n; i++) {
    const a = -r - 6 + w * i
    const color = i % 2 ? '#fff3d7' : b.accent
    face(
      [
        [a, front, z],
        [a + w + 0.25, front, z],
        [a + w + 0.25, front + 12, z - 7],
        [a, front + 12, z - 7],
      ],
      c(color, 0.15),
    )
    box(a, front + 11, z - 11, w, 1, 4, color)
  }
}

function pavilion(p, b, r, z, h, top) {
  const { box, round, c, oval } = p
  const temple = b.type === 'temple'
  const l = -r - 4,
    a = r - 4
  for (const x of [l, a - 3]) for (const y of [l, a - 3]) box(x, y, z, 3, 3, h, b.accent)
  if (temple) {
    box(l + 5, l + 5, z, 2 * r - 10, 2 * r - 10, h, b.wall)
    for (const side of [false, true]) {
      const size = r * 2 - 18
      panel(p, side, a - 5, l + 9, z + 1, size, h - 7, c('#6a4137'))
      for (let i = 0; i < 4; i++) {
        panel(
          p,
          side,
          a - 5,
          l + 10 + (i * size) / 4,
          z + 7,
          size / 4 - 1.5,
          h - 15,
          p.night ? p.lamp : c('#fedb91', side ? -0.12 : 0),
        )
      }
      panel(p, side, a - 5, l + 9, z + h - 13, size, 1.1, c('#6a4137'))
    }
  } else {
    box(l + 5, l + 5, z, 2 * r - 10, 2 * r - 10, 3, b.wall)
    if (!top) box(l + 9, l + 8, z, 5, 5, h, b.wall)
  }
  for (const x of [l + 4, a - 4]) {
    oval(x, a, z + h - 10, 3.9, 5.5, c('#fa6543'))
    oval(x, a, z + h - 9, 2.5, 3.8, p.night ? p.lamp : c('#ffb85e'))
    p.glow(x, a, z + h - 9, 13)
  }
  box(l, a - 2, z + h - 5, 2 * r, 2, 4, b.accent)
  if (!top) {
    const u = r + 6
    box(-u - 4, -u - 4, z + h - 3, 2 * u, 2 * u, 3, b.roof)
    if (temple) {
      const e = a + 6,
        f = l - 6,
        bottom = z + h,
        top = bottom + 8
      p.face(
        [
          [f, e, bottom],
          [e, e, bottom],
          [e - 10, e - 10, top],
          [f + 10, e - 10, top],
        ],
        c(b.roof, 0.12),
      )
      p.face(
        [
          [e, f, bottom],
          [e, e, bottom],
          [e - 10, e - 10, top],
          [e - 10, f + 10, top],
        ],
        c(b.roof, -0.13),
      )
      p.edge(
        [
          [f, e, bottom + 3],
          [f + 6, e, bottom],
          [e - 6, e, bottom],
          [e, e, bottom + 3],
          [e, e - 6, bottom],
          [e, f + 6, bottom],
          [e, f, bottom + 3],
        ],
        c(b.roof, 0.28),
        2.4,
      )
    }
  }
}

function detail(p, b, r, z, h, roofZ) {
  const { box, c, edge, oval, face } = p
  const front = r - 4,
    x = -4
  if (b.feature === 'clock') {
    const t = z + h * 0.51
    oval(x, front + 3, t, 11, 11, c(b.accent, -0.18))
    oval(x, front + 3, t, 8.8, 8.8, p.lamp)
    edge(
      [
        [x, front + 3, t + 6],
        [x, front + 3, t],
        [x + 4, front - 1, t + 5],
      ],
      c('#203449'),
      1.95,
    )
    oval(x, front + 3, t, 1.2, 1.2, c('#df603b'))
  } else if (b.feature === 'balcony') {
    const y = front + 1,
      w = Math.min(32, 2 * r)
    box(x - w / 2, y, z + 1, w, 11, 2.8, b.wall)
    box(x - w / 2, y + 9, z + 10, w, 2, 2, b.accent)
    for (let i = 0; i <= 6; i++) box(x - w / 2 + (w * i) / 6, y + 9, z + 3, 1.3, 1.3, 8, b.accent)
    shrub(p, x - w / 2 + 4, y + 4, 0.58, true, z + 5)
  } else if (b.feature === 'sign') {
    const x = front - 4,
      t = z + h - 7
    edge(
      [
        [x, front, t],
        [x + 1, front + 17, t],
        [x + 1, front + 17, t - 6],
      ],
      c('#374454'),
      2.3,
    )
    box(x - 2, front + 9, t - 23, 4, 16, 18, b.accent)
    oval(x + 2, front + 16, t - 14, 5.7, 6, p.lamp)
    oval(x + 2, front + 16, t - 14, 2.8, 2.8, c(b.roof))
    p.glow(x + 2, front + 16, t - 14, 14)
  } else if (b.feature === 'solar') {
    const slope = b.style === 'flat' ? 0.21 : 0.62
    const t = roofZ + (b.style === 'flat' ? 13 : b.style === 'dome' ? 33 : 24)
    const w = Math.min(22, r * 0.74),
      d = 1.4 * w
    const point = (u, v) => [u, -4 + v - d / 2, t - u * slope]
    const corner = [point(0, 0), point(w, 0), point(w, d), point(0, d)]
    face(corner, c('#244887'))
    edge([...corner, corner[0]], c('#cce2eb'), 1.8)
    for (let i = 1; i < 3; i++) edge([point((i * w) / 3, 0), point((i * w) / 3, d)], c('#8fc4ed'), 1.2)
    for (let i = 1; i < 4; i++) edge([point(0, (i * d) / 4), point(w, (i * d) / 4)], c('#8fc4ed'), 1.2)
  }
}

export function house(p, b) {
  const { c, box, rect, shade } = p
  const park = b.type === 'park',
    temple = b.type === 'temple'
  const r = radius(b, 0)
  if (park) {
    pond(p, -16, 29, 26)
    tree(p, 20, -31, 1.08, 3)
    tree(p, -34, -30, 1.31, 5)
    bench(p, -38, 8)
  } else {
    rect(-r - 9, -r - 9, 0, 2 * r + 10, 2 * r + 10, c('#e8d9bb'))
    rect(-13, 0, 0, 18, 50, c('#f6e9d4'))
    if (!temple) tree(p, -39, -20, 1.06, 1)
  }
  const h = height(b)
  const cast = Math.min(46, h * (p.dusk ? 0.46 : 0.22))
  shade(cast * 0.55, -cast * 0.55, r * 1.55 + cast * 0.52, r * 0.83, 0.19)
  shade(-3, -4, r * 1.5, r * 0.87, 0.19)
  const base = baseHeight(b)
  box(-r - 7, -r - 7, 0, r * 2 + 6, r * 2 + 6, base, temple ? '#bba589' : '#c7c8b4')
  if (temple || park)
    for (let i = 0; i < 4; i++) box(-14, r - 1 + i * 3, 0, 23, 3, base - i * 1.9, '#dac9a8')
  let z = base
  for (let i = 0; i < b.floors; i++) {
    const w = radius(b, i),
      h = floorHeight(b, i),
      top = i === b.floors - 1
    const a = -w - 4
    if (temple || park) pavilion(p, b, w, z, h, top)
    else {
      box(a, a, z, w * 2, w * 2, h, b.wall)
      windows(p, b, w, z, h, i, true)
      windows(p, b, w, z, h, i, false)
      if (!top)
        box(
          a - 1.5,
          a - 1.5,
          z + h - 2.8,
          w * 2 + 3,
          w * 2 + 3,
          2.8,
          b.type === 'tower' ? b.wall : b.accent,
        )
      if (!i && b.type === 'shop') awning(p, b, w, z + h - 4)
    }
    z += h
  }
  const top = radius(b, b.floors - 1)
  roofTop(p, b, top + (temple ? 8 : 5), z)
  const last = floorHeight(b, b.floors - 1)
  detail(p, b, top, z - last, last, z)
  if (b.feature === 'garden') {
    bed(p, -37, 32, 26)
    bed(p, 10, 32, 26)
    tree(p, 34, 11, 0.92, 3)
  } else if (park) {
    tree(p, 34, 7, 1.13, 1)
    shrub(p, 31, 25, 1, true)
  } else {
    shrub(p, 31, 18, 0.91)
    shrub(p, -27, 33, 0.78, true)
  }
}
