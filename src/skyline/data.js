import { blueprint, capacity, spotAt } from '../city/blueprint.js'
import { height } from '../city/art/buildings.js'
import { lotPoint } from '../city/art/coast.js'

// Reject common GitHub navigation paths when a profile link is pasted.
const reserved = new Set(
  'about apps collections contact customer-stories enterprise events explore features issues join login marketplace new notifications organizations orgs pricing pulls search security settings site sponsors stars topics trending users'.split(
    ' ',
  ),
)

// Only a profile handle ever reaches the public API. A pasted profile URL
// is an input format, never a destination for fetch.
export function ownerFrom(input) {
  if (typeof input !== 'string' || input.length > 128) return null
  const match = /^(?:@?([a-z\d-]+)|(?:https:\/\/)?(?:www\.)?github\.com\/([a-z\d-]+)\/?)$/i.exec(
    input.trim(),
  )
  if (!match) return null
  const handle = (match[1] || match[2]).toLowerCase()
  if (handle.length > 39 || /^-|--|-$/.test(handle) || reserved.has(handle)) return null
  return handle
}

const namePattern = /^[a-z\d._-]{1,100}$/i
const languagePattern = /^[a-z\d][a-z\d .+#()_'-]{0,47}$/i

// The local example and live results contain only these six display fields.
// Never pass on HTML, clone URLs, descriptions, biographies, ids or avatars.
function repo({ name, language, stars, sizeKB, fork, archived }) {
  if (
    typeof name !== 'string' ||
    !namePattern.test(name) ||
    /^\.+$|\.git$/i.test(name) ||
    !Number.isSafeInteger(stars) ||
    stars < 0 ||
    !Number.isSafeInteger(sizeKB) ||
    sizeKB < 0 ||
    typeof fork !== 'boolean' ||
    typeof archived !== 'boolean'
  )
    return null
  const label = typeof language === 'string' && languagePattern.test(language) ? language.trim() : null
  return { name, language: label, stars, sizeKB, fork, archived }
}

export function publicRepos(owner, rows) {
  const handle = ownerFrom(owner)
  if (!handle || !Array.isArray(rows)) return []
  const result = []
  for (const row of rows.slice(0, 100)) {
    if (
      !row ||
      row.private !== false ||
      row.visibility !== 'public' ||
      typeof row.owner?.login !== 'string' ||
      !/^[a-z\d-]{1,39}$/i.test(row.owner.login) ||
      row.owner.login.toLowerCase() !== handle
    )
      continue
    const item = repo({
      name: row.name,
      language: row.language,
      stars: row.stargazers_count,
      sizeKB: row.size,
      fork: row.fork,
      archived: row.archived,
    })
    if (!item) continue
    if (row.full_name !== row.owner.login + '/' + item.name) continue
    result.push(item)
  }
  return result
}

// The order of the following three tables defines the vocabulary for v1
// postcard links. Keep them unchanged if adding another version.
// Each language has a family of roof tiles. Different tones and wall colors
// keep a street of projects in a single language visually distinct.
const tiles = [
  [['javascript'], '#eb8d22', '#d45825', '#de7622'],
  [['typescript'], '#2d559b', '#237ac0', '#3867af'],
  [['python', 'jupyter notebook'], '#224c72', '#226d94', '#2f5985'],
  [['c#', 'f#', 'css', 'php', 'kotlin'], '#603c88', '#6e559c', '#4e497d'],
  [['go', 'vue'], '#238979', '#136a67', '#126d59'],
  [['ruby', 'java', 'scala'], '#ad394d', '#cc3c40', '#a32c42'],
  [['html', 'swift', 'svelte'], '#d3593e', '#b44029', '#c84f32'],
  [['shell', 'powershell'], '#456c42', '#336856', '#35654b'],
  [['rust'], '#96543d', '#97513a', '#7a4931'],
  [['c', 'c++', 'objective-c'], '#385265', '#334563', '#49647d'],
  [['elixir', 'haskell'], '#90417c', '#9d3f6d', '#833765'],
  [['dart', 'lua'], '#176b80', '#097999', '#225f87'],
]
const languageTiles = new Map(tiles.flatMap((family) => family[0].map((language) => [language, family])))
const paint = [
  ['#fff0c6', '#dc4538'],
  ['#f9c3ad', '#21706a'],
  ['#ffdb90', '#375776'],
  ['#c6e6e8', '#cb5339'],
  ['#e0d5f4', '#884474'],
  ['#d9e6af', '#267565'],
  ['#fae5d5', '#b5413a'],
  ['#f2ecd4', '#20637e'],
  ['#ffd1b8', '#b33956'],
]
const designs = {
  house: [
    ['gable', 'hip'],
    ['garden', 'solar', 'balcony'],
  ],
  shop: [
    ['gable', 'hip', 'flat'],
    ['sign', 'clock', 'garden'],
  ],
  tower: [
    ['flat', 'hip', 'dome'],
    ['solar', 'balcony', 'clock'],
  ],
  temple: [
    ['hip', 'dome'],
    ['garden', 'none'],
  ],
  park: [
    ['hip', 'dome'],
    ['garden', 'none'],
  ],
}

export const artV1 = Object.freeze({
  roofs: Object.freeze(tiles.flatMap((family) => family.slice(1))),
  colors: Object.freeze(paint.map(([wall, accent]) => Object.freeze({ wall, accent }))),
  forms: Object.freeze(
    Object.entries(designs).flatMap(([type, [styles, features]]) =>
      styles.flatMap((style) => features.map((feature) => Object.freeze({ type, style, feature }))),
    ),
  ),
})

function variant(text) {
  let seed = 2166136261
  for (const char of text.toLowerCase()) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
  return seed >>> 0
}

function design({ name, language, sizeKB }) {
  // Repository size in KB includes all assets GitHub counts.
  const floors = 1 + [4, 64, 1024, 8192, 32768].filter((n) => sizeKB >= n).length
  const seed = variant(name)
  const forms =
    floors >= 4
      ? ['tower', 'temple', 'tower', 'shop', 'tower', 'tower', 'temple', 'shop']
      : floors >= 2
        ? ['house', 'shop', 'temple', 'house', 'shop', 'tower']
        : ['house', 'shop', 'temple', 'park', 'house', 'shop', 'house']
  // Use different parts of the name's seed for each design choice.
  const pick = (choices, shift) => choices[(seed >>> shift) % choices.length]
  const type = pick(forms, 5)
  const [styles, features] = designs[type]
  const style = pick(styles, 16)
  const feature = pick(features, 12)
  const [wall, accent] = pick(paint, 8)
  const family = language
    ? languageTiles.get(language.toLowerCase()) || tiles[variant(language) % tiles.length]
    : pick(tiles, 24)
  const roof = pick(family.slice(1), 22)
  return blueprint({ type, floors, style, feature, wall, accent, roof })
}

// Start by the waterfront. Larger towns fill in towards the middle and
// spread out in both directions, without consuming space for landmarks.
const waterfront = [46, 45, 38, 54, 47, 37, 53, 39, 55]
const radius = ({ x, y }) => (x - 3.5) ** 2 + (y - 3.5) ** 2
const addresses = [
  ...waterfront,
  ...Array.from({ length: capacity }, (_, i) => i + 1)
    .filter((id) => !waterfront.includes(id))
    .sort((a, b) => radius(spotAt(a)) - radius(spotAt(b))),
]

function layout(lots) {
  // Both grid axes run toward the camera. Place taller buildings behind
  // their neighbours and spread them out along the screen's horizontal axis.
  const count = lots.length
  const places = addresses.slice(0, count).map((address) => ({ address, ...spotAt(address) }))
  const depth = places.reduce((n, p) => n + p.x + p.y, 0) / count - 0.85
  const center = places.reduce((n, p) => n + p.x - p.y, 0) / count
  const rank = ({ x, y }) => (x + y - depth) ** 2 + 0.36 * (x - y - center) ** 2
  places.sort((a, b) => rank(a) - rank(b))
  const tallest = [...lots].sort((a, b) => b.sizeKB - a.sizeKB || (a.name < b.name ? -1 : 1))
  const sites = places.map(({ address, x, y }, i) => {
    const [u, v] = lotPoint(x, y)
    return { address, u, v, lot: tallest[i] }
  })

  // Check against the game's actual projection, including wider streets.
  // Keep a roof and at least one storey exposed behind a near neighbour.
  // Every swap moves a strictly taller building further back.
  let changed
  do {
    changed = false
    for (const back of sites)
      for (const front of sites) {
        if (front.v <= back.v || Math.abs(front.u - back.u) >= 70) continue
        const near = height(front.lot.building),
          far = height(back.lot.building)
        if (near <= far || front.v - near >= back.v - far + 60) continue
        const taller = front.lot
        front.lot = back.lot
        back.lot = taller
        changed = true
      }
  } while (changed)
  for (const { lot, address } of sites) lot.address = address
}

// Keep the first page's push order for the list. Only the positions on the
// map depend on size, so selecting a repo by its name survives a new push.
export function skylineFrom(input, repos, more = false) {
  const owner = ownerFrom(input)
  if (!owner) throw Error('Enter a GitHub username or organization.')
  const unique = new Map()
  for (const row of Array.isArray(repos) ? repos.slice(0, 100) : []) {
    const item = row && repo(row)
    if (!item) continue
    const key = item.name.toLowerCase()
    if (!unique.has(key)) unique.set(key, item)
  }
  const all = [...unique.values()]
  if (!all.length) throw Error('No public repositories found for this account.')
  const originals = all.filter((r) => !r.fork)
  const selected = originals.length ? originals : all
  const lots = selected.slice(0, capacity).map((item) => ({ ...item, building: design(item) }))
  layout(lots)
  const truncated = more === true || repos.length > 100 || selected.length > capacity
  return { owner, lots, forksOnly: !originals.length, truncated }
}

function canceled() {
  return new DOMException('Lookup canceled.', 'AbortError')
}

export async function getSkyline(input, signal, fetcher = fetch) {
  if (signal?.aborted) throw canceled()
  const owner = ownerFrom(input)
  if (!owner) throw Error('Enter a GitHub username or organization.')
  const url =
    'https://api.github.com/users/' + owner + '/repos?type=owner&sort=pushed&direction=desc&per_page=100'
  let response, rows
  try {
    response = await fetcher(url, {
      signal,
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (response.ok) rows = await response.json()
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw canceled()
    throw Error('Couldn’t read GitHub. Check your connection and try again.')
  }
  if (signal?.aborted) throw canceled()
  if (response.status === 404)
    throw Error('GitHub couldn’t find that account. Check the name and try again.')
  if ([403, 429].includes(response.status))
    throw Error('GitHub is limiting public lookups. Try again later.')
  if (!response.ok || !Array.isArray(rows))
    throw Error('GitHub couldn’t load this skyline. Try again later.')
  const more = rows.length > 100 || /rel="next"/.test(response.headers?.get?.('link') || '')
  return skylineFrom(owner, publicRepos(owner, rows), more)
}
