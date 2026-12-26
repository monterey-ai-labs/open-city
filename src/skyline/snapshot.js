import { artV1 } from './data.js'

// Version 1 has a time marker and four base64url characters per lot.
// The 24 bits are address (6), floors (3), wall + trim (4), roof tile
// (6) and shape (5). Addresses keep the picture independent of changes
// in the layout algorithm. No GitHub metadata travels in a postcard.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const times = { d: 'day', s: 'sunset', n: 'night' }
const { roofs, colors, forms } = artV1
const validCount = (count) => Number.isInteger(count) && count >= 1 && count <= 64

export function pack(scene) {
  const { lots, time } = scene || {}
  if (
    !Array.isArray(lots) ||
    !validCount(lots.length) ||
    typeof time !== 'string' ||
    times[time[0]] !== time
  )
    return null
  let code = '1' + time[0]
  const seen = new Set()
  for (const lot of lots) {
    const { address, building } = lot || {}
    if (!validCount(address) || seen.has(address) || !building) return null
    const { floors } = building
    const color = colors.findIndex((c) => c.wall === building.wall && c.accent === building.accent)
    const roof = roofs.indexOf(building.roof)
    const form = forms.findIndex(
      (f) => f.type === building.type && f.style === building.style && f.feature === building.feature,
    )
    if (!Number.isInteger(floors) || floors < 1 || floors > 6 || color < 0 || roof < 0 || form < 0)
      return null
    seen.add(address)
    const word = ((address - 1) << 18) | ((floors - 1) << 15) | (color << 11) | (roof << 5) | form
    for (const shift of [18, 12, 6, 0]) code += alphabet[(word >>> shift) & 63]
  }
  return code
}

export function unpack(code) {
  if (
    typeof code !== 'string' ||
    !validCount((code.length - 2) / 4) ||
    code[0] !== '1' ||
    !Object.hasOwn(times, code[1])
  )
    return null
  const lots = []
  const seen = new Set()
  for (let i = 2; i < code.length; i += 4) {
    let word = 0
    for (let j = 0; j < 4; j++) {
      const digit = alphabet.indexOf(code[i + j])
      if (digit < 0) return null
      word = (word << 6) | digit
    }
    const address = (word >>> 18) + 1
    const floors = ((word >>> 15) & 7) + 1
    const paint = colors[(word >>> 11) & 15]
    const roof = roofs[(word >>> 5) & 63]
    const shape = forms[word & 31]
    if (seen.has(address) || floors > 6 || !paint || !roof || !shape) return null
    seen.add(address)
    const { type, style, feature } = shape
    const building = { type, floors, style, feature, wall: paint.wall, roof, accent: paint.accent }
    lots.push({ address, building })
  }
  return { lots, time: times[code[1]] }
}
