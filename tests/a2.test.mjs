import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decodeGeometry, loadTextures, unpack } from '../a2/archive.js'
import {
  catalog,
  categories,
  defaults,
  furniture,
  lookHash,
  readLook,
  selectDesign,
  selection,
  switchDoors,
} from '../a2/furniture.js'
import { createRoom } from '../a2/material.js'
import { createWardrobe, doorFootprints } from '../a2/wardrobe.js'
import { makeCollision, views } from '../a2/navigation.js'

const file = (name) => new URL('../a2/' + name, import.meta.url)
const archive = readFileSync(file('apartment.bin'))
const { config, geometry, textures, wardrobe } = unpack(archive)
const raw = gunzipSync(wardrobe)
config.wardrobeLight = new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2)
const geom = await decodeGeometry(geometry, config)
const tex = Object.fromEntries(Object.keys(textures).map((key) => [key, { name: key }]))
const { scene, common } = createRoom(config, tex, geom)
const renderDesign = furniture(scene, config, tex)
const closet = createWardrobe({ scene, common, tex, config })
const meshes = (tag) => scene.children.filter((m) => m.userData.tag === tag)
const shown = (tag) => meshes(tag).length > 0 && meshes(tag).every((m) => m.visible)

test('Loaded images reach WebGL even if the browser defers explicit decoding', async (t) => {
  const original = globalThis.Image
  t.after(() => {
    if (original === undefined) delete globalThis.Image
    else globalThis.Image = original
  })
  const renderer = { capabilities: { getMaxAnisotropy: () => 1 } }
  let broken = false
  globalThis.Image = class {
    set src(url) {
      assert.match(url, /^blob:/)
      queueMicrotask(() => broken ? this.onerror?.() : this.onload?.())
    }
    decode() {
      throw new Error('Explicit decoding deferred')
    }
  }
  const sample = { sky: textures.sky }
  const loaded = await loadTextures(sample, [], renderer)
  assert.ok(loaded.sky.image instanceof globalThis.Image)
  assert.equal(loaded.sky.version, 1)
  broken = true
  await assert.rejects(loadTextures(sample, [], renderer), /texture/i)
})

test('The archive has complete, contiguous draw ranges and all referenced textures', () => {
  assert.throws(() => unpack(archive.subarray(0, -1)))
  const [n, faces] = config.header
  assert.equal(n, geom.attributes.position.count)
  assert.equal(faces * 3, geom.index.count)
  let v = 0,
    k = 0
  for (const g of config.meta) {
    assert.equal(g.base, v)
    assert.equal(g.index, k)
    for (let i = k; i < k + g.count; i++) {
      const ref = geom.index.getX(i)
      if (ref < v || ref >= v + g.size) assert.fail('Cross-group vertex reference in ' + g.tag)
    }
    v += g.size
    k += g.count
    const material = config.materials[g.mat]
    for (const key of ['map', 'normal', 'arm', 'roughMap']) if (material[key]) assert.ok(tex[material[key]])
  }
  assert.equal(v, n)
  assert.equal(k, faces * 3)
  for (const key of ['sky', 'alt0', 'alt1', 'light0', 'light1']) assert.ok(tex[key])
  for (const bytes of Object.values(textures))
    assert.equal(new TextDecoder().decode(bytes.subarray(8, 12)), 'WEBP')
})

test('A shared look preserves view, time, lights, both curtains, both door pairs and individual furniture', () => {
  assert.equal(lookHash(defaults), '')
  for (let flags = 0; flags < 64; flags++) {
    const look = { ...defaults, room: flags % 4 }
    for (const [i, key] of ['dusk', 'lamps', 'drapeBed', 'drapeLiving', 'left', 'right'].entries())
      look[key] = (flags >> i) & 1
    selectDesign(look, 'collection', flags % 3)
    selectDesign(look, 'sofa', (flags + 1) % 3)
    assert.equal(selection(look, 'collection'), -1)
    assert.deepEqual(readLook(lookHash(look)), look)
  }
  assert.deepEqual(readLook('#room=4&sofa=99&dusk=2&__proto__=x&lamps=-1&kitchen=NaN'), defaults)
})

