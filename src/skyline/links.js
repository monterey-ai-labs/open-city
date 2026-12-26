import { ownerFrom } from './data.js'
import { pack, unpack } from './snapshot.js'

const repoName = (value) =>
  typeof value === 'string' && /^[a-zA-Z0-9._-]{1,100}$/.test(value) && value !== '.' && value !== '..'

// The page looks up current projects directly on GitHub. Only the social
// preview and README image use the sender's frozen illustration.
export function viewFrom({ pathname, hash = '', search = '' }) {
  if (pathname === '/skyline' || pathname === '/skyline/') {
    if (!hash || hash === '#') return { demo: true }
    if (!hash.startsWith('#') || hash.length > 170) return null
    const [handle, name, ...extra] = hash.slice(1).split('/')
    const owner = ownerFrom(handle)
    if (!owner || extra.length || (name !== undefined && !repoName(name))) return null
    return { owner, name }
  }
  const match = /^\/skyline\/([a-z\d-]{1,39})\/?$/.exec(pathname)
  const owner = ownerFrom(match?.[1])
  if (!owner || search.length > 400) return null
  const name = hash.slice(1) || undefined
  if (name && !repoName(name)) return null
  const code = new URLSearchParams(search).get('v')
  return { owner, name, time: unpack(code)?.time }
}
export const viewURL = (owner, name) => '/skyline#' + owner + (name ? '/' + name : '')
export const publishedPath = (owner, code, image = false) =>
  '/skyline/' + owner + (image ? '.png' : '') + '?v=' + code
export function profileCard(map, time, name, base = location.origin) {
  const { owner, lots } = map
  const file = owner + '-opentoken.png'
  const code = pack({ lots, time })
  const path = code ? publishedPath(owner, code) : viewURL(owner)
  const url = name ? (code ? path + '#' + name : viewURL(owner, name)) : path
  const image = code ? base + publishedPath(owner, code, true) : null
  const markdown = image
    ? '[![Explore @' + owner + '’s public projects on OpenToken](' + image + ')](' + base + path + ')'
    : ''
  return { file, markdown, url, image }
}
