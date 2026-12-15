import { digits, gcd } from "./math.js";

export function el(tag, cls, text) {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (text !== undefined) item.textContent = text;
  return item;
}

// Keep Arabic-script prose RTL and isolate each numerical expression LTR.
// The fraction bar is real layout, never a slash subject to bidi reordering.
export function number([n, d], mixed = true) {
  const node = el("bdi", "num");
  node.dir = "ltr";
  const w = mixed ? Math.floor(n / d) : 0;
  if (w) node.append(digits(w));
  const r = n - w * d;
  if (r || !w) {
    const frac = el("span", "frac");
    frac.append(el("span", "", digits(r)), el("span", "", digits(d)));
    node.append(frac);
  }
  const label = [w ? digits(w) : "", r ? digits(r) + " روی " + digits(d) : ""]
    .filter(Boolean)
    .join(" و ");
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", label);
  return node;
}
function equation(...tokens) {
  const line = el("div", "equation");
  line.dir = "ltr";
  for (const token of tokens)
    line.append(
      Array.isArray(token)
        ? number(token, false)
        : token instanceof Node
          ? token
          : el("span", token === "؟" ? "unknown" : "", digits(token)),
    );
  return line;
}

export function problem(q) {
  const { a, b, op, mixed, toFraction } = q;
  const aLabel = number(a, mixed);
  if (op === "area") {
    const [n, d] = a,
      [m, e] = b;
    const area = el("div", "area");
    const grid = el("div", "plot");
    grid.style.aspectRatio = n * e + "/" + d * m;
    grid.style.setProperty("--ratio", (n * e) / (d * m));
    grid.style.backgroundSize = [
      (100 * d) / n + "% 100%",
      "100% " + (100 * e) / m + "%",
      100 / n + "% 100%",
      "100% " + 100 / m + "%",
    ].join();
    area.append(aLabel, number(b), grid);
    return ["مساحت این مستطیل چند واحد مربعه؟", area];
  }
  if (op === "reduce") return ["ساده‌ترین شکلش کدومه؟", equation(aLabel, "=", "؟")];
  if (op === "convert")
    return [
      toFraction ? "این عدد مخلوط چه کسری می‌شه؟" : "این کسر چه عدد مخلوطی می‌شه؟",
      equation(aLabel, "=", "؟"),
    ];
  return ["جواب این عبارت چنده؟", equation(aLabel, op, number(b, mixed), "=", "؟")];
}

// Separate bars represent whole units. The subdividing lines make it
// possible to count the pieces before looking at the symbolic solution.
function strips([n, d], color, divisions = d) {
  const row = el("div", "strips");
  row.dir = "ltr";
  // Wrap whole units before the dividing lines obscure the shaded parts.
  // Keep the simplified diagram at the same scale as the original.
  row.style.setProperty("--unit-width", 4 + 3 * divisions + "px");
  row.setAttribute("role", "img");
  row.setAttribute("aria-label", digits(n) + " تکهٔ رنگی، هر واحد " + digits(d) + " تکه");
  for (let offset = 0; offset < n; offset += d) {
    const unit = el("span");
    unit.style.setProperty("--fill", 100 * Math.min(1, (n - offset) / d) + "%");
    unit.style.setProperty("--step", 100 / d + "%");
    unit.style.setProperty("--color", color);
    row.append(unit);
  }
  return row;
}

// Start with a strategy, then (on request) show the actual intermediate
// quantities for this problem. Do not reveal the answer in the first hint.
export function explain(q, full) {
  const { a, b, answer, op, toFraction, mixed } = q;
  const [n, d] = a,
    [m, e] = b;
  const steps = [];
  const say = (text) => steps.push(el("p", "", text));
  const show = (...tokens) => steps.push(equation(...tokens));
  function pieces([p, k]) {
    const w = Math.floor(p / k),
      r = p % k;
    show(w, "×", k, "+", r, "=", p);
    show(number([p, k]), "=", [p, k]);
  }
  if (op === "reduce") {
    const r = n % d,
      f = gcd(r, d);
    steps.push(strips(a, "#47ceb0"));
    say(
      "یه عدد بزرگ‌تر از ۱ پیدا کن که هم " +
        digits(r) +
        " و هم " +
        digits(d) +
        " بهش بخش‌پذیر باشن. صورت و مخرج رو به همون عدد تقسیم کن.",
    );
    if (mixed) say("قسمت صحیح رو همون‌طور نگه دار.");
    if (full) {
      show(r, "÷", f, "=", r / f);
      show(d, "÷", f, "=", d / f);
      show(number(a), "=", number(answer));
      steps.push(strips(answer, "#47ceb0", d));
    }
  } else if (op === "convert") {
    steps.push(strips(a, "#63bbf1"));
    if (toFraction) {
      say("قسمت صحیح رو در مخرج ضرب کن. صورت رو به حاصلش اضافه کن و مخرج رو تغییر نده.");
      if (full) pieces(a);
    } else {
      say(
        "صورت رو به مخرج تقسیم کن. خارج‌قسمت می‌شه قسمت صحیح و باقی‌مونده می‌شه صورت کسر. مخرج همون قبلیه.",
      );
      if (full) {
        show(n, "=", Math.floor(n / d), "×", d, "+", n % d);
        show(a, "=", number(answer));
      }
    }
  } else {
    if (op === "area")
      say("برای پیدا کردن مساحت، طول رو در عرض ضرب کن. خط‌های پررنگ مرز هر واحد رو نشون می‌دن.");
    if (mixed) {
      say(
        "اول عددهای مخلوط رو به کسر تبدیل کن. قسمت صحیح رو در مخرج ضرب کن و صورت رو باهاش جمع کن.",
      );
      if (full) {
        pieces(a);
        pieces(b);
      }
    }
    let raw;
    if (op === "−" || op === "+") {
      const k = (d * e) / gcd(d, e);
      const l = n * (k / d),
        r = m * (k / e);
      say(
        (d === e ? "مخرج‌ها یکی‌ان." : "هر دو کسر رو با مخرج " + digits(k) + " بنویس.") +
          (op === "−" ? " صورت دوم رو از صورت اول کم کن." : " صورت‌ها رو با هم جمع کن.") +
          " مخرج ثابت می‌مونه.",
      );
      raw = [op === "−" ? l - r : l + r, k];
      if (!mixed && k <= 36) {
        steps.push(strips([l, k], "#63bbf1"), strips([r, k], "#ffbf51"));
      }
      if (full) {
        if (d !== k) show(a, "=", [l, k]);
        if (e !== k) show(b, "=", [r, k]);
        show([l, k], op, [r, k], "=", raw);
      }
    } else {
      const divide = op === "÷";
      if (divide) say("کسر اول رو دست نزن. کسر دوم رو وارونه کن و به جای تقسیم، ضرب کن.");
      say("صورت‌ها رو در هم و مخرج‌ها رو هم در هم ضرب کن. اگه می‌تونی، قبل از ضرب ساده کن.");
      const other = divide ? [e, m] : b;
      raw = [n * other[0], d * other[1]];
      if (full) {
        if (divide) show(a, "÷", b, "=", a, "×", other);
        show(a, "×", other, "=", raw);
      }
    }
    if (full && (raw[1] !== answer[1] || raw[0] >= raw[1])) {
      if (raw[1] !== answer[1])
        say("صورت و مخرج رو به " + digits(raw[1] / answer[1]) + " تقسیم کن.");
      if (raw[0] >= raw[1] && answer[1] > 1) say("حالا قسمت صحیح رو جدا کن.");
      show(raw, "=", number(answer));
    }
  }
  return steps;
}
