import { translate, shareLink, tips, persianCatalog } from './language.js'
import { catalog as englishCatalog, categories, selection, selectDesign, switchDoors, lookHash } from './furniture.js'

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
  let lang = document.documentElement.lang
  let catalog = lang === 'fa' ? persianCatalog : englishCatalog
  const t = (en, fa) => lang === 'fa' ? fa : en
  const touch = matchMedia('(pointer: coarse)')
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
    hint.hidden = true
    $('#guide').setAttribute('aria-expanded', 'false')
  }
  function showHelp() {
    hint.hidden = false
    $('#guide').setAttribute('aria-expanded', 'true')
  }
  function explain() {
    const tip = tips[lang][state.room]
    $('#help strong').textContent = touch.matches ? tip.replace('Click', 'Tap') : tip
    $('#help small').textContent = touch.matches
      ? t('Drag to look around · Use the joystick to walk', 'برای دیدن اطراف صفحه را بکشید و با دایره حرکت کنید.')
      : t('Drag to look around · Walk with WASD or arrow keys', 'برای دیدن اطراف صفحه را بکشید و با کلیدهای جهت‌دار حرکت کنید.')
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
    notice(catalog[key][index + 1] + ' · ' + catalog[key][0])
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
    explain()
    $('#wide').hidden = room === 3
    toggle($('#wide'), state.wide, t('Wide angle', 'دید باز'))
    $('#doors').hidden = room !== 3
    for (const el of doors) {
      const which = el.dataset.door
      const open = which === 'both' ? state.left && state.right : state[which]
      if (which === 'both') {
        el.textContent = open ? t('Close both', 'بستن هر دو') : t('Open both', 'باز کردن هر دو')
        el.setAttribute('aria-label', el.textContent + t(' closet doors', ' درِ کمد'))
      } else toggle(el, open, t((open ? 'Close ' : 'Open ') + which + ' closet doors', (open ? 'بستن' : 'باز کردن') + ' درِ ' + el.textContent + ' کمد'))
    }
    toggle($('#light'), dusk, dusk ? t('Switch to daylight', 'نمایش روز') : t('Switch to dusk', 'نمایش غروب'), dusk ? 'moon' : 'sun')
    $('#light span').textContent = dusk ? t('Dusk', 'غروب') : t('Day', 'روز')
    toggle($('#lamps'), lamps, lamps ? t('Turn lights off', 'خاموش کردن چراغ‌ها') : t('Turn lights on', 'روشن کردن چراغ‌ها'), lamps ? 'bulb' : 'unlit')
    const zone = room >= 2 ? 'bedroom' : 'living room'
    toggle(
      $('#curtains'),
      drawn,
      t((drawn ? 'Open ' : 'Close ') + zone + ' curtains', (drawn ? 'باز کردن' : 'کشیدن') + ' پرده‌های ' + (room >= 2 ? 'اتاق خواب' : 'نشیمن')),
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
      if (key === 'lamps') notice(state.lamps ? t('Lights on', 'چراغ‌ها روشن شدند') : t('Lights off', 'چراغ‌ها خاموش شدند'))
      if (key === 'dusk') notice(state.dusk ? t('Dusk', 'غروب') : t('Daylight', 'روز'))
      if (key.startsWith('drape')) notice(state[key] ? t('Curtains closed', 'پرده‌ها بسته شدند') : t('Curtains open', 'پرده‌ها باز شدند'))
    }
    paint()
    animate()
  }
  function jump(i) {
    go(i)
    showHelp()
    setPanel(false)
  }
  function handleTap(tag) {
    if (!studio.hidden) return setPanel(false)
    if (catalog[tag]) choose(tag, (state[tag] + 1) % 3)
    else if (tag) change(tag)
  }
  $('#guide').onclick = () => {
    setPanel(false)
    if (hint.hidden) showHelp()
    else hideHelp()
  }
  $('#language').onclick = () => {
    lang = t('fa', 'en')
    catalog = translate(lang)
    const url = new URL(location.href)
    url.searchParams.set('lang', lang)
    if (url.protocol !== 'file:') history.replaceState(null, '', url)
    $('#notice').classList.remove('show')
    paint()
    if (studio.hidden) showHelp()
    else {
      const active = category
      setPanel(true)
      showGroup(active)
    }
  }
  rooms.forEach((b, i) => (b.onclick = () => jump(i)))
  doors.forEach((el) => (el.onclick = () => change(el.dataset.door)))
  $('#wide').onclick = () => {
    hideHelp()
    state.wide = 1 - state.wide
    paint()
    projection()
    notice(state.wide ? t('Wide angle', 'دید باز') : t('Standard view', 'دید عادی'))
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
    notice(t('Original apartment restored', 'چیدمان به حالت اولیه برگشت'))
    $('#furnish').focus()
  }
  $('#copy').onclick = async () => {
    const origin = document.querySelector('link[rel=canonical]').href
    const url = shareLink(origin, lang, lookHash(state))
    try {
      await navigator.clipboard.writeText(url)
      notice(t('Link copied with this look', 'پیوند این چیدمان کپی شد'))
    } catch {
      window.prompt(t('Copy your apartment link', 'پیوند خانه را کپی کنید'), url)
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