test('Style previews exist, only one model per category draws, and the rug shadows follow the tables', () => {
  for (const group of categories.flat()) {
    assert.ok(catalog[group])
    for (let i = 0; i < 3; i++) assert.ok(existsSync(file('looks/' + group + i + '.webp')))
  }
  const state = { ...defaults }
  for (let i = 0; i < 3; i++) {
    selectDesign(state, 'collection', i)
    assert.equal(selection(state, 'collection'), i)
    renderDesign(state)
    for (let j = 0; j < 3; j++)
      for (const name of ['tables', 'rug', 'sofa', 'stools']) {
        assert.equal(shown(name + j), i === j)
        for (const obj of meshes(name + j))
          assert.equal(obj.material.uniforms.light0.value, j ? tex.alt0 : tex.light0)
      }
    selectDesign(state, 'tables', (i + 1) % 3)
    renderDesign(state)
    assert.ok(shown('sofa' + i) && shown('tables' + ((i + 1) % 3)) && shown('rug' + ((i + 1) % 3)))
  }
  renderDesign(defaults)
})

test('Each folded curtain can extend past its meeting point in either room', () => {
  for (let i = 0; i < 4; i++)
    for (const layer of ['drape', 'sheer']) {
      const [m] = meshes(layer + i)
      const u = m.material.uniforms
      const center = i < 2 ? -2.125 : 2.92
      const edge = u.cGeom.value.x + u.cTarget.value.y + u.cGeom.value.y * u.cTarget.value.x
      assert.ok((edge - center) * u.cGeom.value.y > 0.025)
      assert.equal(u.cTarget.value.w, i < 2 ? 0 : 1)
      assert.equal(u.drapeLiving, common.drapeLiving)
      assert.equal(u.drapeBed, common.drapeBed)
      assert.equal(u.lamps, common.lamps)
      assert.ok(m.geometry.boundingBox.min.x < center && m.geometry.boundingBox.max.x > center)
    }
})

test('Pair controls, hinges, interior light and veneer survive open and close', () => {
  const state = { ...defaults }
  const face = meshes('closet2').find((m) => m.material.uniforms.albedoMap.value === tex.oak_veneer_01)
  const tint = () => face.material.uniforms.base.value.getHex()
  const oak = tint()
  selectDesign(state, 'finish', 1)
  renderDesign(state)
  const ebony = tint()
  assert.notEqual(oak, ebony)
  const shell = meshes('closetCase')[0]
  const closed = shell.geometry
  switchDoors(state, 'left')
  closet.update(state.right, state.left)
  assert.equal(closet.root.visible, true)
  assert.notEqual(shell.geometry, closed)
  assert.ok(face.rotation.y > 1)
  assert.equal(meshes('closet0')[0].rotation.y, 0)
  switchDoors(state, 'both')
  closet.update(state.right, state.left)
  assert.ok(meshes('closet0')[0].rotation.y > 1)
  assert.equal(closet.root.children[0].material.uniforms.open.value.x, 1)
  switchDoors(state, 'both')
  closet.update(state.right, state.left)
  assert.equal(closet.root.visible, false)
  assert.equal(shell.geometry, closed)
  assert.equal(tint(), ebony)
  renderDesign(defaults)
})

test('All viewpoints remain accessible and the relocated switch clears swinging doors', () => {
  const floor = makeCollision(config.blocks)
  const plate = meshes('bedSwitch')
  assert.equal(plate.length, 2)
  for (let step = 0; step <= 40; step++) {
    const f = step / 40
    floor.doors(f, 1 - f)
    const shapes = doorFootprints(1 - f, f)
    for (const shape of shapes)
      for (const [x, z] of [...shape.door, ...shape.handle]) {
        assert.ok(x <= 5.001 && z < 2.442 && z > 1.78)
        assert.ok(plate.every((m) => m.geometry.boundingBox.max.z < z))
        assert.equal(floor.free(x, z, defaults), false)
      }
    for (const [x, z] of views)
      for (const tables of [0, 1, 2]) assert.ok(floor.free(x, z, { ...defaults, tables }))
  }
  assert.ok(floor.free(1.49, 1.96, defaults), 'The bedroom opening must stay clear')
  assert.ok(!floor.free(1.49, 0.1, defaults))
  assert.ok(!floor.free(3.7, -0.31, defaults))
})

