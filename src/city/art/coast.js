import { iso, random } from './paint.js'
import { lawn } from './gardens.js'

// Eight blocks of four by two. No street, amenity, or landmark consumes an address.
export const xs = [0, 590]
export const ys = [0, 254, 508, 762]
export const avenues = [-28, 423, 567, 1018]
export const roads = [-28, 227, 481, 735, 990]
export const centre = (x, y) => [
  xs[Math.floor(x / 4)] + 50 + (x % 4) * 100,
  ys[Math.floor(y / 2)] + 50 + (y % 2) * 100,
]
export const lotPoint = (x, y) => iso(...centre(x, y))
export const railY = 1041
const sea = {
  day: ['#88e1d6', '#5bcec9', '#35b1c5', '#caffec', '#1fa0b8'],
  sunset: ['#f5c688', '#e2927d', '#987fa1', '#ffdea6', '#957294'],
  night: ['#296183', '#184362', '#142c4d', '#59aab0', '#113655'],
}

export function water(p, x, y, w, h, t) {
  const { ctx } = p
  const [top, mid, bottom, gleam, dark] = sea[p.time]
  const gradient = ctx.createLinearGradient(0, y, 0, y + h)
  gradient.addColorStop(0, top)
  gradient.addColorStop(0.6, mid)
  gradient.addColorStop(1, bottom)
  ctx.fillStyle = gradient
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4)
  // Horizontal ripples stay fixed in the world, with light only on the crests.
  for (let row = Math.floor(y / 48); row <= (y + h) / 48; row++) {
    const rng = random(1751 + row * 63)
    const phase = t * 0.54 + row
    for (let i = -18; i <= 18; i++) {
      const a = i * 130 + rng() * 102
      const b = row * 48 + rng() * 24
      const length = 15 + rng() * 58
      if (a < x - 100 || a > x + w || (a + b * 2 < 1400 && -a + b * 2 < 1400 && b > 270)) continue
      const offset = Math.cos(phase + i * 1.2)
      ctx.fillStyle = dark
      ctx.globalAlpha = 0.18
      ctx.fillRect(a, b, length, 2.4)
      ctx.fillStyle = gleam
      ctx.globalAlpha = 0.39 + offset * 0.3
      ctx.fillRect(a + 3 + offset * 6, b - 2, 0.63 * length, 1.7)
      ctx.fillRect(a + length * 0.78, b + 5, 11, 1.9)
      if (offset > 0.8) ctx.fillRect(a + length * 0.3, b - 5, 1.8, 7)
    }
  }
  ctx.globalAlpha = 1
}

function road(p, fixed, start, end, reverse) {
  const { rect, c } = p
  const band = (l, r, color) =>
    reverse
      ? rect(start, fixed + l, 0, end - start, r - l, color)
      : rect(fixed + l, start, 0, r - l, end - start, color)
  band(-20, 20, c('#a8b2ab'))
  band(-17, 17, c('#7d9095'))
  band(-15, 15, c('#82949b'))
  for (const side of [-1, 1]) band(side * 15 - 0.6, side * 15 + 0.6, c('#e6e5cc'))
  for (let n = start + 6; n < end - 12; n += 24) {
    if ((reverse ? avenues : roads).some((r) => Math.abs(n - r) < 30)) continue
    if (reverse) rect(n, fixed - 0.65, 0, 11, 1.3, c('#f3e8c8'))
    else rect(fixed - 0.65, n, 0, 1.3, 11, c('#f3e8c8'))
  }
}

function intersection(p, x, y) {
  const { rect, c } = p
  rect(x - 20, y - 20, 0, 40, 40, c('#82949b'))
  for (const s of [-1, 1]) {
    const a = s * 22 - 4.5
    for (let i = -13; i <= 13; i += 5) {
      if (y !== 990 || s === -1) rect(x + i, y + a, 0, 2.8, 8, c('#f0efda'))
      if (x !== 1018 || s === -1) rect(x + a, y + i, 0, 8, 2.8, c('#f0efda'))
    }
  }
}

