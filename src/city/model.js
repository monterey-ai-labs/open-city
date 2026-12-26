import { validAddress, firstPlan, blueprint, designFrom, readDesign, publicPath } from './blueprint.js'

export const newOwner = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
const key = 'opentoken:city:home'
const scratch = 'opentoken:city:draft'
const read = (name) => {
  try {
    return JSON.parse(localStorage.getItem(name))
  } catch {
    return null
  }
}
export function owner() {
  const state = read(key)
  if (!state || typeof state.key !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(state.key)) return null
  return { key: state.key, address: validAddress(state.address) ? state.address : null }
}
// Write the key before a request, so retrying after a disconnected response
// retrieves the original address. It never goes in a link or public payload.
export function keep(value) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value))
    else localStorage.removeItem(key)
    return value ? owner()?.key === value.key : !owner()
  } catch {
    return false
  }
}
export function savedDraft() {
  const value = read(scratch)
  return value && validAddress(value.address) && blueprint(value.building) ? value : null
}
export function saveDraft(data) {
  try {
    if (data) localStorage.setItem(scratch, JSON.stringify(data))
    else localStorage.removeItem(scratch)
  } catch {}
}
export const plans = {
  house: { ...firstPlan, wall: '#fce2a2', roof: '#d24d34', accent: '#2f726b' },
  shop: {
    type: 'shop',
    floors: 2,
    style: 'hip',
    feature: 'sign',
    wall: '#ffdfae',
    roof: '#1a7871',
    accent: '#e65c4c',
  },
  tower: {
    type: 'tower',
    floors: 4,
    style: 'flat',
    feature: 'solar',
    wall: '#ecf3de',
    roof: '#31567a',
    accent: '#dea544',
  },
  temple: {
    type: 'temple',
    floors: 3,
    style: 'hip',
    feature: 'none',
    wall: '#eeeecc',
    roof: '#2b5b6c',
    accent: '#dc4538',
  },
  park: {
    type: 'park',
    floors: 1,
    style: 'dome',
    feature: 'garden',
    wall: '#f5ecbd',
    roof: '#1b7a79',
    accent: '#c37544',
  },
}
export const colors = [
  ['Buttercup', '#fce2a2', '#d24d34', '#2f726b'],
  ['Seaside', '#f3eadb', '#2575a7', '#e49835'],
  ['Matcha', '#d6e8a2', '#286b53', '#f2915d'],
  ['Cherry', '#ffc7bd', '#aa3950', '#fbe6a5'],
  ['Wisteria', '#dac7f9', '#6050a0', '#ffba6b'],
  ['Ink', '#5d7581', '#283649', '#faaa60'],
]
export function roll(current) {
  let plan = plans.house
  const pick = (a) => a[Math.floor(Math.random() * a.length)]
  for (let i = 0; i < 4; i++) {
    const [, wall, roof, accent] = pick(colors)
    const type = pick(Object.keys(plans))
    plan = {
      ...plans[type],
      wall,
      roof,
      accent,
      style: pick(['gable', 'hip', 'dome', 'flat']),
      feature: pick(['clock', 'garden', 'sign', 'solar', 'balcony']),
    }
    if (plan.type !== current.type) break
  }
  return plan
}
export const route = (path) => {
  const id = Number(/^\/city\/([1-9]\d{0,6})\/?$/.exec(path)?.[1])
  return validAddress(id) ? id : null
}
export async function fetchStreet(district = 0, fresh = false, signal) {
  const query = new URLSearchParams()
  if (district) query.set('district', String(district))
  if (fresh) query.set('fresh', '1')
  const res = await fetch('/api/city' + (query.size ? '?' + query : ''), { signal, credentials: 'omit' })
  if (!res.ok)
    throw Error(
      res.status === 404
        ? 'That district has not opened yet.'
        : 'Could not load the map. Check your connection.',
    )
  return res.json()
}
export async function changeLot(data) {
  const res = await fetch('/api/city', {
    method: 'POST',
    credentials: 'omit',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const reply = await res.json()
  if (!res.ok) {
    const error = Error(reply.error || 'Could not save your changes.')
    error.code = res.status
    throw error
  }
  return reply
}
export const planText = (b) => JSON.stringify(b, null, 2)
export function inputPlan(text) {
  const value = text.trim()
  try {
    if (/^https:\/\//.test(value) || value.startsWith('#design=')) {
      const parsed = new URL(value, location.href)
      const fromLink = designFrom(parsed.hash)
      if (fromLink && parsed.origin === location.origin && parsed.pathname.startsWith('/city'))
        return { value: fromLink }
    }
  } catch {}
  return readDesign(value)
}
export const plotName = (n) => 'No. ' + n.toLocaleString('en-US')
export const neighborhoodName = (n) => 'District ' + String(n).padStart(2, '0')
export const linkForAddress = (n) => location.origin + publicPath(n)
