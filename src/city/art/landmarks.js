import { building, house } from './buildings.js'
import { bed, bench, fountain, lampPost, shrub, tree } from './gardens.js'
import { tau } from './paint.js'

function clock(p, x, y, z, r) {
  const { c, edge, oval } = p
  oval(x, y, z, r, r, c('#174a50'))
  oval(x, y, z, r - 2, r - 2, p.lamp)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const d = (r - 4) * Math.sin(a) * 0.5
    oval(x + d, y - d, z + Math.cos(a) * (r - 4), 1, 1, c('#30444a'))
  }
  edge(
    [
      [x, y, z + r * 0.43],
      [x, y, z],
      [x - r * 0.22, y + r * 0.22, z + r * 0.18],
    ],
    c('#233958'),
    2.3,
  )
  oval(x, y, z, 1.8, 1.8, c('#db5541'))
  p.glow(x, y, z, r * 1.6, undefined, 0.3)
}

// The station clock, copper roof, and ticket windows overlook the tracks.
export function station(p) {
  const { c, edge, box, oval, face } = p
  p.shade(5, -8, 116, 53, 0.24)
  box(-37, -72, 0, 74, 145, 5, '#d2b98f')
  box(-33, -69, 5, 66, 136, 46, '#f5da9d')
  for (let i = -65; i < 60; i += 21) {
    box(33, i, 5, 1, 14, 29, '#1c5260')
    for (let j = 0; j < 3; j++) box(34, i + 1 + j * 4.5, 12, 1, 3, 17, p.night ? '#ffd268' : '#6fa3a9')
    edge(
      [
        [34, i, 37],
        [34, i + 14, 37],
      ],
      c('#d9864e'),
      2.2,
    )
  }
  box(-37, -71, 49, 74, 140, 4, '#914c38')
  const ridge = [-3, -66, 71]
  face([[-40, -74, 54], [-40, 73, 54], [-3, 67, 71], ridge], c('#468f87'))
  face([[40, -74, 54], [40, 73, 54], [-3, 67, 71], ridge], c('#327776'))
  face(
    [
      [-40, 73, 54],
      [40, 73, 54],
      [-3, 67, 71],
    ],
    c('#468f87'),
  )
  for (let i = 0; i < 12; i++)
    edge(
      [
        [0, -64 + 11 * i, 70],
        [39, -69 + 11.8 * i, 54],
      ],
      c('#24555b'),
      1,
    )
  box(10, -17, 3, 29, 35, 104, '#f7dfa9')
  box(35, -18, 3, 6, 36, 4, '#c2674c')
  for (let i = 0; i < 4; i++) {
    box(37, -21 + 11 * i, 6, 4, 4, 31, '#be6043')
    box(38, -16 + 11 * i, 8, 2, 6, 22, '#255663')
  }
  for (const z of [35, 67, 102]) box(7, -20, z, 34, 40, 4, '#b36542')
  box(6, -21, 106, 36, 42, 4, '#31736e')
  const top = [24, 0, 135]
  face([[2, 23, 110], [46, 23, 110], top], c('#429383'))
  face([[46, 23, 110], [46, -23, 110], top], c('#2c6265'))
  edge([top, [24, 0, 147]], c('#db9138'), 2.6)
  oval(24, 0, 147, 3.4, 3.4, c('#ffe58e'))
  clock(p, 39, 0, 86, 14)
  clock(p, 24, 18, 86, 12)
  for (const y of [-10, 0, 10]) box(39, y - 2, 43, 1, 5, 15, '#32626b')
  box(38, -46, 29, 9, 96, 4, '#ab4541')
  for (let i = -44; i < 52; i += 13) box(45, i, 4, 2, 2, 24, '#7b5549')
  for (let i = 0; i < 3; i++) {
    box(-28 + i * 20, 67, 6, 14, 2, 31, '#357185')
    box(-28 + i * 20, 70, 16, 14, 1, 1, '#f0d6a2')
    box(-22 + i * 20, 70, 6, 2, 1, 31, '#f0d6a2')
  }
  bed(p, -30, 76, 55)
  lampPost(p, 40, 68, 1.2)
  shrub(p, 34, 60, 1.2)
}

