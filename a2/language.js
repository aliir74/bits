import { catalog } from './furniture.js'

export const persianCatalog = {
  collection: ['همهٔ اتاق‌ها', 'کتان', 'بیشه', 'سفالی'],
  sofa: ['مبل', 'کلاسیک', 'هلالی', 'شیاردار'],
  tables: ['میز', 'استوانه‌ای', 'بیضی', 'طبقاتی'],
  art: ['تابلو', 'کوهستان', 'افق', 'خورشید'],
  stools: ['صندلی', 'گرد', 'چوب خمیده', 'تک‌پایه'],
  kitchen: ['کابینت', 'بلوطی', 'سبز مریم‌گلی', 'گردویی'],
  bedding: ['روتختی', 'عاجی', 'سبز تیره', 'آجری'],
  finish: ['کمد', 'بلوطی', 'آبنوسی', 'گردویی'],
}

export function languageFor(search, browser) {
  const value = new URLSearchParams(search).get('lang')
  return ['en', 'fa'].includes(value) ? value : /^fa(-|$)/i.test(browser) ? 'fa' : 'en'
}

export function shareLink(origin, lang, hash) {
  const url = new URL(origin)
  url.searchParams.set('lang', lang)
  url.hash = hash
  return url.href
}

export const rooms = {
  en: ['Living room', 'Kitchen', 'Bedroom', 'Closet'],
  fa: ['نشیمن', 'آشپزخانه', 'اتاق خواب', 'کمد'],
}

export const tips = {
  en: ['Click the sofa, tables or artwork to change them.',
    'Click the stools or cabinet doors to change them.',
    'Click the bed to change the bedding.',
    'Click a closet door to open or close it.'],
  fa: ['برای تغییر مبل، میز یا تابلو، روی آن بزنید.',
    'برای تغییر صندلی یا درِ کابینت، روی آن بزنید.',
    'برای تغییر روتختی، روی تخت بزنید.',
    'برای باز و بسته کردن درِ کمد، روی آن بزنید.'],
}

export function translate(lang) {
  const fa = lang === 'fa'
  const pick = (en, persian) => fa ? persian : en
  document.documentElement.lang = lang
  document.documentElement.dir = fa ? 'rtl' : 'ltr'
  document.title = pick('A2 · The Courtyard', 'واحد A2 · حیاط')
  const el = selector => document.querySelector(selector)
  if (el('#loading')) {
    el('#loadText').textContent = pick('Opening the apartment', 'در حال آماده‌سازی واحد')
    el('#retry').textContent = pick('Try again', 'تلاش دوباره')
  }
  for (const mark of document.querySelectorAll('.mark'))
    mark.innerHTML = pick('A2 &nbsp; / &nbsp; THE COURTYARD', 'واحد <bdi dir="ltr">A2</bdi> &nbsp; / &nbsp; حیاط')
  for (const [selector, en, persian] of [
    ['#lamps span', 'Lights', 'چراغ‌ها'], ['#curtains span', 'Curtains', 'پرده‌ها'],
    ['#wide span', 'Wide', 'دید باز'], ['#studio h2', 'Furnish', 'چیدمان'],
    ['#furnish span', 'Furnish', 'چیدمان'], ['#copy span', 'Copy look', 'کپی پیوند'],
    ['#reset span', 'Reset all', 'حالت اولیه'], ['[data-door="left"]', 'Left', 'چپ'],
    ['[data-door="right"]', 'Right', 'راست'], ['#language', 'فارسی', 'English'],
    ['#guide', '?', '؟'],
  ]) el(selector).textContent = pick(en, persian)
  el('#language').lang = fa ? 'en' : 'fa'
  for (const [selector, en, persian] of [
    ['#viewer', 'Interactive apartment', 'بازدید تعاملی از واحد'],
    ['#view', 'Drag to look around. Use WASD, arrow keys or the joystick to walk.', 'برای دیدن اطراف صفحه را بکشید. برای حرکت از کلیدهای جهت‌دار یا دستهٔ مجازی استفاده کنید.'],
    ['.tools', 'Room controls', 'تنظیمات اتاق'], ['#pad', 'Drag to walk', 'برای حرکت بکشید'],
    ['#doors', 'Closet doors', 'درهای کمد'], ['nav', 'Views', 'بخش‌های خانه'],
    ['#studio', 'Furnish the apartment', 'چیدمان خانه'], ['#dismiss', 'Close furnishing panel', 'بستن چیدمان'],
    ['#categories', 'What to change', 'انتخاب وسیله'], ['#options', 'Choose a design', 'انتخاب طرح'],
    ['#guide', 'How to explore', 'راهنمای بازدید'],
  ]) el(selector).setAttribute('aria-label', pick(en, persian))
  el('#guide').title = el('#guide').getAttribute('aria-label')
  document.querySelectorAll('nav button').forEach((node, i) => node.textContent = rooms[lang][i])
  return fa ? persianCatalog : catalog
}
