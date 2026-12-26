// This small language is the entire public building format. A visitor can
// design a building by hand, with the editor or in a coding app. Never
// render markup, URLs, scripts or arbitrary text from a design.
export const types = ['house', 'shop', 'tower', 'temple', 'park']
export const roofs = ['gable', 'hip', 'flat', 'dome']
export const extras = ['garden', 'sign', 'solar', 'balcony', 'clock', 'none']
export const fields = ['type', 'floors', 'style', 'feature', 'wall', 'roof', 'accent']
const color = /^#[a-f\d]{6}$/i
export function validate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return 'Paste a single JSON object.'
  if (Object.keys(input).some((k) => !fields.includes(k)))
    return 'Use just the seven building fields shown in the example.'
  if (!types.includes(input.type)) return 'Choose a type from ' + types.join(', ') + '.'
  if (!Number.isInteger(input.floors) || input.floors < 1 || input.floors > 6)
    return 'Use a whole number of floors from 1 to 6.'
  if (!roofs.includes(input.style)) return 'Choose a roof style from ' + roofs.join(', ') + '.'
  if (!extras.includes(input.feature)) return 'Choose a feature from ' + extras.join(', ') + '.'
  for (const key of ['wall', 'roof', 'accent']) {
    if (typeof input[key] !== 'string' || !color.test(input[key]))
      return 'Give ' + key + ' a six-digit color like #f36452.'
  }
  return null
}
export function blueprint(value) {
  if (validate(value)) return null
  return Object.fromEntries(
    fields.map((k) => [k, typeof value[k] === 'string' ? value[k].toLowerCase() : value[k]]),
  )
}
export function readDesign(text) {
  if (typeof text !== 'string' || text.length > 2400)
    return { error: 'Paste only the seven fields in the example.' }
  const message = text.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1')
  try {
    const value = JSON.parse(message)
    const error = validate(value)
    return error ? { error } : { value: blueprint(value) }
  } catch {
    return { error: 'Check for missing quotes, commas or brackets.' }
  }
}
export const size = 8
export const capacity = size * size
export const maxDistrict = 100000
export const maxAddress = capacity * maxDistrict
export const addressAt = (district, { x, y }) => (district - 1) * capacity + y * size + x + 1
export const districtOf = (address) => Math.floor((address - 1) / capacity) + 1
export const spotAt = (address) => ({
  x: (address - 1) % size,
  y: Math.floor(((address - 1) % capacity) / size),
})
export const validAddress = (a) => Number.isInteger(a) && a > 0 && a <= maxAddress
export const isDistrict = (d) => Number.isInteger(d) && d > 0 && d <= maxDistrict
export const publicPath = (address) => (validAddress(address) ? '/city/' + address : '/city')
export const emptySpace = (district, plots, toward, random = Math.random) => {
  const occupied = new Set(plots.map((p) => p.address))
  const center = toward ? spotAt(toward) : { x: 5, y: 5 }
  const distance = (a) => Math.abs(a.x - center.x) + Math.abs(a.y - center.y)
  const spaces = []
  for (let id = 1; id <= capacity; id++) {
    const address = (district - 1) * capacity + id
    if (occupied.has(address)) continue
    spaces.push({ address, rank: distance(spotAt(address)) + random() * (toward ? 0.9 : 4) })
  }
  return spaces.sort((a, b) => a.rank - b.rank)[0]?.address || null
}
export const methods = ['editor', 'json', 'import']
export const firstPlan = {
  type: 'house',
  floors: 2,
  style: 'gable',
  feature: 'garden',
  wall: '#ffe9c6',
  roof: '#e65542',
  accent: '#218c85',
}
export const shareTitle = (address, building) => {
  const kind = { house: 'house', shop: 'shop', tower: 'tower', temple: 'temple', park: 'park' }[
    building?.type
  ]
  return kind && validAddress(address)
    ? 'Build next to ' + (kind === 'park' ? 'the park' : 'my ' + kind) + ' · No. ' + address
    : 'Build a city together'
}
// A link brings the design back to a private preview. Only a subsequent
// button press in the browser can publish it. Never attach an editing key.
export function designFragment(building) {
  const v = blueprint(building)
  return v ? '#design=' + fields.map((k) => String(v[k]).replace(/^#/, '')).join('.') : ''
}
export function designFrom(fragment) {
  if (!fragment.startsWith('#design=') || fragment.length > 96) return null
  const values = fragment.slice(8).split('.')
  if (values.length !== fields.length || !/^[1-6]$/.test(values[1])) return null
  return blueprint(
    Object.fromEntries(
      fields.map((field, i) => [field, i > 3 ? '#' + values[i] : i === 1 ? Number(values[i]) : values[i]]),
    ),
  )
}
export function designRequest(idea, current, destination) {
  const plan = blueprint(current) || firstPlan
  return [
    'Design one original building for a shared isometric city on OpenToken.',
    idea.trim() && 'My idea: ' + idea.trim(),
    'Use the following JSON format, changing the values to fit. Use a distinctive, harmonious palette with strong contrast.',
    JSON.stringify(plan),
    'type: ' + types.join(' | '),
    'floors: integer 1–6',
    'style: ' + roofs.join(' | '),
    'feature: ' + extras.join(' | '),
    'wall, roof, accent: #rrggbb colors.',
    'Reply with the JSON, then one clickable preview link using your choices. Format the link like this:',
    destination + designFragment(plan),
    'The seven values in the link follow the same field order as above. Omit the # on each color. No uploads, purchases or extra files. I will review and publish it myself.',
  ]
    .filter(Boolean)
    .join('\n')
}