function beachWall(p) {
  const { rect, c, face, edge } = p
  const a = -190,
    w = 1048,
    d = 1018
  for (const gap of [54, 27, 16, 8]) {
    const ink = p.night ? '#4e9aa8' : p.dusk ? '#ffcf96' : '#a1f0dd'
    p.ctx.globalAlpha = gap > 24 ? 0.19 : 0.48
    rect(a - gap, a - gap, -28, w - a + gap * 2, d - a + gap * 2, ink)
  }
  p.ctx.globalAlpha = 1
  edge(
    [
      [a, d, -28],
      [w, d, -28],
      [w, a, -28],
    ],
    p.night ? '#4194a3' : '#dcfff2',
    4,
  )
  face(
    [
      [a, d, 0],
      [w, d, 0],
      [w, d, -28],
      [a, d, -28],
    ],
    c('#997d69'),
  )
  face(
    [
      [w, a, 0],
      [w, d, 0],
      [w, d, -28],
      [w, a, -28],
    ],
    c('#786c67'),
  )
  for (const z of [-25, -14, -4])
    edge(
      [
        [a, d, z],
        [w, d, z],
        [w, a, z],
      ],
      c(z === -25 ? '#7b7363' : '#bb9f81'),
      1.9,
    )
  for (let i = a + 20; i < w - 12; i += 24) {
    edge(
      [
        [i, d, -5],
        [i, d, -14],
      ],
      c('#746c61'),
      1.4,
    )
    edge(
      [
        [i + 11, d, -14],
        [i + 11, d, -24],
      ],
      c('#746c61'),
      1.4,
    )
    if (i < d)
      edge(
        [
          [w, i, -5],
          [w, i, -14],
        ],
        c('#635b59'),
        1.4,
      )
  }
  rect(a, a, 0, w - a, d - a, c('#ded6c2'))
}

function tracks(p) {
  const { edge, rect, box, c } = p
  const y = railY
  for (let x = -444; x < 1160; x += 76) {
    p.shade(x + 6, y, 28, 11, 0.22, -27)
    box(x - 8, y - 12, -27, 16, 24, 27, '#a9967c')
    box(x - 11, y - 15, -9, 22, 30, 7, '#dad0af')
  }
  box(-444, y - 17, -6, 1612, 34, 7, '#597481', '#789099')
  for (let x = -438; x < 1164; x += 9) rect(x, y - 12, 1.3, 4.5, 24, c('#5a6060'))
  for (const dy of [-8, 8])
    edge(
      [
        [-442, y + dy, 2],
        [1164, y + dy, 2],
      ],
      c('#dedbc8'),
      2.6,
    )
  edge(
    [
      [-442, y + 16, 2],
      [1164, y + 16, 2],
    ],
    c('#f1cd81'),
    3.2,
  )
}

export function ground(p) {
  const { box, c, edge, rect } = p
  beachWall(p)
  for (const y of roads) road(p, y, -180, 1036, true)
  for (const x of avenues) road(p, x, -180, 1007, false)
  for (const x of avenues) for (const y of roads) intersection(p, x, y)
  // The paths separate neighbourhood gardens from through traffic.
  for (const x of xs)
    for (const y of ys) {
      box(x - 4, y - 4, -3, 408, 208, 3, '#d8c8a8', '#9acf6c')
      edge(
        [
          [x - 2, y + 202],
          [x + 402, y + 202],
          [x + 402, y - 2],
        ],
        c('#fbefcd'),
        2.6,
      )
    }
  // Every lawn is laid down first, so trees and shadows can cross an address.
  for (let i = 0; i < 64; i++) {
    const [x, y] = centre(i % 8, i >> 3)
    rect(x - 50, y - 50, 0, 100.4, 100.4, c(lawn(i + 74)))
  }
  for (const y of ys) {
    rect(449, y, 0, 92, 200, c('#a6d56e'))
    rect(453, y + 4, 0, 84, 192, c('#e7d3a7'))
    for (let j = 0; j < 10; j++)
      edge(
        [
          [453, y + 7 + j * 20],
          [537, y + 7 + j * 20],
        ],
        c('#ddc79b'),
        1.6,
      )
  }
  rect(-185, -185, 0, 1223, 129, c('#9dc66a'))
  rect(-185, -185, 0, 129, 1186, c('#abd875'))
  // Harbour bollards with a painted seawall and a coastal rail bridge.
  for (let y = -156; y < 1010; y += 20) {
    rect(1036, y, 0, 10, 2, c('#b7ad96'))
    if (y % 60 === 4) box(1041, y, 0, 5, 5, 4, '#626059')
  }
  tracks(p)
}

export function jetty(p, wide = 0) {
  const { box, rect, c } = p
  const end = wide ? 146 : 106
  p.shade(end * 0.56, 0, end * 0.72, 23, 0.21, -28)
  for (let i = 10; i < end; i += 26) {
    for (const j of [-13, 10]) box(i, j, -28, 5, 5, 24, '#765f53')
  }
  box(0, -14, -9, end, 28, 5, '#9e6844', '#c58754')
  for (let i = 1; i < end; i += 7) rect(i, -14, -4, 5, 28, c('#daa46c'))
  for (let i = 12; i < end; i += 26) for (const j of [-13, 10]) box(i, j, -6, 4, 4, 8, '#6b645c', '#fff0bd')
}
