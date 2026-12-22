import { doorFootprints } from './wardrobe.js'

// Three.js uses a vertical FOV. Target 110° on the longer axis, with
// extra coverage when the default lens is already wide on panoramic displays.
export function wideFov(aspect, normal) {
  const target = (360 / Math.PI) * Math.atan(Math.tan(55 * Math.PI / 180) / Math.max(1, aspect))
  return Math.max(normal + 8, target)
}

export const views = [
  [-0.245, 2.539, 0.845, 0.97],
  [-2.73, 1.82, -0.87, -0.82],
  [1.926, 2.45, -0.642, -0.638],
  [3.813, 0.835, Math.PI, Math.PI],
]

export function roomAt(x, z, current) {
  if (x > 1.49) return current === 3 && x > 2.45 && z > 0.64 ? 3 : 2
  if ((x > -0.34 && z < 1.15) || (x > -1.72 && z < 0.25)) return 1
  if (current >= 2 || x < -2.94 || z > 2.23 || (x < -1.84 && z < 1.22)) return 0
  return current
}

function nearDoor(x, z, points) {
  const [a, b, , d] = points
  const toward = (end) => {
    const u = end[0] - a[0],
      v = end[1] - a[1]
    const length = Math.hypot(u, v)
    const proj = ((x - a[0]) * u + (z - a[1]) * v) / length
    return Math.max(0, -proj, proj - length)
  }
  return Math.hypot(toward(b), toward(d)) < 0.158
}

export function makeCollision(blocks) {
  let panels = []
  // Looking toward +Z, the high-X bay appears on the visitor's left.
  function doors(left, right) {
    panels = doorFootprints(right, left).flatMap((p) => [p.door, p.handle])
  }
  function free(x, z, state) {
    if (Math.abs(x) >= 4.795 || z >= 2.69 || z <= -2.525) return false
    if (z < -2.37 && (x < 0.34 || x > 1.55)) return false
    if (x > 2.39 && z > 1.55 && panels.some((p) => nearDoor(x, z, p))) return false
    for (let i = 0; i < blocks.length; i++) {
      if (state.tables && (i === 7 || i === 8)) continue
      const [cx, cz, w, d, r] = blocks[i]
      const X = Math.abs(x - cx) - w / 2 + r
      const Z = Math.abs(z - cz) - d / 2 + r
      if (Math.hypot(Math.max(0, X), Math.max(0, Z)) < r + 0.162) return false
    }
    if (state.tables) {
      const X = x + 2.409,
        Z = z - 0.035
      const u = X * 0.9962 + Z * 0.0869,
        v = Z * 0.9962 - X * 0.0869
      if (state.tables === 1) return (u / 0.652) ** 2 + (v / 1.102) ** 2 >= 1
      if (Math.abs(u) < 0.633 && Math.abs(v + 0.03) < 0.94) return false
    }
    return true
  }
  function nearest(x, z, state) {
    for (let r = 0; r < 1.25; r += 0.04)
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16
        const p = x + Math.cos(a) * r,
          q = z + Math.sin(a) * r
        if (free(p, q, state)) return [p, q]
      }
    return views[state.room].slice(0, 2)
  }
  return { free, doors, nearest }
}
