import { clamp, paint, validTime } from './paint.js'
import { address, district, drawScene, spot, start, visible } from './scene.js'
export { drawHero } from './scene.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const projected = (a, v) => ({ x: v.w / 2 + (a.u - v.x) * v.scale, y: v.h / 2 + (a.v - v.y) * v.scale })
const marked = (scene, a, v) =>
  v.scale > 0.27 &&
  (scene.active < 0 || distance(projected(a, v), pinAt(scene.addresses[scene.active], v)) > 26)
function pinAt(a, v) {
  const point = projected(a, v)
  point.y -= a.height * v.scale + 28
  return point
}

function hit(scene, v, point) {
  if (scene.active >= 0 && distance(point, pinAt(scene.addresses[scene.active], v)) <= 18)
    return scene.active
  for (const a of scene.near) if (marked(scene, a, v) && distance(point, projected(a, v)) <= 14) return a.id
  const u = (point.x - v.w / 2) / v.scale + v.x
  const t = (point.y - v.h / 2) / v.scale + v.y
  let fallback = -1
  for (let i = scene.fixed.length - 1; i >= 0; i--) {
    const a = scene.fixed[i]
    if (a.id === undefined) continue
    const dx = Math.abs(u - a.u),
      dy = t - a.v
    if (dx + 2 * Math.abs(dy) <= 100 || (a.height && dx < 68 && dy < 0 && dy > -a.height - 15 + 0.4 * dx)) {
      if (!a.obscures) return a.id
      if (fallback < 0) fallback = a.id
    }
  }
  return fallback
}

function outlines(ctx, scene, view, hover) {
  const { scale } = view
  const halo = (id, active) => {
    const pos = scene.addresses[id]
    ctx.save()
    ctx.translate(pos.u, pos.v)
    ctx.scale(1 / scale, 1 / scale)
    ctx.beginPath()
    ctx.moveTo(0, -50 * scale)
    ctx.lineTo(100 * scale, 0)
    ctx.lineTo(0, 50 * scale)
    ctx.lineTo(-100 * scale, 0)
    ctx.closePath()
    if (!active || !scene.addresses[id].height) {
      ctx.fillStyle = active ? 'rgba(60,170,255,0.22)' : 'rgba(255,255,220,0.24)'
      ctx.fill()
    }
    ctx.lineWidth = active ? 5.5 : 2
    ctx.lineJoin = 'round'
    ctx.strokeStyle = active ? '#1472ff' : '#ffffee'
    if (active) {
      ctx.shadowBlur = 9
      ctx.shadowColor = '#2981ff'
    }
    ctx.stroke()
    if (active) {
      ctx.lineWidth = 2.3
      ctx.strokeStyle = '#dbfdff'
      ctx.stroke()
    }
    ctx.restore()
  }
  if (hover >= 0 && hover !== scene.active) halo(hover, false)
  if (scene.active >= 0) halo(scene.active, true)
}
function markers(ctx, scene, view, t) {
  const { scale } = view
  if (scale > 0.27) {
    const r = clamp(10 * scale + 2, 7, 15)
    for (const a of scene.near) {
      if (!marked(scene, a, view)) continue
      const b = projected(a, view)
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,245,0.9)'
      ctx.fill()
      ctx.strokeStyle = '#42766d'
      ctx.lineWidth = 1.9
      ctx.beginPath()
      ctx.moveTo(-r * 0.46, 0)
      ctx.lineTo(r * 0.46, 0)
      ctx.moveTo(0, -r * 0.46)
      ctx.lineTo(0, r * 0.46)
      ctx.stroke()
      ctx.restore()
    }
  }
  if (scene.active < 0) return
  const active = scene.addresses[scene.active]
  const pin = pinAt(active, view)
  ctx.save()
  ctx.translate(pin.x, pin.y + Math.sin(t * 2.7) * 2.2)
  ctx.scale(clamp(0.65 + scale * 0.54, 0.76, 1.2), clamp(0.65 + scale * 0.54, 0.76, 1.2))
  ctx.beginPath()
  ctx.arc(0, 0, 12, Math.PI * 0.78, Math.PI * 2.22)
  ctx.lineTo(0, 19)
  ctx.closePath()
  ctx.lineWidth = 2.3
  ctx.strokeStyle = '#fff'
  ctx.fillStyle = '#106ffd'
  ctx.shadowColor = 'rgba(30,56,119,0.25)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 3
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, 4.3, 0, Math.PI * 2)
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.restore()
}

