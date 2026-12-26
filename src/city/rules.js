import {
  validAddress,
  blueprint,
  districtOf,
  designFragment,
  methods,
  capacity,
  maxDistrict,
  isDistrict,
} from './blueprint.js'

// Keep space on the street for neighbours following a shared address.
export const nextDistrict = (highest = 0, used = 0) => {
  const id = highest ? districtOf(highest) : 1
  return used >= 44 && id < maxDistrict ? id + 1 : id
}
export function cityQuery(query) {
  const text = query.get('district')
  if (text === null) return 0
  return /^[1-9]\d{0,5}$/.test(text) && isDistrict(+text) ? +text : null
}
// The map reads one page of miniature districts. A retired lot stays closed,
// but contributes neither a building nor a recent change.
export const pageSize = 6
export const pageOf = (district) => Math.ceil(district / pageSize)
export const firstOnPage = (page) => (page - 1) * pageSize + 1
export function overviewQuery(query) {
  const text = query.get('overview')
  return !query.has('district') && /^[1-9]\d{0,4}$/.test(text) && +text <= pageOf(maxDistrict)
    ? +text
    : null
}
export function cityOverview(page, { latest, buildings, added, recent }, rows) {
  const first = firstOnPage(page)
  if (first > latest) return failure(404, 'These districts have not opened yet.')
  const districts = Array.from({ length: Math.min(pageSize, latest - first + 1) }, (_, i) => ({
    district: first + i,
    open: capacity,
    homes: [],
    changed: 0,
  }))
  for (const { address, building, changed } of rows) {
    const block = districts[districtOf(address) - first]
    if (!block) continue
    block.open--
    const design = designFragment(building)
    if (design) {
      block.homes.push([address, design])
      if (changed) block.changed++
    }
  }
  const changes = recent
    .map(({ address, building, revision }) => ({
      address,
      design: designFragment(building),
      edited: revision > 1,
    }))
    .filter((item) => item.design)
  return { code: 200, body: { latest, buildings, added, changes, districts } }
}

export function published(address, building, revision) {
  return { address, building: blueprint(building), revision }
}
export function requestOf(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const { op, key, address, revision, method, neighbor } = value
  if (
    !['put', 'remove'].includes(op) ||
    !validAddress(address) ||
    typeof key !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(key)
  )
    return null
  if (!Number.isSafeInteger(revision) || revision < 0 || revision > 2147483645) return null
  const allowed =
    op === 'put'
      ? ['op', 'key', 'address', 'revision', 'building', 'method', 'neighbor']
      : ['op', 'key', 'address', 'revision']
  if (Object.keys(value).some((k) => !allowed.includes(k))) return null
  if (op === 'remove') return revision ? { op, key, address, revision } : null
  const building = blueprint(value.building)
  if (!building || !methods.includes(method)) return null
  if (
    neighbor != null &&
    (!validAddress(neighbor) || neighbor === address || districtOf(neighbor) !== districtOf(address))
  )
    return null
  return { op, key, address, revision, building, method, neighbor: neighbor ?? null }
}
export const bounds = (district) => [(district - 1) * capacity + 1, district * capacity]
export const failure = (code, message) => ({ code, body: { error: message } })
export const conflict = () => failure(409, 'That spot changed. Check the map and choose an open spot.')
export const stale = () =>
  failure(409, 'Your building changed in another tab. Refresh to see the latest version.')
