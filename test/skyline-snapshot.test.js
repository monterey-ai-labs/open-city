import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { validate } from '../src/city/blueprint.js'
import { artV1, skylineFrom } from '../src/skyline/data.js'
import { pack, unpack } from '../src/skyline/snapshot.js'

const cottage = {
  address: 1,
  building: {
    type: 'house',
    floors: 1,
    style: 'gable',
    feature: 'garden',
    wall: '#fff0c6',
    roof: '#eb8d22',
    accent: '#dc4538',
  },
}
const pavilion = {
  address: 64,
  building: {
    type: 'park',
    floors: 6,
    style: 'dome',
    feature: 'none',
    wall: '#ffd1b8',
    roof: '#225f87',
    accent: '#b33956',
  },
}

test('v1 postcard art remains stable when the live generator changes', () => {
  // A reordered palette would silently repaint existing links. Introduce a
  // new version for a new vocabulary, preserving this table for old ones.
  assert.equal(
    createHash('sha256').update(JSON.stringify(artV1)).digest('hex'),
    '13acd415a93817c6afbcb61ba55cc7973477f5094d3751018f29763c22cb6587',
  )
  for (const [code, time, lots] of [
    ['1dAAAA', 'day', [cottage]],
    ['1n_sR_', 'night', [pavilion]],
    ['1s_sR_AAAA', 'sunset', [pavilion, cottage]],
  ]) {
    assert.equal(pack({ lots, time }), code)
    assert.deepEqual(unpack(code), { lots, time })
  }
})

test('all roofs, wall and trim pairs, shapes, heights and addresses fit in four characters per lot', () => {
  const lots = Array.from({ length: 64 }, (_, i) => ({
    address: i + 1,
    building: {
      ...artV1.forms[i % 32],
      floors: 1 + (i % 6),
      ...artV1.colors[i % 9],
      roof: artV1.roofs[i % 36],
    },
  }))
  for (const lot of lots) assert.equal(validate(lot.building), null)
  const code = pack({ lots, time: 'night' })
  assert.equal(code.length, 258)
  assert.deepEqual(unpack(code), { lots, time: 'night' })
})

test('every skyline size round-trips in all three lights and carries only the art', () => {
  const repos = Array.from({ length: 64 }, (_, i) => ({
    name: 'repo-' + i,
    language: [null, 'TypeScript', 'C++', 'Lua', 'Ruby', 'Kotlin'][i % 6],
    sizeKB: [2, 7, 70, 5000, 9001, 50000][i % 6],
    stars: 23,
    archived: i % 2 === 0,
    fork: false,
  }))
  for (let size = 1; size <= 64; size++) {
    const skyline = skylineFrom('sample-lab', repos.slice(0, size))
    const lots = skyline.lots.map(({ address, building }) => ({ address, building }))
    for (const time of ['day', 'sunset', 'night']) {
      const code = pack({ ...skyline, time })
      assert.match(code, /^1[dsn][a-zA-Z0-9_-]+$/)
      assert.equal(code.length, 2 + 4 * size)
      const decoded = unpack(code)
      assert.deepEqual(decoded, { lots, time })
      assert.equal(pack(decoded), code)
    }
  }
})

test('malformed or ambiguous postcards are rejected, including unused bits and duplicate addresses', () => {
  for (const invalid of [
    undefined,
    null,
    [],
    {},
    0,
    '',
    '1d',
    '1dAAA',
    '1dAAAAA',
    '0dAAAA',
    '2sAAAA',
    '1DAAAA',
    '1xAAAA',
    '1d+++/',
    '1dA AA',
    '1dA&A?',
    '1d%00A',
    '1dA\nAA',
    '1dAA=A',
    '1d../A',
    '1dAAAA.png',
    '1dAAAA#x',
    '1dAwAA', // seventh floor
    '1dAEgA', // tenth wall and trim pair
    '1dAASA', // 37th roof shade
    '1dAAAAABAA', // same address twice
    '1d' + 'AAAA'.repeat(65),
    'x'.repeat(1e6),
  ])
    assert.equal(unpack(invalid), null)

  const scene = (lots) => ({ lots, time: 'day' })
  for (const invalid of [
    null,
    [],
    {},
    scene(null),
    scene([]),
    scene([null]),
    scene([{}]),
    scene(Array(65).fill(cottage)),
    scene([cottage, cottage]),
    { lots: [cottage], time: 'dusk' },
    ...[0, 1.5, 65, '1'].map((address) => scene([{ ...cottage, address }])),
    ...[
      { floors: 0 },
      { floors: 7 },
      { floors: '1' },
      { roof: 'url(bad)' },
      { wall: '#000000' },
      { feature: 'unknown' },
      { style: 'dome' },
    ].map((change) => scene([{ address: 1, building: { ...cottage.building, ...change } }])),
  ])
    assert.equal(pack(invalid), null)
})
