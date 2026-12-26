// One lot is 100 × 100 model units. Both axes run toward the viewer.
// Draw the sunlit y-face, darker x-face and roof as separate planes.
export const iso = (x, y, z = 0) => [x - y, (x + y) / 2 - z]
export const tau = 2 * Math.PI
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export const random = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

const profiles = {
  day: [1, 1, 1, 0, 0, 0],
  sunset: [1.04, 0.78, 0.61, 17, 1, 25],
  night: [0.26, 0.35, 0.49, 11, 15, 36],
}
export const validTime = (time) => (Object.hasOwn(profiles, time) ? time : 'day')

export function paint(ctx, time) {
  time = validTime(time)
  const night = time === 'night',
    dusk = time === 'sunset'
  const profile = profiles[time]
  const lamp = night ? '#ffe090' : dusk ? '#ffecab' : '#fff7d8'
  const palette = new Map()
  // Negative steps cool the shadows, positive steps warm the highlights.
  function c(hex, level = 0) {
    if (!level && time === 'day') return hex
    const key = hex + level
    if (palette.has(key)) return palette.get(key)
    const rgb = parseInt(hex.slice(1), 16)
    const channel = (n, i, shadow, sun) => {
      const value = level < 0 ? n - (shadow - n) * level : n + (sun - n) * level
      return clamp(Math.round(value * profile[i] + profile[i + 3]), 0, 255)
    }
    const color =
      'rgb(' +
      channel(rgb >> 16, 0, 19, 255) +
      ',' +
      channel((rgb >> 8) & 255, 1, 36, 252) +
      ',' +
      channel(rgb & 255, 2, 75, 220) +
      ')'
    palette.set(key, color)
    return color
  }
  const path = (points) => {
    ctx.beginPath()
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        x = p[0] - p[1],
        y = (p[0] + p[1]) / 2 - (p[2] || 0)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
  }
  function face(points, fill) {
    path(points)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  function edge(points, color, width = 1) {
    path(points)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  function rect(x, y, z, w, d, color) {
    face(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y + d, z],
        [x, y + d, z],
      ],
      color,
    )
  }
  function box(x, y, z, w, d, h, hex, top = hex) {
    const a = x + w,
      b = y + d,
      t = z + h
    face(
      [
        [a, y, z],
        [a, b, z],
        [a, b, t],
        [a, y, t],
      ],
      c(hex, -0.26),
    )
    face(
      [
        [x, b, z],
        [a, b, z],
        [a, b, t],
        [x, b, t],
      ],
      c(hex),
    )
    rect(x, y, t, w, d, c(top, 0.16))
  }
  function oval(x, y, z, rx, ry, fill) {
    ctx.beginPath()
    ctx.ellipse(x - y, (x + y) / 2 - z, rx, ry, 0, 0, tau)
    ctx.fillStyle = fill
    ctx.fill()
  }
  const shade = (x, y, rx, ry, opacity = 0.22, z = 0) =>
    oval(x, y, z, rx, ry, 'rgba(19,45,60,' + opacity + ')')
  const ring = (x, y, z, r, n = 12, angle = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i * tau) / n + angle
      return [x + r * Math.cos(a), y + r * Math.sin(a), z]
    })
  // Faceted truncated cones serve as cylinders, tower lights, and roofs.
  function round(x, y, z, r, h, hex, r2 = r, n = 12, top = hex) {
    const bottom = ring(x, y, z, r, n),
      upper = ring(x, y, z + h, r2, n)
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * tau) / n
      const j = (i + 1) % n
      if (Math.cos(a) + Math.sin(a) >= -0.01 || r2 < r) {
        face(
          [bottom[i], bottom[j], upper[j], upper[i]],
          c(hex, Math.round((0.22 * Math.sin(a - 0.96) - 0.09) * 10) / 10),
        )
      }
    }
    if (r2 > 0) face(upper, c(top, 0.21))
  }
  function glow(x, y, z, r, color = '255,190,79', alpha = 0.7) {
    if (!night && !dusk) return
    const u = x - y,
      v = (x + y) / 2 - z
    const g = ctx.createRadialGradient(u, v, 0, u, v, r)
    g.addColorStop(0, 'rgba(' + color + ',' + alpha + ')')
    g.addColorStop(1, 'rgba(' + color + ',0)')
    ctx.fillStyle = g
    ctx.fillRect(u - r, v - r, r * 2, r * 2)
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  return { ctx, time, night, dusk, lamp, c, face, edge, rect, box, oval, shade, ring, round, glow }
}
