import {
  cityQuery,
  cityOverview,
  overviewQuery,
  conflict,
  failure,
  nextDistrict,
  published,
  requestOf,
  stale,
} from '../src/city/rules.js'
import { districtOf } from '../src/city/blueprint.js'

// Used by the deployment, the standalone demo and the local browser tests.
export async function cityResponse(req, res, origin, store) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'private,no-store')
  const send = ({ code, body }) => {
    res.statusCode = code
    return res.end(req.method === 'HEAD' ? undefined : JSON.stringify(body))
  }
  try {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const query = new URL(req.url, origin).searchParams
      const map = query.has('overview')
      const number = map ? overviewQuery(query) : cityQuery(query)
      if (number === null) return send(failure(400, 'Choose a district number.'))
      const response = map ? await store.overview(number, query.has('fresh')) : await store.street(number)
      // Writes always return the exact published house. A neighbourhood can
      // take a few seconds to catch up while a link is being passed around.
      if (response.code === 200 && !query.has('fresh')) {
        res.setHeader('Cache-Control', 'public,max-age=0,must-revalidate')
        res.setHeader('Vercel-CDN-Cache-Control', 'public,s-maxage=3,stale-while-revalidate=7')
      }
      return send(response)
    }
    if (req.method !== 'POST') return send(failure(405, 'Use GET or POST.'))
    if (req.headers.origin !== origin || req.headers['content-type'] !== 'application/json')
      return send(failure(403, 'Publish from the city page.'))
    if (Number(req.headers['content-length'] || 0) > 2048)
      return send(failure(413, 'That design is too large.'))
    let input = req.body
    if (input === undefined) {
      let text = ''
      for await (const chunk of req) {
        text += chunk.toString()
        if (text.length > 2048) return send(failure(413, 'That design is too large.'))
      }
      try {
        input = JSON.parse(text)
      } catch {}
    }
    const request = requestOf(input)
    if (!request) return send(failure(400, 'Check the building data and address.'))
    return send(await store.changeLot(request, req.headers))
  } catch {
    return send(failure(503, 'The city is offline. Try again shortly.'))
  }
}

// No credentials or connection to the public database during local development.
export function localStore(now = Date.now) {
  const lots = new Map()
  const times = new Map()
  const owners = new Map()
  function latest() {
    const last = Math.max(0, ...lots.keys())
    return nextDistrict(last, [...lots.keys()].filter((a) => districtOf(a) === districtOf(last)).length)
  }
  return {
    overview(page) {
      const since = now() - 86400000
      const standing = [...lots.values()].filter((p) => p.building)
      const recent = standing
        .sort(
          (a, b) => times.get(b.address).updated - times.get(a.address).updated || b.address - a.address,
        )
        .slice(0, 3)
      const added = standing.filter((p) => times.get(p.address).made > since).length
      const rows = [...lots.values()]
        .sort((a, b) => a.address - b.address)
        .map((p) => ({ ...p, changed: times.get(p.address).updated > since }))
      return cityOverview(page, { latest: latest(), buildings: standing.length, added, recent }, rows)
    },
    street(number) {
      const district = number || latest()
      if (district > latest()) return failure(404, 'This district is not open yet.')
      const plots = [...lots.values()].filter((p) => districtOf(p.address) === district)
      return { code: 200, body: { district, latest: latest(), plots } }
    },
    atAddress(address) {
      return lots.get(address)?.building ? lots.get(address) : null
    },
    changeLot({ address, building, revision, key, op }) {
      const existing = owners.get(key)
      if (!revision && existing) return { code: 200, body: { ...lots.get(existing), existing: true } }
      if (!revision && (lots.has(address) || districtOf(address) > latest())) return conflict()
      if (revision && (existing !== address || lots.get(address)?.revision !== revision)) return stale()
      if (op === 'remove') owners.delete(key)
      else owners.set(key, address)
      const body = published(address, building, revision + 1)
      const updated = now()
      times.set(address, { made: times.get(address)?.made ?? updated, updated })
      lots.set(address, body)
      return { code: revision ? 200 : 201, body }
    },
  }
}
