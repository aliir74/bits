import * as T from './vendor/three.js'
import { MeshoptDecoder } from './vendor/decoder.js'

// The standalone copy carries the same binary package as the hosted player.
async function readBytes(progress) {
  const embedded = document.getElementById('archive')
  if (embedded) {
    const raw = atob(embedded.textContent.trim())
    embedded.remove()
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    return bytes
  }
  const response = await fetch('./apartment.bin')
  if (!response.ok) throw new Error('The apartment could not be downloaded.')
  const total = Number(response.headers.get('Content-Length'))
  if (!total || !response.body || response.headers.get('Content-Encoding')) {
    return new Uint8Array(await response.arrayBuffer())
  }
  const stream = response.body.getReader()
  const bytes = new Uint8Array(total)
  let offset = 0
  for (;;) {
    const { done, value } = await stream.read()
    if (done) break
    bytes.set(value, offset)
    offset += value.byteLength
    progress(offset / total)
  }
  if (offset !== total) throw new Error('The download ended early.')
  return bytes
}

// A2v1 stores a little-endian manifest length, UTF-8 JSON, two compressed
// meshoptimizer streams in one gzip member, then offset-addressed WebP images.
export function unpack(bytes) {
  const size = new DataView(bytes.buffer, bytes.byteOffset, 8)
  const start = 8 + size.getUint32(4, true)
  if (size.getUint32(0) !== 0x41327631 || start > bytes.length) {
    throw new Error('Please reload to update the scene.')
  }
  const manifest = JSON.parse(new TextDecoder().decode(bytes.subarray(8, start)))
  const textures = {}
  for (const [key, [offset, length]] of Object.entries(manifest.textures)) {
    if (offset < manifest.geometryBytes || start + offset + length > bytes.length) {
      throw new Error('The scene is incomplete.')
    }
    textures[key] = bytes.subarray(start + offset, start + offset + length)
  }
  const [offset, length] = manifest.wardrobe
  if (start + offset + length !== bytes.length) throw new Error('The light maps are incomplete.')
  return {
    config: manifest.scene,
    wardrobe: bytes.subarray(start + offset),
    geometry: bytes.subarray(start, start + manifest.geometryBytes),
    textures,
  }
}

export async function decodeGeometry(data, config) {
  const zipped = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  const source = new Uint8Array(await new Response(zipped).arrayBuffer())
  const [count, faces] = config.header
  const packed = new Uint8Array(count * 24)
  const index = new Uint32Array(3 * faces)
  await MeshoptDecoder.ready
  MeshoptDecoder.decodeVertexBuffer(packed, count, 24, source.subarray(0, config.split))
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), faces * 3, 4, source.subarray(config.split))
  const mesh = new T.BufferGeometry()
  const position = new Float32Array(count * 3)
  const normal = new Int16Array(count * 3)
  const uv = new Float32Array(count * 2)
  const lux = new Uint16Array(count * 2)
  const day = new Uint8Array(count * 3)
  const bulb = new Uint8Array(count * 3)
  const values = new Int16Array(packed.buffer)
  for (let i = 0; i < count; i++) {
    const j = 12 * i
    for (let k = 0; k < 3; k++) {
      position[3 * i + k] = values[j + k] / 5800
      normal[3 * i + k] = values[j + 3 + k]
      day[3 * i + k] = packed[2 * j + 16 + k]
      bulb[3 * i + k] = packed[2 * j + 19 + k]
    }
    for (let k = 0; k < 2; k++) {
      uv[2 * i + k] = values[j + 6 + k] / 2048
      lux[2 * i + k] = values[j + 8 + k]
    }
  }
  for (const [key, arr] of Object.entries({ position, normal, uv, lux, day, bulb })) {
    mesh.setAttribute(key, new T.BufferAttribute(arr, arr.length / count, !(arr instanceof Float32Array)))
  }
  mesh.setIndex(new T.BufferAttribute(index, 1))
  return mesh
}

export async function loadTextures(files, materials, renderer) {
  const maps = new Set(['light0', 'light1', 'alt0', 'alt1'])
  const raw = new Set(maps)
  for (const mat of materials) {
    for (const key of ['normal', 'arm', 'roughMap']) if (mat[key]) raw.add(mat[key])
  }
  const tex = {}
  tex.white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  tex.white.needsUpdate = true
  await Promise.all(
    Object.entries(files).map(async ([key, bytes]) => {
      const image = new Image()
      const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
      try {
        // WebGL can upload a loaded image directly. Waiting for every decode()
        // promise can stall when the browser defers work on detached images.
        await new Promise((resolve, reject) => {
          image.onload = () => resolve()
          image.onerror = () => reject(new Error('A room texture could not be loaded. Please retry.'))
          image.src = url
        })
      } finally {
        image.onload = image.onerror = null
        URL.revokeObjectURL(url)
      }
      const t = new T.Texture(image)
      if (!raw.has(key)) t.colorSpace = T.SRGBColorSpace
      t.flipY = false
      if (maps.has(key)) {
        t.minFilter = T.LinearFilter
        t.generateMipmaps = false
      } else {
        t.wrapS = t.wrapT = T.RepeatWrapping
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      }
      t.needsUpdate = true
      tex[key] = t
    }),
  )
  return tex
}

export async function loadApartment(renderer, progress) {
  const { config, geometry, textures, wardrobe } = unpack(await readBytes((f) => progress(f * 0.76)))
  progress(0.79)
  const zipped = new Blob([wardrobe]).stream().pipeThrough(new DecompressionStream('gzip'))
  const [geom, tex, light] = await Promise.all([
    decodeGeometry(geometry, config),
    loadTextures(textures, config.materials, renderer),
    new Response(zipped).arrayBuffer(),
  ])
  config.wardrobeLight = new Uint16Array(light)
  progress(0.91)
  return { config, geom, tex }
}
