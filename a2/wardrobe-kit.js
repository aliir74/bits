// Geometry batching and light baking for the wardrobe interior. Pure math, runs in Node and the browser.
import * as T from './vendor/three.js'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'
const { sin, cos, abs, pow, max, min, PI: pi, sqrt, sign, floor, ceil } = Math
export const tau = 2 * pi
let seed = 9187
export function resetSeed() {
  seed = 9187
}
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
export const jitter = (a) => (rand() * 2 - 1) * a

/** Collects many shapes into one draw. Positions are absolute metres. */
export class Batch {
  constructor() {
    this.pos = []
    this.nor = []
    this.uv = []
    this.tint = []
    this.surf = []
    this.idx = []
    this.bay = []
  }
  add(
    { position, normal, uv, index },
    { color = 0xffffff, rough = 0.6, metal = 0, glow = 0, cloth = 0, scale = 1, bay = 0, turn = false } = {},
  ) {
    const base = this.pos.length / 3,
      c = new T.Color(color),
      du = rand(),
      dv = rand()
    for (let i = 0; i < position.length; i++) {
      this.pos.push(position[i])
      this.nor.push(normal[i])
    }
    for (let i = 0; i < uv.length; i += 2) {
      const a = uv[i] / scale,
        b = uv[i + 1] / scale
      this.uv.push((turn ? b : a) + du, (turn ? -a : b) + dv)
      this.tint.push(c.r, c.g, c.b)
      this.surf.push(rough, metal, glow, cloth)
      this.bay.push(bay)
    }
    for (const i of index) this.idx.push(base + i)
  }
  geometry(bake) {
    const g = new T.BufferGeometry(),
      f = (a, n) => new T.Float32BufferAttribute(a, n)
    g.setAttribute('position', f(this.pos, 3))
    g.setAttribute('normal', f(this.nor, 3))
    g.setAttribute('uv', f(this.uv, 2))
    g.setAttribute(
      'tint',
      new T.BufferAttribute(
        Uint8Array.from(this.tint, (v) => Math.round(255 * sqrt(v))),
        3,
        true,
      ),
    )
    g.setAttribute(
      'surf',
      new T.BufferAttribute(
        Uint8Array.from(this.surf, (v) => Math.round(255 * v)),
        4,
        true,
      ),
    )
    g.setAttribute(
      'bake',
      new T.BufferAttribute(
        bake instanceof Uint16Array
          ? bake
          : Uint16Array.from(bake, (v) => Math.round(65535 * max(0, min(1, v)))),
        4,
        true,
      ),
    )
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    g.computeBoundingBox()
    return g
  }
}
/** Rotate about y at a point, or move, a raw shape. */
export function place(s, x = 0, y = 0, z = 0, yaw = 0) {
  const c = cos(yaw),
    q = sin(yaw)
  for (const [a, m] of [
    [s.position, 1],
    [s.normal, 0],
  ])
    for (let i = 0; i < a.length; i += 3) {
      const X = a[i],
        Z = a[i + 2]
      a[i] = X * c + Z * q + x * m
      a[i + 1] += y * m
      a[i + 2] = Z * c - X * q + z * m
    }
  return s
}
/** Box subdivided so vertex light varies smoothly. skip is a string of omitted faces such as "+x-z". */
export function slab(x0, x1, y0, y1, z0, z1, { cell = 0.05, skip = '' } = {}) {
  const out = { position: [], normal: [], uv: [], index: [] },
    lo = [x0, y0, z0],
    hi = [x1, y1, z1]
  for (let ax = 0; ax < 3; ax++)
    for (const s of [-1, 1]) {
      if (skip.includes((s > 0 ? '+' : '-') + 'xyz'[ax])) continue
      const u = (ax + 1) % 3,
        v = (ax + 2) % 3,
        nu = max(1, ceil((hi[u] - lo[u]) / cell)),
        nv = max(1, ceil((hi[v] - lo[v]) / cell)),
        base = out.position.length / 3
      // Grain follows the height on upright faces and the width on level ones.
      const along = ax === 1 ? 0 : 1,
        across = ax === 0 ? 2 : ax === 1 ? 2 : 0
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const p = [0, 0, 0],
            n = [0, 0, 0]
          p[ax] = s > 0 ? hi[ax] : lo[ax]
          p[u] = lo[u] + ((hi[u] - lo[u]) * i) / nu
          p[v] = lo[v] + ((hi[v] - lo[v]) * j) / nv
          n[ax] = s
          out.position.push(...p)
          out.normal.push(...n)
          out.uv.push(p[across], p[along])
          if (i < nu && j < nv) {
            const a = base + j * (nu + 1) + i,
              b = a + 1,
              c = a + nu + 1,
              d = c + 1
            out.index.push(...(s > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]))
          }
        }
    }
  return out
}
/** Any three geometry, with uvs replaced by metre-scaled planar projection. */
export function raw(g, planar = true) {
  const index = g.index
    ? Array.from(g.index.array)
    : Array.from({ length: g.attributes.position.count }, (_, i) => i)
  const p = Array.from(g.attributes.position.array),
    n = Array.from(g.attributes.normal.array),
    uv = planar ? [] : Array.from(g.attributes.uv.array)
  if (planar)
    for (let i = 0; i < p.length; i += 3) {
      const a = abs(n[i]),
        b = abs(n[i + 1]),
        c = abs(n[i + 2])
      if (b > a && b > c) uv.push(p[i + 2], p[i])
      else if (a > c) uv.push(p[i + 2], p[i + 1])
      else uv.push(p[i], p[i + 1])
    }
  // Rounded boxes arrive unindexed; welding them saves most of their vertices and light samples.
  const seen = new Map(),
    map = [],
    out = { position: [], normal: [], uv: [] }
  for (let i = 0; i < p.length / 3; i++) {
    const v = [
        p[3 * i],
        p[3 * i + 1],
        p[3 * i + 2],
        n[3 * i],
        n[3 * i + 1],
        n[3 * i + 2],
        uv[2 * i],
        uv[2 * i + 1],
      ],
      key = v.map((q) => Math.round(q * 2e4)).join()
    let at = seen.get(key)
    if (at === undefined) {
      seen.set(key, (at = seen.size))
      out.position.push(...v.slice(0, 3))
      out.normal.push(...v.slice(3, 6))
      out.uv.push(...v.slice(6))
    }
    map.push(at)
  }
  return { ...out, index: index.map((i) => map[i]) }
}
export const rounded = (w, h, d, r = 0.006, k = 2) => raw(new RoundedBoxGeometry(w, h, d, k, r))
/** Grid surface. ring=true closes u; normals are averaged over the seam and point outwards. */
export function surface(nu, nv, U, V, fn, { ring = false, flip = false } = {}) {
  const position = [],
    uv = [],
    index = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      position.push(...fn(ring && i === nu ? 0 : i / nu, j / nv))
      uv.push((i / nu) * U, (j / nv) * V)
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i,
          b = a + 1,
          c = a + nu + 1,
          d = c + 1
        index.push(a, b, c, b, d, c)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const normal = Array.from(g.attributes.normal.array)
  if (ring) {
    let vote = 0
    for (let j = 0; j <= nv; j++) {
      const a = 3 * j * (nu + 1),
        b = a + 3 * nu,
        n = [0, 1, 2].map((k) => normal[a + k] + normal[b + k]),
        l = Math.hypot(...n) || 1
      for (let k = 0; k < 3; k++) normal[a + k] = normal[b + k] = n[k] / l
      const m = [0, 0, 0]
      for (let i = 0; i < nu; i++) for (let k = 0; k < 3; k++) m[k] += position[a + 3 * i + k] / nu
      for (let i = 0; i < nu; i++)
        for (let k = 0; k < 3; k++) vote += normal[a + 3 * i + k] * (position[a + 3 * i + k] - m[k])
    }
    flip = vote < 0
  }
  // Collapsed rows have no triangle area, so give them their neighbour's normal.
  for (let i = 0; i < normal.length; i += 3)
    if (Math.hypot(normal[i], normal[i + 1], normal[i + 2]) < 0.5) normal[i + 1] = flip ? -1 : 1
  if (flip) {
    for (let i = 0; i < normal.length; i++) normal[i] = -normal[i]
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
  }
  return { position, normal, uv, index }
}
export function pipe(points, r, n = 7, steps = 0) {
  const c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    g = new T.TubeGeometry(c, steps || points.length * 3, r, n)
  const s = raw(g, false),
    L = c.getLength()
  for (let i = 0; i < s.uv.length; i += 2) [s.uv[i], s.uv[i + 1]] = [s.uv[i + 1] * tau * r, s.uv[i] * L]
  return s
}
export function turned(profile, n = 36) {
  return raw(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      n,
    ),
  )
}
export function drum(r, h, axis = 'y', n = 20) {
  const g = new T.CylinderGeometry(r, r, h, n)
  if (axis === 'x') g.rotateZ(pi / 2)
  if (axis === 'z') g.rotateX(pi / 2)
  return raw(g)
}
export const superellipse = (a, p) => [sign(cos(a)) * pow(abs(cos(a)), p), sign(sin(a)) * pow(abs(sin(a)), p)]