// The camera only moves images. Repaint a lot when its design changes or
// when it crosses into a more detailed scale. Discard old designs first.
function artwork(canvas) {
  const images = new Map()
  const budget = 18_000_000
  let pixels = 0,
    time,
    scale,
    frame = 0,
    previous = 0,
    lastZoom = 0
  function begin(nextTime, factor, scene, view) {
    if (time !== nextTime) clear()
    time = nextTime
    frame++
    // At high DPI a full district of tall buildings needs a different
    // resolution than one big close-up. Leave room for ground and traffic.
    const desired = factor > 2.3 ? 3 : factor > 1.15 ? 1.65 : factor > 0.65 ? 1 : 0.65
    if (previous === desired && Math.abs(lastZoom - view.scale) < 0.24 && pixels < budget * 1.1) return
    lastZoom = view.scale
    previous = desired
    let area = 0
    const unique = new Set()
    for (const obj of scene.fixed) {
      if (!visible(obj, view) || unique.has(obj.key)) continue
      unique.add(obj.key)
      area += 2 * obj.w * (obj.up + obj.down)
    }
    const limit = Math.floor(4 * Math.sqrt((budget - 5_000_000) / Math.max(1, area))) / 4
    scale = Math.min(desired, Math.max(0.65, limit))
  }
  function clear() {
    for (const entry of images.values()) entry.image.width = 0
    pixels = 0
    previous = 0
    images.clear()
  }
  function blit(ctx, obj) {
    const { key, w, up, down } = obj
    const quality = key === 'ground' ? Math.min(1, scale) : scale
    let entry = images.get(key)
    if (entry) images.delete(key)
    if (!entry || entry.quality !== quality) {
      const image = entry?.image || canvas.ownerDocument.createElement('canvas')
      if (entry) pixels -= image.width * image.height
      image.width = Math.ceil(2 * w * quality)
      image.height = Math.ceil((up + down) * quality)
      const local = image.getContext('2d')
      local.scale(quality, quality)
      local.translate(w, up)
      obj.draw(paint(local, time))
      pixels += image.width * image.height
      entry = { image, quality }
    }
    entry.frame = frame
    images.set(key, entry)
    const { image } = entry
    if (obj.obscures) ctx.globalAlpha = 0.18
    ctx.drawImage(image, obj.u - w, obj.v - up, image.width / entry.quality, image.height / entry.quality)
    if (obj.obscures) ctx.globalAlpha = 1
    while (pixels > budget && images.size > 1) {
      const [k, old] = images.entries().next().value
      if (old.frame === frame) break
      pixels -= old.image.width * old.image.height
      old.image.width = 0
      images.delete(k)
    }
  }
  return { begin, blit, clear }
}

