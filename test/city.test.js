import test from 'node:test'
import assert from 'node:assert/strict'
import {
  blueprint,
  firstPlan,
  fields,
  types,
  roofs,
  extras,
  designFragment,
  designFrom,
  readDesign,
  spotAt,
  districtOf,
  addressAt,
  maxAddress,
  emptySpace,
  designRequest,
} from '../src/city/blueprint.js'
import { requestOf, nextDistrict } from '../src/city/rules.js'
import { localStore } from '../server/city.js'
test('A contribution from a coding app is a declarative building, never code or text', () => {
  for (const type of types)
    for (const style of roofs)
      for (const feature of extras)
        for (let floors = 1; floors <= 6; floors++) {
          const plan = { ...firstPlan, type, feature, style, floors }
          const safe = blueprint(plan)
          assert.deepEqual(safe, plan)
          assert.deepEqual(designFrom(designFragment(safe)), safe)
          assert.deepEqual(readDesign(JSON.stringify(plan)).value, safe)
        }
  for (const input of [
    null,
    123,
    [],
    { ...firstPlan, floors: '1' },
    { ...firstPlan, floors: 6.5 },
    { ...firstPlan, wall: 'red' },
    { ...firstPlan, accent: '<script>' },
    { ...firstPlan, style: '../abc' },
    { ...firstPlan, type: 'toString' },
    { ...firstPlan, owner: '@bad' },
  ]) {
    assert.equal(blueprint(input), null)
    assert.equal(readDesign(JSON.stringify(input)).value, undefined)
  }
  const fragment = designFragment(firstPlan)
  for (const bad of [
    '',
    fragment + '.other',
    fragment + '?key=bad',
    fragment.replace('house', 'https://example.com'),
    fragment.replace('.2.', '.200.'),
    fragment.replace('garden', '<div>'),
  ])
    assert.equal(designFrom(bad), null)
  const prompt = designRequest('A lighthouse', firstPlan, 'https://example.com/city/17')
  assert.match(prompt, /A lighthouse/)
  assert.ok(prompt.includes('/city/17' + fragment))
  assert.equal(fields.length, 7)
})
test('The public address is stable across all neighborhoods, including the boundary at 100k', () => {
  for (const n of [1, 64, 65, 1000, 99999, 100000, maxAddress])
    assert.equal(addressAt(districtOf(n), spotAt(n)), n)
  assert.equal(nextDistrict(64, 43), 1)
  assert.equal(nextDistrict(64, 44), 2)
  assert.equal(nextDistrict(65, 1), 2)
  const plots = Array.from({ length: 64 }, (_, i) => ({ address: i + 1 }))
  assert.equal(emptySpace(1, plots, 2), null)
  assert.equal(emptySpace(1, plots.slice(0, -1), 1), 64)
  const picked = emptySpace(1, [{ address: 25 }], 25)
  assert.ok([17, 26, 33].includes(picked))
})
test('A building can be edited only by its author and a retired lot stays closed', async () => {
  const store = localStore()
  const first = {
    op: 'put',
    revision: 0,
    key: 'A'.repeat(43),
    address: 12,
    building: firstPlan,
    method: 'editor',
  }
  const second = { ...first, key: 'B'.repeat(43) }
  for (const fields of [
    { key: 'C' },
    { method: 'self' },
    { address: 3.3 },
    { address: -1 },
    { neighbor: 12 },
    { neighbor: 88 },
    { op: 'read' },
    { raw: 'blah' },
  ])
    assert.equal(requestOf({ ...first, ...fields }), null)
  assert.equal(store.changeLot(requestOf(first)).code, 201)
  assert.equal(store.changeLot(requestOf(second)).code, 409)
  assert.equal(store.changeLot(requestOf({ ...second, revision: 1 })).code, 409)
  const updated = store.changeLot(
    requestOf({ ...first, revision: 1, building: { ...firstPlan, floors: 6 } }),
  )
  assert.equal(updated.body.revision, 2)
  assert.equal(updated.body.building.floors, 6)
  assert.equal(store.changeLot(requestOf({ ...first, revision: 1 })).code, 409)
  assert.equal(
    store.changeLot(requestOf({ op: 'remove', key: first.key, address: 12, revision: 2 })).body.building,
    null,
  )
  assert.equal(store.changeLot(requestOf(second)).code, 409)
  assert.equal(store.changeLot(requestOf({ ...first, address: 13 })).code, 201)
  assert.doesNotMatch(JSON.stringify(store.street()), /keeper|AAAA|key|method|neighbor/)
})
test('The city map pages only published designs and distinguishes new buildings from edits', () => {
  let now = 0
  const store = localStore(() => now)
  assert.deepEqual(store.overview(1).body, {
    latest: 1,
    buildings: 0,
    added: 0,
    changes: [],
    districts: [{ district: 1, open: 64, changed: 0, homes: [] }],
  })
  const put = (address) => ({
    op: 'put',
    address,
    key: String(address).padStart(43, 'A'),
    building: firstPlan,
    revision: 0,
    method: 'json',
  })
  for (let d = 0; d < 6; d++) {
    for (let i = 1; i <= 44; i++) {
      now++
      assert.equal(store.changeLot(requestOf(put(64 * d + i))).code, 201)
    }
  }
  const page = store.overview(1).body
  assert.equal(page.latest, 7)
  assert.equal(page.districts.length, 6)
  assert.equal(page.added, 264)
  assert.equal(page.districts[5].changed, 44)
  assert.equal(page.districts[5].open, 20)
  assert.equal(page.districts[5].homes.at(-1)[0], 364)
  assert.deepEqual(
    page.changes.map((b) => b.address),
    [364, 363, 362],
  )
  assert.equal(store.overview(2).body.districts[0].homes.length, 0)
  assert.equal(store.overview(3).code, 404)

  now += 86400000
  const plan = { ...firstPlan, floors: 5 }
  store.changeLot(requestOf({ ...put(1), revision: 1, building: plan }))
  now++
  store.changeLot(requestOf(put(401)))
  store.changeLot(requestOf({ op: 'remove', key: put(2).key, address: 2, revision: 1 }))
  const after = store.overview(1).body
  assert.equal(after.buildings, 264)
  assert.equal(after.added, 1)
  assert.equal(after.districts[0].open, 20)
  assert.equal(after.districts[0].changed, 1)
  assert.equal(after.districts[1].changed, 0)
  assert.deepEqual(after.districts[0].homes[0], [1, designFragment(plan)])
  assert.equal(
    after.districts[0].homes.some(([address]) => address === 2),
    false,
  )
  assert.deepEqual(after.changes.slice(0, 2), [
    { address: 401, design: designFragment(firstPlan), edited: false },
    { address: 1, design: designFragment(plan), edited: true },
  ])
  assert.deepEqual(store.overview(2).body.districts, [
    { district: 7, open: 63, changed: 1, homes: [[401, designFragment(firstPlan)]] },
  ])
  assert.doesNotMatch(JSON.stringify(after), /keeper|key|method|neighbor|revision|updated|made/)
})