/**
 * Per-vertex light: x strip light, y light arriving through the open front, z openness for bounce, w bay.
 * Blockers are [x0,y0,z0,x1,y1,z1]. A ray that starts inside a blocker ignores it, so cloth never blacks itself out.
 */
export const ledRange = 6
export function bakeLight(batch, bays, front, rays = 24) {
  const { pos, nor, bay } = batch,
    N = pos.length / 3,
    out = new Float32Array(N * 4),
    set = []
  for (let i = 0; i < rays; i++) {
    let v = 0,
      f = 0.5
    for (let k = i; k; k >>= 1, f /= 2) v += f * (k & 1)
    const r = sqrt((i + 0.5) / rays),
      a = tau * v
    set.push([r * cos(a), r * sin(a), sqrt(1 - r * r)])
  }
  const cast = (B, ox, oy, oz, dx, dy, dz, far) => {
    const ix = 1 / (dx || 1e-9),
      iy = 1 / (dy || 1e-9),
      iz = 1 / (dz || 1e-9)
    let best = far
    for (let b = 0; b < B.length; b += 6) {
      let a = (B[b] - ox) * ix,
        c = (B[b + 3] - ox) * ix,
        lo = a < c ? a : c,
        hi = a < c ? c : a
      a = (B[b + 1] - oy) * iy
      c = (B[b + 4] - oy) * iy
      if (a > c) {
        const t = a
        a = c
        c = t
      }
      if (a > lo) lo = a
      if (c < hi) hi = c
      if (hi < lo) continue
      a = (B[b + 2] - oz) * iz
      c = (B[b + 5] - oz) * iz
      if (a > c) {
        const t = a
        a = c
        c = t
      }
      if (a > lo) lo = a
      if (c < hi) hi = c
      if (hi <= lo || hi < 1e-4 || lo < -1e-4 || lo >= best) continue
      best = max(0, lo)
    }
    return best
  }
  for (let i = 0; i < N; i++) {
    const b = bay[i],
      { boxes, strips } = bays[b],
      nx = nor[3 * i],
      ny = nor[3 * i + 1],
      nz = nor[3 * i + 2]
    const ox = pos[3 * i] + nx * 0.0025,
      oy = pos[3 * i + 1] + ny * 0.0025,
      oz = pos[3 * i + 2] + nz * 0.0025
    const s = nz < 0 ? -1 : 1,
      a = -1 / (s + nz),
      c = nx * ny * a,
      t = [1 + s * nx * nx * a, s * c, -s * nx],
      u = [c, s + ny * ny * a, -ny]
    let room = 0,
      open = 0,
      led = 0
    for (const d of set) {
      const dx = t[0] * d[0] + u[0] * d[1] + nx * d[2],
        dy = t[1] * d[0] + u[1] * d[1] + ny * d[2],
        dz = t[2] * d[0] + u[2] * d[1] + nz * d[2]
      const far = dz < -0.02 ? (front - oz) / dz : 0,
        reach = max(1, far),
        hit = cast(boxes, ox, oy, oz, dx, dy, dz, reach)
      open += min(1, hit / 0.3)
      if (far > 0 && hit >= far - 1e-4) room++
    }
    for (const { from, to, face, gain } of strips) {
      const K = 8,
        h = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / K
      for (let k = 0; k < K; k++) {
        const f = (k + 0.5) / K
        let dx = from[0] + (to[0] - from[0]) * f - ox,
          dy = from[1] + (to[1] - from[1]) * f - oy,
          dz = from[2] + (to[2] - from[2]) * f - oz
        const l2 = dx * dx + dy * dy + dz * dz,
          l = sqrt(l2)
        dx /= l
        dy /= l
        dz /= l
        const at = dx * nx + dy * ny + dz * nz,
          out = max(0, -dx * face[0] - dy * face[1] - dz * face[2]) * 0.85 + 0.15
        if (at <= 0 || cast(boxes, ox, oy, oz, dx, dy, dz, l - 0.004) < l - 0.0041) continue
        led += (at * out * gain * h) / (l2 + h * h * 0.3)
      }
    }
    out.set([sqrt(min(1, led / ledRange)), room / rays, open / rays, b], 4 * i)
  }
  return out
}
