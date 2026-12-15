// All arithmetic stays in integers. A pair [n, d] always means n/d, even
// when the page displays the whole part separately.
export const islands = [
  { id: "cabin", name: "کلبهٔ برفی", topic: "ساده کردن کسرها", op: "reduce" },
  { id: "mill", name: "آسیاب بادی", topic: "تبدیل کسر و عدد مخلوط", op: "convert" },
  { id: "beacon", name: "فانوس دریایی", topic: "تفریق کسرها", op: "−" },
  { id: "train", name: "قطار کوهستان", topic: "ضرب کسرها", op: "×" },
  { id: "balloon", name: "بالن رنگی", topic: "تقسیم کسرها", op: "÷" },
  { id: "fort", name: "قلعهٔ یخی", topic: "جمع کسرها و عددهای مخلوط", op: "+" },
  { id: "boat", name: "کشتی بادبانی", topic: "تفریق عددهای مخلوط", op: "−", mixed: true },
  { id: "stars", name: "رصدخونه", topic: "ضرب عددهای مخلوط", op: "×", mixed: true },
  { id: "wheel", name: "چرخ‌وفلک", topic: "تقسیم عددهای مخلوط", op: "÷", mixed: true },
  {
    id: "snow",
    name: "آدم‌برفی غول‌پیکر",
    topic: "مساحت با عددهای مخلوط",
    op: "area",
    mixed: true,
  },
];
export const steps = 6;
export const digits = (n) => String(n).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function reduce([n, d]) {
  const f = gcd(n, d);
  return [n / f, d / f];
}
function calculate(op, [n, d], [m, e]) {
  switch (op) {
    case "+":
      return [n * e + m * d, d * e];
    case "−":
      return [n * e - m * d, d * e];
    case "×":
    case "area":
      return [n * m, d * e];
    case "÷":
      return [n * e, d * m];
    default:
      return [n, d];
  }
}

// The first trip is curated. Each row goes from an introductory example
// to different denominators, cancellation, regrouping or larger numbers.
const course = {
  cabin: [
    [6, 8],
    [15, 25],
    [18, 42],
    [42, 48],
    [32, 12],
    [105, 45],
  ],
  mill: [
    [7, 3],
    [11, 4],
    [19, 5],
    [23, 6],
    [41, 8],
    [53, 9],
  ],
  beacon: [
    [5, 8, 1, 8],
    [3, 4, 1, 2],
    [5, 6, 1, 4],
    [7, 8, 1, 3],
    [11, 12, 2, 5],
    [8, 9, 5, 12],
  ],
  train: [
    [1, 2, 2, 3],
    [3, 5, 2, 3],
    [3, 4, 2, 5],
    [5, 6, 9, 10],
    [7, 9, 3, 8],
    [8, 15, 5, 12],
  ],
  balloon: [
    [1, 2, 1, 4],
    [2, 3, 1, 2],
    [3, 5, 2, 3],
    [7, 8, 3, 4],
    [5, 9, 10, 11],
    [9, 14, 6, 7],
  ],
  fort: [
    [1, 5, 2, 5],
    [3, 4, 2, 3],
    [3, 2, 4, 3],
    [9, 4, 11, 6],
    [13, 5, 19, 8],
    [29, 6, 31, 9],
  ],
  boat: [
    [7, 2, 3, 2],
    [15, 4, 3, 2],
    [10, 3, 7, 4],
    [21, 5, 8, 3],
    [31, 6, 19, 8],
    [43, 7, 29, 9],
  ],
  stars: [
    [3, 2, 3, 2],
    [7, 3, 3, 2],
    [9, 4, 5, 3],
    [11, 5, 15, 8],
    [17, 6, 13, 5],
    [23, 8, 25, 9],
  ],
  wheel: [
    [9, 2, 3, 2],
    [7, 3, 5, 3],
    [7, 4, 5, 2],
    [17, 6, 7, 4],
    [23, 5, 11, 3],
    [31, 8, 22, 9],
  ],
  snow: [
    [5, 2, 3, 2],
    [8, 3, 3, 2],
    [13, 4, 5, 3],
    [18, 5, 7, 3],
    [19, 6, 11, 4],
    [25, 6, 17, 5],
  ],
};