// Tapered spans of diagonal steel on each of the two visible faces.
export function radioTower(p) {
  const { c, edge, box, oval } = p
  const red = '#ee4a34',
    white = '#fff9dc'
  p.shade(4, -10, 62, 29, 0.24)
  box(-36, -36, 0, 72, 72, 3, '#cdbb9b')
  box(-16, -16, 3, 32, 32, 25, '#f3dfb6')
  const leg = (axis, a, b, h) => (axis ? [a, b, h] : [b, a, h])
  const spans = [
    [0, 35],
    [21, 28],
    [44, 20],
    [66, 15],
    [90, 12],
    [110, 10],
    [128, 8],
    [149, 6],
    [167, 4],
  ]
  for (let i = 1; i < spans.length; i++) {
    const [z0, r] = spans[i - 1],
      [z1, s] = spans[i]
    for (const side of [true, false]) {
      const light = i === 4 || i === 7
      const ink = p.night
        ? light
          ? '#ffdc98'
          : side
            ? '#e4583d'
            : '#ff7844'
        : c(light ? white : red, side ? -0.15 : 0)
      const a = leg(side, r, -r, z0),
        b = leg(side, r, r, z0)
      const d = leg(side, s, -s, z1),
        e = leg(side, s, s, z1)
      edge([a, d, e, b], ink, 3.9)
      edge([a, e], ink, 2.2)
      edge([d, b], ink, 2.2)
      if (i <= 2) {
        const u = leg(side, r, 0, z0)
        edge([d, u, e], ink, 1.5)
      }
    }
  }
  for (const [t, r] of [
    [88, 19],
    [154, 10],
  ]) {
    box(-r, -r, t, r * 2, r * 2, 4, white)
    box(1 - r, 1 - r, t + 4, r * 2 - 2, r * 2 - 2, 9, '#26475c')
    for (let k = -r + 2; k < r - 3; k += 5) {
      box(k, r - 1, t + 5, 1, 1, 7, '#9cdce0')
      box(r - 1, k, t + 5, 1, 1, 7, '#9cdce0')
    }
    box(-r, -r, t + 13, r * 2, r * 2, 4, red)
    p.glow(0, 0, t + 8, 37, '255,133,60', 0.44)
  }
  for (let i = 0; i < 6; i++)
    edge(
      [
        [0, 0, 169 + i * 9],
        [0, 0, 178 + i * 9],
      ],
      p.night ? (i % 2 ? red : white) : c(i % 2 ? red : white),
      6 - i * 0.8,
    )
  oval(0, 0, 224, 2.8, 2.8, '#ff5d4e')
  p.glow(0, 0, 224, 15, '255,77,57', 1)
  for (const x of [-36, 28]) box(x, 28, 0, 9, 9, 7, '#dad6c6')
  bed(p, -28, 36, 54)
}

export function shrine(p) {
  house(
    p,
    building({
      type: 'temple',
      style: 'hip',
      wall: '#ffebc6',
      roof: '#25545e',
      accent: '#ed4d2e',
      floors: 4,
      feature: 'none',
    }),
  )
  tree(p, -38, 30, 1.35, 3)
}

export function gate(p) {
  const { c, box, edge } = p
  for (let i = 0; i < 4; i++) box(-17, -16 + i * 6, 0, 34, 5, 2, '#d4ccbb')
  for (const x of [-22, 18]) {
    box(x, -2, 0, 5, 5, 7, '#535457')
    box(x, -2, 7, 5, 5, 37, '#df4f2a')
  }
  box(-29, -2, 28, 59, 4, 4, '#db5124')
  box(-3, -2, 32, 7, 4, 9, '#cb4731')
  box(-34, -3, 40, 69, 7, 5, '#ec5234')
  edge(
    [
      [-35, 0, 48],
      [-25, 0, 46],
      [25, 0, 46],
      [36, 0, 48],
    ],
    c('#2a4341'),
    4.4,
  )
  tree(p, 32, -17, 1.42, 3)
  shrub(p, 32, 0, 1.12)
}

export function littleIsland(p) {
  const { round, shade, c, oval } = p
  shade(0, 0, 105, 47, 0.29, -28)
  oval(0, 0, -26, 96, 45, c('#a2e8d3'))
  round(0, 0, -24, 64, 18, '#987969', 58, 11)
  round(0, 0, -6, 58, 7, '#e2d2a4', 53, 11, '#afd474')
}

