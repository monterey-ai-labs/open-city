import { random, tau } from './paint.js'

const leaves = ['#55ad67', '#7abc59', '#368c77', '#ff9fb3', '#9ec846', '#34856c']
const crown = [
  [-0.45, -0.2, 0.62],
  [0.31, -0.24, 0.7],
  [-0.47, 0.28, 0.59],
  [0.48, 0.11, 0.63],
  [0.01, 0.52, 0.7],
]

export function tree(p, x, y, size = 1, kind = 0, z = 0) {
  const { c, shade, edge, oval, round } = p
  const leaf = leaves[kind % leaves.length]
  const h = 24 * size
  shade(x + size * 4, y - size * 5, 21 * size, 9 * size, 0.19, z)
  shade(x, y, 10 * size, 5 * size, 0.16, z)
  edge(
    [
      [x, y, z],
      [x, y, z + h],
    ],
    c('#865340', -0.24),
    3.3 * size,
  )
  if (kind === 5) {
    for (let i = 0; i < 3; i++)
      round(x, y, z + size * (6 + i * 10), size * (12 - i * 1.8), size * 24, leaf, 0, 7)
    return
  }
  edge(
    [
      [x, y, z + h * 0.45],
      [x - 8 * size, y, z + h * 0.7],
      [x - 9 * size, y, z + h * 0.89],
    ],
    c('#875745'),
    1.7 * size,
  )
  const r = 16 * size
  for (let i = 0; i < crown.length; i++) {
    const [u, v, s] = crown[i]
    const a = x + u * r * 0.5,
      b = y - u * r * 0.5,
      t = z + h + v * r
    oval(a, b, t, r * s, r * s * 0.92, c(leaf, -0.24 + v * 0.27 - u * 0.15))
    oval(
      a - size * 0.6,
      b + size * 0.6,
      t + 2.7 * size,
      r * s * 0.87,
      r * s * 0.73,
      c(leaf, v * 0.3 - u * 0.18),
    )
  }
  oval(x - 3 * size, y + 3 * size, z + h + 9 * size, 4.7 * size, 3.2 * size, c(leaf, 0.42))
  oval(x - 0.2 * size, y + 0.2 * size, z + h + 12 * size, 2.9 * size, 1.9 * size, c(leaf, 0.46))
  if (kind === 3) {
    for (let i = 0; i < 8; i++)
      oval(
        x + 5 * size * Math.sin(i * 4),
        y,
        z + h + size * 10 * Math.cos(i * 5),
        1.5 * size,
        1.45 * size,
        c('#fff1df'),
      )
  }
}

export function shrub(p, x, y, size = 1, flowers = false, z = 0) {
  const { oval, c, shade } = p
  shade(x, y, 12 * size, 5 * size, 0.17, z)
  oval(x, y, z + 4 * size, size * 10, size * 6, c('#3a8559'))
  oval(x - size, y + size, z + 7 * size, size * 8.7, size * 5.6, c('#6bbc50'))
  oval(x - 3 * size, y + 2 * size, z + 9 * size, size * 4.6, size * 2.4, c('#b4d953'))
  if (flowers)
    for (let i = 0; i < 5; i++)
      oval(
        x + Math.sin(i * 4) * size * 4,
        y,
        z + size * (7 + Math.cos(i * 4) * 3),
        size * 1.65,
        size * 1.5,
        c(i % 2 ? '#ff7466' : '#ffeca2'),
      )
}

export function bed(p, x, y, w, hex = '#b6704d') {
  p.box(x, y, 0, w, 8, 4, hex)
  for (let i = 6; i < w; i += 10) shrub(p, x + i, y + 4, 0.63, true, 4)
}

export function bench(p, x, y) {
  const { box } = p
  for (const i of [0, 16]) box(x + i, y, 0, 2.7, 6, 5, '#386168')
  box(x - 1, y, 5, 21, 7, 1.4, '#cd8752')
  box(x - 1, y, 7, 21, 1.8, 4.4, '#ed9e59')
}

export function lampPost(p, x, y, size = 1, z = 0) {
  const { edge, c, lamp, glow, box, oval } = p
  const h = z + size * 32,
    r = 3 * size
  oval(x, y, z, 4 * size, 2 * size, c('#395969'))
  edge(
    [
      [x, y, z],
      [x, y, h],
    ],
    c('#406273'),
    2 * size,
  )
  box(x - r, y - r, h, 2 * r, 2 * r, 6 * size, '#f1d88d')
  oval(x, y, h + r, 3.6 * size, 3.6 * size, lamp)
  box(x - r - 0.6, y - r - 0.6, h + 6 * size, r * 2 + 1.2, r * 2 + 1.2, 1.9 * size, '#344f63')
  glow(x, y, h + r, 28 * size)
  glow(x, y, z, 23 * size, undefined, 0.32)
}