test('A table switch cannot leave the visitor stuck inside the replacement', () => {
  const collision = makeCollision(config.blocks)
  const x = -2.62,
    z = 1.0,
    look = { ...defaults, tables: 1 }
  assert.equal(collision.free(x, z, defaults), true)
  assert.equal(collision.free(x, z, look), false)
  const [a, b] = collision.nearest(x, z, look)
  assert.ok(collision.free(a, b, look))
  assert.ok(Math.hypot(a - x, b - z) < 0.35)
})

test('Wide expands the camera on phones and desktops and survives sharing', async () => {
  const { wideFov } = await import('../a2/navigation.js')
  for (const ratio of [4 / 3, 16 / 9]) {
    const vertical = wideFov(ratio, 55)
    const horizontal = (360 / Math.PI) * Math.atan(ratio * Math.tan(vertical * Math.PI / 360))
    assert.ok(Math.abs(horizontal - 110) < 1e-6)
  }
  assert.equal(wideFov(0.5, 80), 110)
  assert.ok(wideFov(3, 51) > 51)
  assert.equal(readLook(lookHash({ ...defaults, wide: 1 })).wide, 1)
  assert.equal(readLook('#wide=2').wide, 0)
})

test('Language links preserve room and camera settings, including explicit English', async () => {
  const { languageFor, shareLink, rooms, persianCatalog } = await import('../a2/language.js')
  assert.equal(languageFor('', 'fa-IR'), 'fa')
  assert.equal(languageFor('?lang=en', 'fa'), 'en')
  assert.equal(languageFor('?lang=invalid', 'en'), 'en')
  const state = { ...defaults, room: 1, wide: 1, stools: 2 }
  for (const lang of ['fa', 'en']) {
    const url = new URL(shareLink('https://bits.aliirani.com/a2/', lang, lookHash(state)))
    assert.equal(languageFor(url.search, 'de'), lang)
    assert.deepEqual(readLook(url.hash), state)
    assert.equal(rooms[lang].length, views.length)
  }
  for (const key of Object.keys(catalog)) assert.equal(persianCatalog[key].length, catalog[key].length)
})

test('Furniture markers land on the same objects that direct taps select', async () => {
  const T = await import('../a2/vendor/three.js')
  const { candidates } = await import('../a2/markers.js')
  const { createPicker, wideFov } = await import('../a2/navigation.js')
  const camera = new T.PerspectiveCamera(59, 1, 0.018, 70)
  const pick = createPicker(T, scene, camera, defaults)
  for (const [w, h] of [[960, 600], [390, 844]]) {
    for (const [i, [x, z, yaw, narrow]] of views.entries()) {
      const a = w / h
      camera.position.set(x, 1.366, z)
      camera.rotation.set(i === 3 ? .026 : -.026, a < .85 ? narrow : yaw, 0, 'YXZ')
      camera.aspect = a
      const normal = i === 3 ? Math.max(88, Math.min(118, 2 * Math.atan(.84 / a) * 180 / Math.PI))
        : a < 1 ? 80 : Math.max(51, Math.min(66, 93 / a))
      for (const fov of i === 3 ? [normal] : [normal, wideFov(a, normal)]) {
        camera.fov = fov
        camera.updateProjectionMatrix()
        camera.projectionMatrix.elements[9] = i === 3 ? -.02 : -.178
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
        camera.updateMatrixWorld()
        for (let j = 0; j < 3; j++) {
          renderDesign({ ...defaults, stools: j, tables: j, sofa: j })
          closet.update(0, 0)
          scene.updateMatrixWorld()
          const labels = candidates(scene, camera, w, h)
            .filter(({ key, points }) => points.some(p => pick(p.x, p.y, w, h) === key))
            .map(c => c.key)
          const required = [['sofa','art','tables'], a < 1 ? ['kitchen'] : ['kitchen','stools'], ['bedding'], ['left','right']]
          for (const key of required[i]) assert.ok(labels.includes(key), [key, w, i, j, fov].join(' '))
          if (i === 1) assert.ok(!labels.includes('bedding'), 'A wall obscures the bed')
        }
      }
    }
  }
})