export function beacon(p) {
  const { round, c, oval, edge, box, glow } = p
  littleIsland(p)
  if (p.night || p.dusk) {
    for (let i = 0; i < 11; i++) {
      const j = 46 + 2.2 * i,
        w = 5 + Math.cos(i * 3) * 3
      edge(
        [
          [j - w, j + w, -29],
          [j + w, j - w, -29],
        ],
        'rgba(255,208,108,' + (0.46 - i * 0.03) + ')',
        1.7,
      )
    }
  }
  tree(p, -29, 16, 1.04, 5)
  tree(p, -28, 27, 0.72, 5)
  box(20, -26, 0, 21, 25, 16, '#fcf2db')
  box(17, -28, 16, 27, 30, 5, '#d55144')
  p.shade(4, -4, 41, 18)
  for (let i = 0; i < 4; i++) {
    round(0, 0, i * 19, 21 - 1.6 * i, 19.7, i === 2 ? '#e7543c' : '#fff7da', 21 - 1.6 * (i + 1), 16)
  }
  for (let i = 0; i < 3; i++) box(9 - i * 1.2, 13 - i * 1.2, 10 + 22 * i, 3, 2, 8, '#244f59')
  round(0, 0, 76, 17, 5, '#2b525f', 19)
  round(0, 0, 81, 11, 19, '#ffe68f', 11)
  oval(0, 0, 90, 12, 10, p.lamp)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const x = Math.cos(a) * 16,
      y = Math.sin(a) * 16
    edge(
      [
        [x, y, 82],
        [x, y, 89],
      ],
      c('#39505b'),
      1.6,
    )
  }
  const rail = p.ring(0, 0, 89, 16, 8)
  edge([...rail, rail[0]], c('#354d60'), 1.8)
  round(0, 0, 100, 14, 13, '#d4563b', 1.2, 12)
  edge(
    [
      [0, 0, 112],
      [0, 0, 122],
    ],
    c('#414556'),
    1.8,
  )
  glow(0, 0, 91, 69, undefined, 0.87)
  shrub(p, 28, 10, 1.4)
}

export function wheel(p) {
  littleIsland(p)
  const { c, edge, oval, box } = p
  const r = 69,
    center = 93
  const rim = []
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    rim.push([r * Math.cos(a) * 0.52, -r * Math.cos(a) * 0.38, center + r * Math.sin(a)])
  }
  for (const i of [0, 9])
    edge(
      [
        [-19 + i, 19 + i, 0],
        [i, i, center],
        [19 + i, -19 + i, 0],
      ],
      c('#e9603b'),
      6,
    )
  for (let i = 0; i < 16; i++) edge([rim[i], rim[i + 16]], c('#feefd0'), 1.4)
  edge([...rim, rim[0]], c('#397579'), 7)
  edge([...rim, rim[0]], c('#fffcdb'), 3.8)
  for (let i = 0; i < 16; i++) {
    const [x, y, z] = rim[i * 2]
    const color = ['#ee6851', '#ffd75d', '#63b882', '#4597cb'][i % 4]
    box(x - 4, y - 4, z - 12, 8, 8, 11, color)
    box(x - 4.5, y - 4.5, z - 7, 9, 9, 4, p.night ? '#ffda5c' : '#d4f7f3')
    p.glow(x, y, z - 7, 14, undefined, 0.4)
  }
  oval(7, 6, center, 13, 13, c('#e36643'))
  oval(7, 6, center, 8, 8, c('#ffcd53'))
  tree(p, 21, 20, 0.78, 3)
  shrub(p, 29, -3, 1.21, true)
  bench(p, -18, 32)
}

export function terminus(p) {
  const { box, edge, c } = p
  p.shade(0, 0, 89, 34, 0.25, -28)
  box(-42, -32, -28, 80, 70, 26, '#a48d76', '#f2d2a1')
  box(-35, -28, -2, 72, 62, 5, '#dac290')
  for (let i = -30; i <= 30; i += 15) {
    box(i, 37, -26, 7, 3, 26, '#6e6057')
    box(i - 1, 37, -6, 9, 4, 4, '#f9cc92')
  }
  box(-24, -10, 3, 35, 29, 25, '#fff2c7')
  for (let i = 0; i < 3; i++) box(-21 + 10 * i, 19, 7, 7, 1, 16, '#216077')
  box(11, -4, 7, 2, 16, 16, '#225e67')
  box(-28, -14, 27, 45, 36, 5, '#e25636')
  box(-19, -6, 32, 12, 8, 4, '#fbcc6d')
  edge(
    [
      [-26, -15, 34],
      [-26, -15, 65],
    ],
    c('#446465'),
    2,
  )
  p.face(
    [
      [-26, -15, 65],
      [-26, 0, 52],
      [-26, -15, 54],
    ],
    c('#f05140'),
  )
  tree(p, 20, -6, 1.04, 5, 3)
  lampPost(p, 19, 21, 0.8, 3)
}

export function square(p) {
  p.round(0, 0, 0, 39, 2, '#e4c687', 39, 14)
  fountain(p, 0, 0, 23)
  bench(p, -35, 15)
  lampPost(p, 28, 10)
  shrub(p, 27, 26, 1.1, true)
}
