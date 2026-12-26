import { railY, roads } from './coast.js'

function wheels(p, length, y, r, z) {
  for (const i of [-1, 1]) {
    p.oval(length * i, y, z, r, r, p.c('#243841'))
    p.oval(length * i, y, z, r * 0.55, r * 0.55, p.c('#b9b39d'))
  }
}

function car(p, color) {
  const { box, c, oval } = p
  p.shade(1, -2, 18, 7, 0.37)
  box(-11, -6, 2, 22, 12, 6, color)
  box(-7, -5.5, 8, 13, 11, 5, '#285566')
  box(-8, -6, 13, 15, 12, 1.6, color)
  box(-1, 5.5, 8, 1.6, 0.8, 5, color)
  wheels(p, 6.6, 6.1, 3.1, 3)
  for (const i of [-3, 3]) {
    oval(11, i, 5, 1.45, 1.45, p.lamp)
    p.glow(11, i, 5, 9)
  }
  oval(-9, 6.1, 6, 1.4, 1.4, c('#eb5441'))
}

function train(p, i) {
  const { c, box, edge, oval } = p
  const color = i % 2 ? '#f8e8c3' : '#fff4d2'
  p.shade(0, -1, 67, 21, 0.26, 3)
  box(-42, -8, 4, 84, 16, 5, '#2b4858')
  wheels(p, 33, 10, 4, 5)
  box(-48, -12, 8, 96, 24, 23, color)
  box(-47, -12, 10, 95, 25, 4, '#ee5839')
  box(-47, -13, 30, 94, 26, 4, '#6a8587')
  for (let k = 0; k < 8; k++) {
    const x = -45 + k * 11.4
    if (k === 1 || k === 6) {
      box(x, 12, 9, 8, 0.5, 20, '#7b9190')
      box(x + 0.8, 12.6, 13, 6.6, 0.5, 14, color)
    }
    box(x + 0.6, 13, 17, 8, 0.6, 10, '#214959')
    if (p.night)
      p.face(
        [
          [x + 1, 14, 17],
          [x + 8, 14, 17],
          [x + 8, 14, 26],
          [x + 1, 14, 26],
        ],
        p.lamp,
      )
    edge(
      [
        [x + 1, 13, 25],
        [x + 7, 13, 25],
      ],
      p.night ? p.lamp : c('#78a5b1'),
      1.8,
    )
  }
  for (const x of [-31, 16]) {
    box(x, -6, 34, 17, 12, 3, '#aab4ac')
    for (let i = 0; i < 4; i++)
      edge(
        [
          [x + i * 3 + 4, -4, 37],
          [x + i * 3 + 4, 4, 37],
        ],
        c('#6c8387'),
        1.3,
      )
  }
  box(47, -11, 16, 2, 22, 13, '#294b62')
  box(49, -0.6, 15, 1, 1.2, 15, color)
  if (i === 0 || i === 3) {
    for (const k of [-8, 8]) {
      oval(49, k, 14, 2, 2, p.lamp)
      p.glow(49, k, 14, 16)
    }
  }
}

function boat(p, large, time) {
  const { face, c, edge, box, oval } = p
  const r = large ? 39 : 27
  p.shade(4, 1, r * 1.26, r * 0.44, 0.17, -28)
  for (const d of [-1, 1]) {
    const y = d * r * 0.3
    edge(
      [
        [-r - 23 + 3 * Math.sin(time), y * 2, -28],
        [-r, y, -28],
        [r - 5, 0, -28],
      ],
      c('#d5f6e7'),
      3,
    )
    edge(
      [
        [-r - 9, y * 1.32, -28],
        [-r - 14, y * 1.6, -28],
      ],
      c('#d6fff4'),
      1.8,
    )
  }
  face(
    [
      [-r, -10, -19],
      [r * 0.61, -11, -19],
      [r, 0, -19],
      [r * 0.5, 10, -19],
      [-r, 10, -19],
    ],
    c('#f9d097'),
  )
  face(
    [
      [-r, 10, -19],
      [r * 0.5, 10, -19],
      [r * 0.4, 10, -27],
      [-r + 4, 9, -27],
    ],
    c('#fff6db'),
  )
  face(
    [
      [r * 0.5, 10, -19],
      [r, 0, -19],
      [r * 0.65, 0, -27],
      [r * 0.4, 10, -27],
    ],
    c('#a5b2af'),
  )
  if (large) {
    box(-22, -9, -19, 34, 18, 17, '#fff5d6')
    box(-24, -10, -3, 37, 20, 4, '#269098')
    for (let i = 0; i < 4; i++) box(-19 + i * 8, 9, -13, 5, 1, 8, '#29576c')
    box(12, -7, -13, 1, 14, 8, '#29576c')
    box(-18, -4, 1, 7, 6, 11, '#e15837')
    edge(
      [
        [3, 0, 2],
        [3, 0, 16],
      ],
      c('#314f58'),
      2,
    )
    oval(3, 0, 16, 2.5, 2.5, p.lamp)
  } else {
    edge(
      [
        [0, 0, -19],
        [0, 0, 29],
      ],
      c('#56494a'),
      1.6,
    )
    face(
      [
        [-22, 0, -14],
        [-3, 0, 27],
        [-3, 0, -14],
      ],
      c('#fff9e9'),
    )
    face(
      [
        [2, 0, -13],
        [2, 0, 25],
        [19, 0, -13],
      ],
      c('#f15b44'),
    )
    face(
      [
        [-10, 0, 25],
        [0, 0, 31],
        [0, 0, 25],
      ],
      c('#d73a34'),
    )
  }
}

const cars = ['#ef5643', '#ffc14d', '#fff3d4', '#559baa', '#e67858', '#fcf2c7']
export function traffic(t, add) {
  // Independent lanes, with wider gaps near each crossing.
  for (let i = 0; i < 9; i++) {
    const y = roads[i % roads.length] + (i < 5 ? 8 : -8)
    const lane = (i * 323 + t * 44) % 2160
    const x = i < 5 ? lane - 420 : 1432 - lane
    if (x < -124 || x > 1000) continue
    add(x, y, (p) => car(p, cars[i % 6]), 'car' + i, 28, 23, 11)
  }
  // An electric shuttle reverses at each terminal, easing into its stops.
  const lead = 490 + 590 * Math.cos(0.14 * t - 0.56)
  for (let i = 0; i < 4; i++) {
    const x = lead - i * 100
    if (x < -468 || x > 1222) continue
    add(x, railY, (p) => train(p, i), 'train' + i, 75, 76, 43)
  }
  for (let i = 0; i < 8; i++) {
    const lane = 1260 + (i % 3) * 194
    const offset = ((2375 + 827 * i + t * (i % 2 ? 11 : 7)) % 3160) - 1450
    const draw = (p) => {
      if (i < 4) p.ctx.scale(-1, 1)
      p.ctx.translate(0, Math.sin(t * 2.1 + i) * 1.2)
      boat(p, i % 3 === 1, t + i)
    }
    if (i < 4) add(lane, offset, draw, null, 91, 65, 87)
    else add(offset, lane, draw, null, 91, 65, 87)
  }
}
