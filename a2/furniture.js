// Each furniture choice uses the same number in the collection selector.
export const catalog = {
  collection: ['All rooms', 'Linen', 'Grove', 'Sienna'],
  sofa: ['Sofa', 'Classic', 'Crescent', 'Channel'],
  tables: ['Tables', 'Drum', 'Oval', 'Tiered'],
  art: ['Art', 'Ridge', 'Horizon', 'Sun'],
  stools: ['Stools', 'Round', 'Bentwood', 'Pedestal'],
  kitchen: ['Cabinets', 'Oak', 'Sage', 'Walnut'],
  bedding: ['Bedding', 'Ivory', 'Juniper', 'Clay'],
  finish: ['Closet', 'Oak', 'Ebony', 'Walnut'],
}
export const categories = [
  ['collection', 'sofa', 'tables', 'art'],
  ['collection', 'stools', 'kitchen'],
  ['collection', 'bedding'],
  ['collection', 'finish'],
]
const choices = Object.keys(catalog).slice(1)
const toggles = ['wide', 'dusk', 'lamps', 'drapeLiving', 'drapeBed', 'left', 'right']
export const defaults = Object.freeze({
  room: 0,
  wide: 0,
  dusk: 0,
  lamps: 1,
  drapeLiving: 0,
  drapeBed: 0,
  left: 0,
  right: 0,
  sofa: 0,
  tables: 0,
  art: 0,
  stools: 0,
  kitchen: 0,
  bedding: 0,
  finish: 0,
})

export function readLook(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const state = { ...defaults }
  for (const key of Object.keys(state)) {
    const value = params.get(key)
    const max = key === 'room' ? 3 : toggles.includes(key) ? 1 : 2
    if (value && /^[0-3]$/.test(value) && +value <= max) state[key] = +value
  }
  return state
}

export function lookHash(state) {
  const params = new URLSearchParams()
  for (const key of Object.keys(defaults)) {
    if (state[key] !== defaults[key]) params.set(key, state[key])
  }
  const query = params.toString()
  return query ? '#' + query : ''
}

export function selection(state, key) {
  if (key !== 'collection') return state[key]
  return choices.every((k) => state[k] === state.sofa) ? state.sofa : -1
}

export function selectDesign(state, key, index) {
  if (!Number.isInteger(index) || index < 0 || index > 2) return
  if (key === 'collection') choices.forEach((k) => (state[k] = index))
  else if (choices.includes(key)) state[key] = index
}

export function switchDoors(state, side) {
  if (side === 'both') state.right = state.left = +(state.left === 0 || state.right === 0)
  else if (side === 'left' || side === 'right') state[side] = 1 - state[side]
}

export function furniture(scene, config, tex) {
  // Group bounds refer to the one shared geometry buffer. Each draw has its
  // own uniforms so changing the oak here leaves the other rooms alone.
  const ranges = new Map(config.meta.map((g) => [g.index, g]))
  const pieces = []
  for (const mesh of scene.children) {
    if (!mesh.geometry?.attributes.lux) continue
    const group = ranges.get(mesh.geometry.drawRange.start)
    const u = mesh.material.uniforms
    const mat = config.materials[group.mat]
    if (group.alternate) {
      u.light0 = { value: tex.alt0 }
      u.light1 = { value: tex.alt1 }
    }
    mesh.userData.emits = Boolean(mat.glow)
    pieces.push({ mesh, u, mat, tag: group.tag })
  }
  return (state) => {
    for (const { mesh, u, mat, tag } of pieces) {
      const swap = /^(tables|sofa|stools|rug)([0-2])$/.exec(tag)
      if (swap) {
        const key = swap[1] === 'rug' ? 'tables' : swap[1]
        mesh.visible = +swap[2] === state[key]
      }
      // Textures remain in their original colour space. The tints below
      // are in sRGB, converted to linear by Three before the shader runs.
      let color = mat.color
      if (tag === 'print' && mat.map === 'art') {
        u.albedoMap.value = [tex.art, tex.art2, tex.bedArt][state.art]
      }
      if (tag === 'reading') color = [0xffffff, 0xc6cdc2, 0xffcfab][state.sofa]
      if (tag === 'bedPanel') color = [mat.color, 0x7e8879, 0x95523a][state.bedding]
      if (tag === 'bedLinen' && mat.cloth && !mat.fit) {
        if (mat.color === 0x77735c) color = [mat.color, 0x566058, 0x94482a][state.bedding]
        else if (mat.color === 0xe3ded3) color = [mat.color, 0x94a393, 0xe1c2a5][state.bedding]
        else color = [mat.color, 0xe4e2d8, 0xf5e3d5][state.bedding]
      }
      if (tag === 'bedThrow') color = [mat.color, 0x394c45, 0x984e33][state.bedding]
      if (tag === 'kitchen') {
        if (mat.map === 'oak_veneer_01' && mat.color === 0xcab6a4) {
          color = [mat.color, 0x8e9983, 0x916047][state.kitchen]
        } else if (mat.color === 0x636459) {
          color = [mat.color, 0x364c43, 0x4a342b][state.kitchen]
        } else if (mat.map === 'quartz') {
          u.albedoMap.value = state.kitchen === 2 ? tex.marble : tex.quartz
        }
      }
      if (/^closet[0-3]$/.test(tag) && mat.map === 'oak_veneer_01') {
        color = [mat.color, 0x575551, 0x885940][state.finish]
      }
      u.base.value.setHex(color)
      if (tag.startsWith('closet')) mesh.userData.finishColor = u.base.value.clone()
    }
  }
}