export function pond(p, x, y, r) {
  const { oval, c, edge } = p
  oval(x, y, 0, r, r / 2, c('#e2da9a'))
  oval(x, y, 1, r * 0.88, r * 0.43, c('#308c98'))
  oval(x, y, 0, r * 0.85, r * 0.39, c('#62d4c7'))
  for (let i = 0; i < 3; i++) {
    const a = x - 0.3 * r + i * 0.14 * r
    edge(
      [
        [a, y, 0],
        [a + r * 0.08, y - r * 0.08, 0],
      ],
      c('#b3ece4'),
      1.4,
    )
  }
  for (let i = 0; i < 4; i++) {
    const a = x + Math.sin(i * 4) * r * 0.18,
      b = y - r * 0.26 + i * 3
    oval(a, b, 1, r * 0.17, r * 0.08, c(i % 2 ? '#82b451' : '#b3d35a'))
    if (i === 2) oval(a, b, 3, 2.5, 2.1, c('#ff99b2'))
  }
}

export function fountain(p, x, y, r) {
  const { c, round, edge, oval } = p
  round(x, y, 0, r, 6, '#e5d6bd', r, 16, '#5bbac3')
  round(x, y, 6, r * 0.84, 0.7, '#4dc1d2', r * 0.84, 16)
  round(x, y, 6, r * 0.18, r * 0.71, '#f5e4c2', r * 0.1, 8)
  round(x, y, 6 + r * 0.7, r * 0.14, r * 0.14, '#dfc99d', r * 0.37, 12, '#52c8d9')
  for (let i = 0; i < 8; i++) {
    const u = Math.sin((tau * i) / 8) * r * 0.69,
      v = Math.cos((tau * i) / 8) * r * 0.69
    const drop = [x + u, y + v, 7]
    edge(
      [[x + u * 0.36, y + v * 0.36, 7 + r * 0.84], [x + u * 0.73, y + v * 0.73, 7 + r * 0.75], drop],
      c('#a3edef'),
      1.8,
    )
    oval(...drop, 3, 1.4, c('#fff9e7'))
  }
  oval(x, y, r * 1.25, 3.9, 6, c('#adefe8'))
}

const grass = ['#a4d972', '#b4df78', '#aedf71', '#a8d972', '#bae27e', '#a6dc79']
export const lawn = (seed) => grass[seed % grass.length]

// A meadow marks unclaimed land, with trees around the edge and a clear centre.
// The flower clusters stay put as the visitor pans or picks a neighbouring lot.
export function meadow(p, seed) {
  const { c, edge, oval } = p
  const rng = random(seed * 379 + 67)
  const ground = lawn(seed)
  for (let i = 0; i < 10; i++) {
    const a = rng() * 73 - 38,
      b = rng() * 73 - 38
    oval(a, b, 0, 6 + 14 * rng(), 2 + rng() * 4.3, c(ground, i % 3 ? 0.14 : -0.055))
  }
  for (let i = 0; i < 17; i++) {
    const x = rng() * 89 - 44,
      y = rng() * 89 - 44
    const ink = c(ground, i % 3 ? -0.21 : 0.3)
    edge(
      [
        [x - 1, y, 1.8],
        [x, y],
        [x + 1, y, 2.1],
      ],
      ink,
      1.1,
    )
    if (i % 4 === 0) {
      oval(x, y, 1, 1.9, 1.6, c(i % 8 ? '#fff6d9' : '#ffb452'))
      oval(x + 3, y - 1, 1, 1.4, 1.3, c('#fff8d2'))
    }
  }
  const kind = [0, 2, 1, 5, 3, 4, 0, 3, 2, 1, 0, 5][seed % 12]
  const side = rng() > 0.5
  if ([88, 93, 107, 114, 121, 128].includes(seed)) {
    pond(p, -12, -2, 37)
    for (let i = 0; i < 5; i++) oval(-26 + i * 10, 25 + Math.sin(i) * 2, 0, 5.2, 2.5, c('#e7d6a5'))
    tree(p, 21, -26, 1.24, 3)
    shrub(p, 22, -12, 0.93, true)
  } else if (seed % 9 === 3) {
    for (let i = 0; i < 6; i++) oval(-38 + i * 12, 16 - i * 3, 0, 7, 3.4, c('#eedda9'))
    bench(p, -26, -3)
    tree(p, 18, -27, 1.29, 2)
    shrub(p, 26, -19, 1.32, true)
  } else if (seed % 7 === 0) {
    tree(p, 19, -22, 1.38, 5)
    tree(p, 32, -20, 0.99, 5)
    shrub(p, 24, -4, 1.33, true)
  }
  if (seed % 5 === 3) {
    for (let i = 0; i < 9; i++) {
      const a = -25 + rng() * 30,
        b = 25 + rng() * 12
      edge(
        [
          [a, b],
          [a, b, 3.8],
        ],
        c('#559a4e'),
        1.45,
      )
      oval(a, b, 4.2, 1.95, 1.85, c(i % 2 ? '#ff8664' : '#fff5c7'))
    }
  }
  if (seed % 5 !== 2) {
    const a = side ? -33 : 13,
      b = side ? 13 : -33
    if (seed % 3 === 0) tree(p, a - 6, b - 10, 0.76, kind === 3 ? 3 : 5)
    tree(p, a + 4, b + 6, rng() * 0.49 + 0.82, kind)
    shrub(p, a + 7, b + 13, 1, seed % 3 === 0)
  }
  if (seed % 4 === 1) tree(p, side ? 24 : -27, side ? -28 : 25, 0.61, kind === 3 ? 3 : 1)
  if (seed % 5 !== 3) shrub(p, 32, 23, rng() * 0.45 + 0.78, seed % 2 === 0)
}