// Shared links contain only an island, a mode and a seed. A fixed generator
// makes a friend's problems and choice order identical on any browser.
function random(seed) {
  let x = seed >>> 0;
  return (limit) => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return Math.floor((x / 2 ** 32) * limit);
  };
}
function remix(island, i, roll) {
  const mixed = island.mixed || (island.op === "+" && i > 1);
  const denominator = () => 2 + roll(3 + i);
  function part(d, whole) {
    const numerators = [];
    for (let n = 1; n < d; n++) if (gcd(n, d) === 1) numerators.push(n);
    return numerators[roll(numerators.length)] + d * whole;
  }
  const d = denominator();
  if (island.op === "reduce") {
    const factor = 2 + roll(3 + 2 * i);
    return [part(d, i < 4 ? 0 : 1 + roll(3)) * factor, d * factor];
  }
  if (island.op === "convert") return [part(d, 1 + roll(2 + i)), d];
  const e = denominator();
  const n = part(d, mixed ? 1 + roll(3) : 0);
  const m = part(e, mixed ? 1 + roll(3) : 0);
  if (island.op === "−" || island.op === "area") {
    if (n * e === m * d) return null;
    if (n * e < m * d) return [m, e, n, d];
  }
  return [n, d, m, e];
}

function options({ a: [n, d], b: [m, e], op, answer }, roll) {
  const [x, y] = answer;
  const choices = [answer];
  function add(n, d) {
    if (choices.length >= 4 || n <= 0 || d <= 0) return;
    const value = reduce([n, d]);
    if (op === "convert" && (value[0] <= value[1] || value[1] === 1)) return;
    if (op === "reduce" && (value[1] === 1 || n > d !== x > y)) return;
    if (!choices.some(([a, b]) => a * d === n * b)) choices.push(value);
  }
  if (op === "−" || op === "+") add(op === "−" ? n - m : n + m, op === "−" ? d - e : d + e);
  if (op === "area") add(2 * (n * e + m * d), d * e);
  if (op === "×" || op === "÷") add(...calculate(op === "×" ? "÷" : "×", [n, d], [m, e]));
  add(x + (roll(2) ? 1 : -1), y);
  add(x, y + 1);
  add(x - 1, y);
  add(x + 1, y);
  add(x + y, y);
  // Also handles tiny fractions and whole answers without making duplicates.
  for (let i = 2; choices.length < 4; i++) {
    if (op === "reduce" && x < y) add(1, i);
    else add(x + i * y, y);
  }
  for (let i = 3; i > 0; i--) {
    const j = roll(i + 1);
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}

export function questions(island, seed = 0) {
  const roll = random(seed ^ ((islands.indexOf(island) + 1) * 0x9e3779b9));
  const used = new Set();
  return course[island.id].map((row, i) => {
    let values = row;
    if (seed) {
      for (let tries = 0; tries < 100; tries++) {
        const candidate = remix(island, i, roll);
        if (candidate && !used.has(candidate.join())) {
          values = candidate;
          break;
        }
      }
    }
    used.add(values.join());
    const [n, d, m = 0, e = 1] = values;
    const { op } = island;
    const a = [n, d],
      b = [m, e];
    const answer = reduce(calculate(op, a, b));
    const toFraction = op === "convert" && i % 2 === 0;
    const mixed = op === "convert" ? toFraction : n > d;
    const question = { op, a, b, answer, mixed, toFraction };
    question.choices = options(question, roll);
    return question;
  });
}

function readDigits(value) {
  const latin = value.replace(/[۰-۹٠-٩]/g, (s) => s.charCodeAt(0) & 15);
  return /^\d{1,4}$/.test(latin) ? Number(latin) : NaN;
}

// Return a useful explanation for an equivalent answer in the wrong form.
// All other operations accept any equivalent fraction, mixed or whole.
export function checkFields(q, whole, top, bottom) {
  whole = whole.trim();
  top = top.trim();
  bottom = bottom.trim();
  const w = whole ? readDigits(whole) : 0;
  const n = top ? readDigits(top) : 0;
  const d = bottom ? readDigits(bottom) : 1;
  if (![w, n, d].every(Number.isInteger)) return "فقط رقم بنویس.";
  if (!d) return "مخرج نمی‌تونه صفر باشه.";
  if ((!whole && !top) || (!top && bottom) || (top && !bottom))
    return "عدد صحیح یا هر دو قسمت کسر رو بنویس.";
  const [x, y] = q.answer;
  if ((w * d + n) * y !== x * d) return "wrong";
  if (q.toFraction && w) return "مقدارش درسته! حالا همه‌ش رو توی یه کسر بنویس.";
  if ((q.op === "convert" || q.op === "reduce") && !q.toFraction && n >= d)
    return "مقدارش درسته! قسمت صحیح رو از کسر جدا کن.";
  if (q.op === "reduce" && gcd(n, d) !== 1)
    return "مقدارش درسته! صورت و مخرج هنوز ساده‌تر می‌شن.";
  return "correct";
}
