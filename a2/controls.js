import { catalog, categories, selection, selectDesign, switchDoors, lookHash } from './furniture.js'

const $ = (q) => document.querySelector(q)
const button = (label, action) => {
  const node = document.createElement('button')
  node.textContent = label
  node.onclick = action
  return node
}
function toggle(el, active, label, symbol) {
  el.setAttribute('aria-pressed', String(!!active))
  el.setAttribute('aria-label', label)
  el.title = label
  if (symbol) el.querySelector('use').setAttribute('href', '#' + symbol)
}

export function controls(state, { go, reset, apply, animate, projection }) {
  const rooms = [...document.querySelectorAll('nav button')]
  const doors = [...document.querySelectorAll('[data-door]')]
  const studio = $('#studio')
  const hint = $('#help')
  let category = 'collection'
  let message
  function notice(text) {
    const box = $('#notice')
    box.textContent = text
    box.classList.add('show')
    clearTimeout(message)
    message = setTimeout(() => box.classList.remove('show'), 1700)
  }
  function hideHelp() {
    hint.style.opacity = 0
  }
  function paintChoices() {
    const selected = selection(state, category)
    for (const el of $('#categories').children)
      el.setAttribute('aria-pressed', String(el.dataset.key === category))
    Array.from($('#options').children).forEach((el, i) =>
      el.setAttribute('aria-pressed', String(i === selected)),
    )
  }
  function choose(key, index) {
    const previousFinish = state.finish
    selectDesign(state, key, index)
    if (state.room === 3 && state.finish !== previousFinish && (state.left || state.right)) {
      // Show the selected veneer on the front of the doors.
      state.left = state.right = 0
      paint()
      animate()
    }
    apply()
    paintChoices()
    notice(catalog[key][index + 1] + (key === 'collection' ? ' · All rooms' : ' · ' + catalog[key][0]))
    hideHelp()
  }
  function showGroup(key) {
    category = key
    const buttons = catalog[key].slice(1).map((label, i) => {
      const el = button(label, () => choose(key, i))
      const chip = document.createElement('b')
      const image = './looks/' + key + i + '.webp'
      chip.style.setProperty('--thumb', "url('" + (window.A2looks?.[image] || image) + "')")
      el.prepend(chip)
      el.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#tick"/></svg>')
      return el
    })
    $('#options').replaceChildren(...buttons)
    paintChoices()
  }
  function setPanel(open) {
    studio.hidden = !open
    $('#furnish').setAttribute('aria-expanded', String(open))
    if (!open) return
    hideHelp()
    $('#categories').replaceChildren(
      ...categories[state.room].map((key) => {
        const el = button(catalog[key][0], () => showGroup(key))
        el.dataset.key = key
        return el
      }),
    )
    showGroup('collection')
  }
  function paint() {
    const { dusk, lamps, room } = state
    const drawn = room >= 2 ? state.drapeBed : state.drapeLiving
    rooms.forEach((b, i) => b.setAttribute('aria-pressed', String(room === i)))
    document.body.dataset.view = room
    if ($('h1').textContent !== rooms[room].textContent) $('h1').textContent = rooms[room].textContent
    hint.hidden = room === 3
    $('#wide').hidden = room === 3
    toggle($('#wide'), state.wide, 'Wide angle')
    $('#doors').hidden = room !== 3
    for (const el of doors) {
      const which = el.dataset.door
      const open = which === 'both' ? state.left && state.right : state[which]
      if (which === 'both') {
        el.textContent = open ? 'Close both' : 'Open both'
        el.setAttribute('aria-label', el.textContent + ' closet doors')
      } else toggle(el, open, (open ? 'Close ' : 'Open ') + which + ' closet doors')
    }
    toggle($('#light'), dusk, dusk ? 'Switch to daylight' : 'Switch to dusk', dusk ? 'moon' : 'sun')
    $('#light span').textContent = dusk ? 'Dusk' : 'Day'
    toggle($('#lamps'), lamps, lamps ? 'Turn lights off' : 'Turn lights on', lamps ? 'bulb' : 'unlit')
    const zone = room >= 2 ? 'bedroom' : 'living room'
    toggle(
      $('#curtains'),
      drawn,
      (drawn ? 'Open ' : 'Close ') + zone + ' curtains',
      drawn ? 'drawn' : 'drapes',
    )
  }
  function change(key) {
    hideHelp()
    if (key === 'curtains') key = state.room >= 2 ? 'drapeBed' : 'drapeLiving'
    if (['left', 'right', 'both'].includes(key)) {
      switchDoors(state, key)
    } else {
      state[key] = 1 - state[key]
      if (key === 'lamps') notice(state.lamps ? 'Lights on' : 'Lights off')
      if (key === 'dusk') notice(state.dusk ? 'Dusk' : 'Daylight')
      if (key.startsWith('drape')) notice(state[key] ? 'Curtains closed' : 'Curtains open')
    }
    paint()
    animate()
  }
  function jump(i) {
    go(i)
    hideHelp()
    setPanel(false)
  }
  function handleTap(tag) {
    if (!studio.hidden) return setPanel(false)
    if (catalog[tag]) choose(tag, (state[tag] + 1) % 3)
    else if (tag) change(tag)
  }
  rooms.forEach((b, i) => (b.onclick = () => jump(i)))
  doors.forEach((el) => (el.onclick = () => change(el.dataset.door)))
  $('#wide').onclick = () => {
    hideHelp()
    state.wide = 1 - state.wide
    paint()
    projection()
    notice(state.wide ? 'Wide angle' : 'Standard view')
  }
  $('#light').onclick = () => change('dusk')
  $('#lamps').onclick = () => change('lamps')
  $('#curtains').onclick = () => change('curtains')
  $('#furnish').onclick = () => setPanel(studio.hidden)
  $('#dismiss').onclick = () => {
    setPanel(false)
    $('#furnish').focus()
  }
  $('#reset').onclick = () => {
    setPanel(false)
    reset()
    notice('Original apartment restored')
    $('#furnish').focus()
  }
  $('#copy').onclick = async () => {
    const origin = document.querySelector('link[rel=canonical]').href
    const url = origin + lookHash(state)
    try {
      await navigator.clipboard.writeText(url)
      notice('Link copied with this look')
    } catch {
      window.prompt('Copy your apartment link', url)
    }
  }
  function shortcut(key) {
    if (/^[1-4]$/.test(key)) jump(+key - 1)
    else if (key === 'escape' && !studio.hidden) $('#dismiss').click()
    else if (key === 'f') setPanel(studio.hidden)
    else if (key === 'l') change('lamps')
    else if (key === 'c') change('curtains')
    else if (key === 't') change('dusk')
    else if (key === 'o' && state.room === 3) change('both')
  }
  paint()
  return { paint, change, shortcut, hideHelp, handleTap, setPanel, notice }
}
