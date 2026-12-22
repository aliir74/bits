import { Vector3 } from './vendor/three.js'
import { catalog } from './furniture.js'
import { persianCatalog } from './language.js'

// Coordinates on the actual set, in metres. Alternatives keep a target on
// the visible part of each design when a chair or table changes shape.
export const anchors = [
  ['sofa', [[-4.18, .65, .28], [-4.24, .69, -.49], [-4.12, .62, .94]]],
  ['tables', [[-2.46, .42, .41], [-2.4, .38, -.22], [-2.45, .33, .1]]],
  ['art', [[-4.94, 1.72, .04]]],
  ['stools', [[-1.48, .67, -.81], [-1.47, .68, -1.61]]],
  ['kitchen', [[1.02, 1.76, -1.3], [1.04, 1.86, -.62], [1.06, .58, -1.6]]],
  ['bedding', [[3.54, .68, -.13], [3.95, .72, .32], [3.06, .62, .44]]],
  ['left', [[4.12, 1.4, 2.35]], 'closet2'],
  ['right', [[3.53, 1.4, 2.35]], 'closet1'],
  ['drapeLiving', [[-4.32, 1.65, -2.63], [.05, 1.53, -2.64]]],
  ['drapeBed', [[1.8, 1.56, -2.63], [4.52, 1.56, -2.63]]],
]

export function candidates(scene, camera, width, height) {
  const point = new Vector3()
  return anchors.map(([key, locations, part]) => {
    const mesh = part && scene.children.find(m => m.userData.tag === part)
    const points = []
    for (const position of locations) {
      point.fromArray(position)
      if (mesh) point.applyMatrix4(mesh.matrixWorld)
      point.project(camera)
      const x = (1 + point.x) * width / 2, y = (1 - point.y) * height / 2
      if (point.z > -1 && point.z < 1 && x > 23 && x < width - 23 && y > 23 && y < height - 23)
        points.push({ x, y })
    }
    return { key, points }
  })
}

export function createMarkers(scene, camera, pick, activate) {
  const root = document.querySelector('#markers')
  const buttons = new Map()
  for (const [key] of anchors) {
    const button = document.createElement('button')
    button.dataset.item = key
    button.hidden = true
    button.onclick = () => activate(key)
    root.append(button)
    buttons.set(key, button)
  }
  function label() {
    const fa = document.documentElement.lang === 'fa'
    for (const [key, button] of buttons) {
      const item = (fa ? persianCatalog : catalog)[key]
      const name = item ? (fa ? 'تغییر ' : 'Change ') + item[0]
        : key.startsWith('drape') ? (fa ? 'پرده‌ها' : 'Curtains')
        : key === 'left' ? (fa ? 'درِ چپ کمد' : 'Left closet door')
        : (fa ? 'درِ راست کمد' : 'Right closet door')
      button.setAttribute('aria-label', name)
    }
  }
  label()
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })

  // Use the same ray as a direct tap. A wall, another prop or a gap
  // between two stools must never get an active button.
  // Reproject on each frame. Recheck occlusion after movement and
  // periodically during a walk without raycasting every triangle at 60 Hz.
  let lastCheck = -Infinity
  const visible = new Map()
  return function place(now, moving) {
    const check = !moving || now - lastCheck >= 140
    if (check) lastCheck = now
    const placed = []
    for (const { key, points } of candidates(scene, camera, innerWidth, innerHeight)) {
      const button = buttons.get(key)
      if (check) visible.set(key, points.findIndex(({ x, y }) =>
        !placed.some(p => Math.hypot(p.x - x, p.y - y) < 48) && pick(x, y) === key))
      const target = points[visible.get(key)]
      button.hidden = !target
      if (!target) continue
      placed.push(target)
      button.style.transform = 'translate3d(' + (target.x - 22) + 'px,' + (target.y - 22) + 'px,0)'
    }
  }
}