// Lots are replaced as an array. Preview is a local overlay on the selected
// address. Only explicit focus requests move the visitor's camera.
export function createCity(canvas, options = {}) {
  const ctx = canvas.getContext('2d', { alpha: false })
  const view = { w: 0, h: 0, x: 0, y: 0, scale: 0 }
  const images = artwork(canvas)
  const state = { ...options }
  let scene = district(state)
  let hovering = -1,
    dirty = true,
    frame = 0,
    shown = true,
    dead = false,
    overview = false
  let anchor = state.focus || start
  let ratio = 1,
    last = 0,
    seconds = 0
  const points = new Map()
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const doc = canvas.ownerDocument
  const original = { cursor: canvas.style.cursor, touchAction: canvas.style.touchAction }
  const listen = (node, name, fn, opts) => {
    node.addEventListener(name, fn, opts)
    return () => node.removeEventListener(name, fn, opts)
  }
  canvas.style.cursor = 'grab'
  canvas.style.touchAction = 'none'
  const min = () =>
    state.readOnly ? Math.min(view.w / 2560, view.h / 1680) : Math.min(view.w / 2140, view.h / 1310)
  const normal = () => clamp(Math.min(view.w / 1470, view.h / 915), clamp(view.h / 810, 0.34, 0.46), 1.08)
  const play = () => {
    if (!frame && !dead && !state.paused && shown && !doc.hidden && view.w && view.h)
      frame = requestAnimationFrame(tick)
  }
  function invalidate() {
    dirty = true
    play()
  }
  function tick(now) {
    frame = 0
    if (dead || state.paused || !shown || doc.hidden || !view.w || !view.h) return
    const dt = Math.min(now - last, 100)
    if (dirty || (!media.matches && dt >= 32)) {
      if (!media.matches) seconds += dt / 1000
      last = now
      dirty = false
      const time = validTime(state.time)
      images.begin(time, ratio * view.scale, scene, view)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      drawScene(ctx, scene, view, time, seconds, images.blit, () => outlines(ctx, scene, view, hovering))
      markers(ctx, scene, view, seconds)
    }
    if (!media.matches) play()
  }
  function move(x, y) {
    anchor = null
    overview = false
    view.x = clamp(x, -1000, 1000)
    view.y = clamp(y, -135, 1040)
    invalidate()
  }
  function fit() {
    anchor = null
    overview = true
    if (state.frame && view.w && view.h) Object.assign(view, state.frame(scene, view))
    else {
      view.scale = min()
      view.x = 12
      view.y = 422
    }
    invalidate()
  }
  function focus(point) {
    const id = address(point)
    const a = scene.addresses[id < 0 ? address(start) : id]
    if (!view.scale || overview) view.scale = normal()
    // A short canvas shares the phone with the editor. Leave room below for
    // the harbour, but never push a tall roof or its marker above the frame.
    const harbour = clamp((535 - view.h) / 170, 0, 1) * view.h * 0.108
    const roof = a.height * view.scale
    const offset = Math.max(roof * 0.35 - harbour, Math.min(view.h * 0.28, roof + 46 - view.h / 2))
    move(a.u, a.v - offset / view.scale)
    anchor = point || start
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(7_000_000 / Math.max(1, w * h)))
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio)
    if (canvas.width === width && canvas.height === height && view.w === w && view.h === h) return
    canvas.width = width
    canvas.height = height
    view.w = w
    view.h = h
    if (!w || !h) return
    if (overview) fit()
    else if (anchor || !view.scale) {
      view.scale = normal()
      focus(anchor || state.focus)
    } else view.scale = Math.max(view.scale, min())
    invalidate()
  }
  function zoom(factor, at) {
    if (!Number.isFinite(factor) || factor <= 0 || !view.scale) return
    const before = view.scale
    view.scale = clamp(before * factor, min(), 2.8)
    if (!at && anchor) return focus(anchor)
    at = at || { x: view.w / 2, y: view.h / 2 }
    const k = 1 / before - 1 / view.scale
    move(view.x + (at.x - view.w / 2) * k, view.y + (at.y - view.h / 2) * k)
  }
  function position(event) {
    const box = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - box.left) * view.w) / box.width,
      y: ((event.clientY - box.top) * view.h) / box.height,
    }
  }
  let startPoint = null
  function hover(id) {
    if (id === hovering) return
    hovering = id
    canvas.style.cursor = id >= 0 ? 'pointer' : 'grab'
    invalidate()
  }
  function down(e) {
    if (e.button !== 0 || !view.scale) return
    const a = position(e)
    points.set(e.pointerId, a)
    startPoint = points.size === 1 ? a : null
    canvas.setPointerCapture(e.pointerId)
    hover(-1)
    canvas.style.cursor = 'grabbing'
  }
  function drag(e) {
    const before = points.get(e.pointerId)
    const after = position(e)
    if (!before) {
      if (!points.size && e.pointerType === 'mouse') hover(hit(scene, view, after))
      return
    }
    if (startPoint && distance(startPoint, after) < 5) return
    startPoint = null
    const other = [...points].find(([key]) => key !== e.pointerId)?.[1]
    points.set(e.pointerId, after)
    if (other) {
      const d = distance(before, other)
      const a = midpoint(before, other),
        b = midpoint(after, other)
      if (d > 0) zoom(distance(after, other) / d, a)
      move(view.x - (b.x - a.x) / view.scale, view.y - (b.y - a.y) / view.scale)
    } else move(view.x - (after.x - before.x) / view.scale, view.y - (after.y - before.y) / view.scale)
  }
  function end(e) {
    if (!points.delete(e.pointerId)) return
    const point = position(e)
    const selected = startPoint && e.type === 'pointerup' && distance(startPoint, point) < 6
    startPoint = null
    if (!points.size) canvas.style.cursor = 'grab'
    if (!selected) return
    const id = hit(scene, view, point)
    if (id >= 0) state.onSelect?.(spot(id))
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  const io = new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting
    if (shown) invalidate()
  })
  io.observe(canvas)
  const off = [
    listen(canvas, 'pointerdown', down),
    listen(canvas, 'pointermove', drag),
    listen(canvas, 'pointerleave', () => hover(-1)),
    listen(canvas, 'pointerup', end),
    listen(canvas, 'pointercancel', end),
    listen(canvas, 'lostpointercapture', end),
    listen(
      canvas,
      'wheel',
      (e) => {
        e.preventDefault()
        zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -160, 160) * 0.002), position(e))
      },
      { passive: false },
    ),
    listen(window, 'resize', resize),
    listen(doc, 'visibilitychange', invalidate),
    listen(media, 'change', invalidate),
  ]
  resize()
  return {
    zoom,
    fit,
    update(changes) {
      if (dead) return
      Object.assign(state, changes)
      if (state.readOnly && 'lots' in changes) hover(-1)
      if ('lots' in changes || 'preview' in changes || 'selected' in changes) scene = district(state)
      if (changes.focus) focus(changes.focus)
      else if (anchor && 'preview' in changes) focus(anchor)
      invalidate()
    },
    destroy() {
      if (dead) return
      dead = true
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      for (const stop of off) stop()
      for (const id of points.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
      points.clear()
      images.clear()
      Object.assign(canvas.style, original)
    },
  }
}
