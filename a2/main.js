import { languageFor, translate } from './language.js'
import * as T from './vendor/three.js'
import { loadApartment } from './archive.js'
import { createRoom } from './material.js'
import { createWardrobe } from './wardrobe.js'
import { defaults, readLook, furniture } from './furniture.js'
import { controls } from './controls.js'
import { views, makeCollision, roomAt, wideFov } from './navigation.js'

const $ = (q) => document.querySelector(q)
const initialLanguage = languageFor(location.search, navigator.language)
translate(initialLanguage)
const canvas = $('#view')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const state = readLook(location.hash)
const lightKeys = ['dusk', 'lamps', 'drapeLiving', 'drapeBed']
const animated = [...lightKeys, 'left', 'right']
const duration = { dusk: 740, lamps: 280, drapeLiving: 1540, drapeBed: 1340, left: 970, right: 970 }

function progress(fraction) {
  $('#progress').style.transform = 'scaleX(' + fraction + ')'
  if (fraction > 0.88) $('#loadText').textContent = initialLanguage === 'fa' ? 'در حال نورپردازی' : 'Lighting the rooms'
}

async function run() {
  if (
    !canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
  ) {
    throw new Error('This tour needs WebGL 2. Try opening the link in another browser.')
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })
  renderer.debug.onShaderError = () => {
    throw new Error('The 3D materials could not load. Please try a browser with WebGL 2.')
  }
  const camera = new T.PerspectiveCamera(59, 1, 0.018, 70)
  const { config, tex, geom } = await loadApartment(renderer, progress)
  const { scene, common, probe } = createRoom(config, tex, geom)
  const furnish = furniture(scene, config, tex)
  const closet = createWardrobe({ scene, common, tex, config })
  const walls = makeCollision(config.blocks)
  const pos = camera.position
  const current = { ...state }
  const motions = new Map()
  const keys = new Set()
  const pad = { x: 0, z: 0 }
  let yaw = 0,
    pitch = 0,
    lastFrame = 0,
    requested = false,
    reflect = true
  const ui = controls(state, { go, reset, apply, animate, projection })

  // Schedule work only when the visitor moves, a setting changes or an
  // animation is active. Rebuild the reflection probes at rest.
  function invalidate() {
    if (requested) return
    requested = true
    requestAnimationFrame(frame)
  }
  function updateDoors() {
    closet.update(current.right, current.left)
    walls.doors(current.left, current.right)
    if (!walls.free(pos.x, pos.z, state) && pos.z > 1.55 && pos.x > 2.39) pos.z = 1.55
  }
  function apply() {
    furnish(state)
    updateDoors()
    // A longer table can occupy a spot that was walkable a moment ago.
    if (!walls.free(pos.x, pos.z, state)) {
      const [x, z] = walls.nearest(pos.x, pos.z, state)
      pos.x = x
      pos.z = z
    }
    reflect = true
    invalidate()
  }
  function animate() {
    const now = performance.now()
    for (const key of animated) {
      if (motions.get(key)?.to === state[key]) continue
      const distance = Math.abs(state[key] - current[key])
      if (!distance) motions.delete(key)
      else
        motions.set(key, {
          start: now,
          from: current[key],
          to: state[key],
          ms: reduced.matches ? 0 : duration[key] * distance,
        })
    }
    reflect = true
    invalidate()
  }
  function advance(now) {
    let hinges = false
    for (const [key, m] of motions) {
      const t = m.ms ? Math.max(0, Math.min(1, (now - m.start) / m.ms)) : 1
      current[key] = m.from + (m.to - m.from) * t * t * (3 - 2 * t)
      if (key === 'left' || key === 'right') hinges = true
      else common[key].value = current[key]
      if (t === 1) motions.delete(key)
    }
    if (hinges) updateDoors()
  }
  function projection() {
    const a = camera.aspect
    const close = state.room === 3
    camera.fov = close
      ? Math.max(88, Math.min(118, (2 * Math.atan(0.84 / a) * 180) / Math.PI))
      : a < 1
        ? 80
        : Math.max(51, Math.min(66, 93 / a))
    if (state.wide && !close) camera.fov = wideFov(a, camera.fov)
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9] = close ? -0.02 : -0.178
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    invalidate()
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt((w < 760 ? 1650000 : 3950000) / (w * h))),
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    renderer.getDrawingBufferSize(common.viewport.value)
    projection()
  }
  function mark(i) {
    if (state.room === i) return
    state.room = i
    ui.setPanel(false)
    ui.paint()
    projection()
  }
  function go(i) {
    const [x, z, a, narrow] = views[i]
    pos.set(x, 1.366, z)
    yaw = camera.aspect < 0.85 ? narrow : a
    pitch = i === 3 ? 0.026 : -0.026
    mark(i)
    projection()
  }
  function reset() {
    Object.assign(state, defaults)
    go(0)
    ui.paint()
    apply()
    animate()
    if (location.hash) history.replaceState(null, '', location.href.split('#')[0])
  }

  function walk(seconds) {
    const key = (a, b) => +(keys.has(a) || keys.has(b))
    const u = pad.x + key('d', 'arrowright') - key('a', 'arrowleft')
    const v = pad.z + key('s', 'arrowdown') - key('w', 'arrowup')
    if (!u && !v) return false
    const step = (1.68 * seconds) / Math.max(1, Math.hypot(u, v))
    const x = pos.x + step * (u * Math.cos(yaw) + v * Math.sin(yaw))
    const z = pos.z + step * (v * Math.cos(yaw) - u * Math.sin(yaw))
    if (walls.free(x, pos.z, state)) pos.x = x
    if (walls.free(pos.x, z, state)) pos.z = z
    mark(roomAt(pos.x, pos.z, state.room))
    return true
  }
  function frame(now) {
    requested = false
    const delta = Math.min(0.055, (now - lastFrame) / 1000)
    lastFrame = now
    if (motions.size) advance(now)
    const moving = walk(delta)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (reflect && !motions.size) {
      probe(renderer)
      reflect = false
    }
    renderer.render(scene, camera)
    if (moving || motions.size) invalidate()
  }

  // Picking uses the same visible furnishings as the renderer. The moving
  // curtain fabric lives in the vertex shader, so intersect its track too.
  const ray = new T.Raycaster()
  function objectAt(x, y) {
    ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera)
    const hit = ray.intersectObjects(
      scene.children.filter(
        (m) => m.visible && (m.geometry?.attributes.lux || m.name.startsWith('wardrobe-liner')),
      ),
      false,
    )[0]
    const { direction: d, origin: o } = ray.ray
    if (d.z < 0) {
      const t = (-2.632 - o.z) / d.z
      const X = o.x + t * d.x,
        Y = o.y + t * d.y
      if (t > 0 && t < (hit?.distance ?? Infinity) + 0.085 && Y > 0 && Y < 2.83) {
        if (X >= -4.56 && X < 0.31 && current.drapeLiving > 0.55) return 'drapeLiving'
        if (X >= 1.59 && X < 4.69 && current.drapeBed > 0.55) return 'drapeBed'
      }
    }
    if (!hit) return null
    const { object, point: p } = hit
    const tag = object.userData.tag || object.name
    if (/^(drape|sheer)/.test(tag)) return +tag.at(-1) < 2 ? 'drapeLiving' : 'drapeBed'
    if (/^(closet|wardrobe-liner)[0-3]$/.test(tag)) return +tag.at(-1) < 2 ? 'right' : 'left'
    if (tag === 'switch' || tag === 'bedSwitch') return 'lamps'
    if (
      object.userData.emits ||
      (p.x < -3.62 && p.x > -4.6 && p.y > 1.34 && p.z > 1.41 && p.z < 2.34) ||
      (Math.abs(p.x + 0.857) < 0.185 && p.y > 1.96 && p.z > -1.88 && p.z < -0.5) ||
      (p.x > 4.17 &&
        p.x < 4.56 &&
        p.y > 0.7 &&
        p.y < 1.72 &&
        (Math.abs(p.z - 1.042) < 0.17 || Math.abs(p.z + 1.834) < 0.17))
    )
      return 'lamps'
    if (tag === 'reading' || tag.startsWith('sofa')) return 'sofa'
    if (tag.startsWith('tables')) return 'tables'
    if (tag.startsWith('stools')) return 'stools'
    if (tag.startsWith('bed')) return 'bedding'
    if (tag === 'print') return 'art'
    if (tag === 'kitchen' && p.x > 0.7) return 'kitchen'
    return null
  }
  function stopPad() {
    pad.x = pad.z = 0
    $('#pad i').style.transform = ''
  }
  function stop() {
    keys.clear()
    stopPad()
  }
  for (const target of [canvas, $('#pad')]) {
    let id, x, y, startX, startY, dragged
    target.onpointerdown = (e) => {
      if (id !== undefined || e.button !== 0) return
      id = e.pointerId
      target.setPointerCapture(id)
      startX = x = e.clientX
      startY = y = e.clientY
      dragged = false
      ui.hideHelp()
    }
    target.onpointermove = (e) => {
      if (id !== e.pointerId) return
      const a = e.clientX - x,
        b = e.clientY - y
      if (target === canvas) {
        if (!dragged && Math.hypot(e.clientX - startX, e.clientY - startY) < 5) return
        dragged = true
        yaw -= a * 0.0044
        pitch = Math.max(-1.23, Math.min(1.4, pitch - b * 0.0044))
        x = e.clientX
        y = e.clientY
      } else {
        const n = Math.max(29, Math.hypot(a, b))
        pad.x = a / n
        pad.z = b / n
        $('#pad i').style.transform = 'translate(' + pad.x * 26 + 'px,' + pad.z * 26 + 'px)'
      }
      invalidate()
    }
    target.onpointerup = (e) => {
      if (id !== e.pointerId) return
      if (target === canvas && !dragged && Math.hypot(e.clientX - startX, e.clientY - startY) < 6) {
        ui.handleTap(objectAt(e.clientX, e.clientY))
      }
      id = undefined
      if (target !== canvas) stopPad()
    }
    target.onlostpointercapture = target.onpointercancel = (e) => {
      if (id !== e.pointerId) return
      id = undefined
      if (target !== canvas) stopPad()
    }
  }
  function onKey(e) {
    // A system shortcut can consume the keyup for a held walking key.
    if (e.metaKey || e.key === 'Meta') keys.clear()
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const k = e.key.toLowerCase()
    if (/^arrow(up|left|down|right)$|^[wasd]$/.test(k)) {
      e.preventDefault()
      ui.hideHelp()
      keys.add(k)
      invalidate()
    } else if (!e.repeat) ui.shortcut(k)
  }
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Meta') keys.clear()
    else keys.delete(e.key.toLowerCase())
  })
  window.addEventListener('blur', stop)
  window.addEventListener('resize', resize)
  window.addEventListener('hashchange', () => {
    Object.assign(state, readLook(location.hash))
    go(state.room)
    ui.setPanel(false)
    ui.paint()
    apply()
    animate()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
    else invalidate()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    reflect = true
    invalidate()
  })
  resize()
  go(state.room)
  for (const key of lightKeys) common[key].value = state[key]
  apply()
  progress(1)
  frame(performance.now())
  $('#viewer').inert = false
  document.body.dataset.ready = 'true'
  setTimeout(() => $('#loading')?.remove(), 470)
}

$('#retry').onclick = () => location.reload()
run().catch((err) => {
  $('#loadText').textContent = initialLanguage === 'fa' ? 'بارگذاری واحد ممکن نشد. اینترنت و پشتیبانی مرورگر از وب‌جی‌ال را بررسی کنید.' : err.message || 'This browser could not load the apartment.'
  $('.track').hidden = true
  $('#retry').hidden = false
  console.error(err)
})
