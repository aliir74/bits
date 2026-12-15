import { islands, questions, digits, steps, checkFields } from "./math.js";
import { number, problem, explain, el } from "./lesson.js";
import { paints } from "./models.js";
import { createScene, drawSky } from "./scene.js";
import { icon } from "./icons.js";

const $ = (id) => document.getElementById(id);
const storageKey = "fractions.islands.v1";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const url = new URL(location.href);
const params = url.searchParams;
const shared = islands.find((item) => item.id === params.get("island"));
const sharedSeed = Number(params.get("seed"));
const clampSeed = (n) => (Number.isInteger(n) && n >= 0 && n <= 0xffffffff ? n : 0);
const clampStep = (n) => (Number.isInteger(n) && n >= 0 && n <= steps ? n : 0);
let saved,
  storageNotice = false;
try {
  saved = JSON.parse(localStorage.getItem(storageKey));
} catch {}
let sound = saved?.sound !== false;
let typed = shared ? params.get("mode") === "write" : saved?.typed === true;
let current = shared ?? islands.find((item) => item.id === saved?.current) ?? islands[0];
const progress = Object.fromEntries(
  islands.map(({ id }, i) => {
    const old = saved?.progress?.[id];
    const count = clampStep(old?.count);
    return [
      id,
      {
        seed: clampSeed(old?.seed),
        count,
        best: Math.max(count, clampStep(old?.best)),
        score: Math.min(count, clampStep(old?.score)),
        missed: old?.missed === true,
        paint: paints.includes(old?.paint)
          ? old.paint
          : paints[[0, 3, 0, 1, 4, 2, 0, 1, 4, 0][i]],
      },
    ];
  }),
);
const run = () => progress[current.id];
// Landing on a shared link must not replace the player's own unfinished round.
let invitation =
  shared &&
  params.has("seed") &&
  (run().count === steps || run().seed !== clampSeed(sharedSeed) || !run().count)
    ? clampSeed(sharedSeed)
    : null;
let round, q, solved, screen, noticeTimer, audio, scene;
function save() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ current: current.id, typed, sound, progress }),
    );
  } catch {
    if (!storageNotice) toast("می‌تونی بازی کنی، ولی پیشرفتت توی این مرورگر ذخیره نمی‌شه.");
    storageNotice = true;
  }
}
function toast(text) {
  $("notice").textContent = text;
  $("notice").hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").hidden = true), 3300);
}
function music(notes) {
  if (!sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    notes.forEach((frequency, i) => {
      const now = audio.currentTime + 0.103 * i;
      const osc = audio.createOscillator(),
        gain = audio.createGain();
      osc.frequency.value = frequency;
      osc.type = "triangle";
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.41);
      osc.connect(gain).connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.42);
    });
  } catch {
    /* Sound is optional on browsers without audio output. */
  }
}
function snow() {
  const area = $("snow");
  for (let i = 0; i < 72; i++) {
    const flake = el("i");
    flake.style.cssText =
      "left:" +
      Math.random() * 100 +
      "%;width:" +
      ((i % 4) + 2) +
      "px;aspect-ratio:1;opacity:" +
      (0.23 + Math.random() * 0.6) +
      ";animation-duration:" +
      (8 + Math.random() * 15) +
      "s;animation-delay:-" +
      Math.random() * 25 +
      "s";
    area.append(flake);
  }
}
function burst() {
  if (reduceMotion.matches) return;
  const shower = el("div");
  shower.id = "confetti";
  shower.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 65; i++) {
    const piece = el("i");
    piece.style.cssText =
      "width:9px;height:12px;left:" +
      Math.random() * 99 +
      "%;background:" +
      ["#fff8dc", "#ffcc31", "#ff6548", "#6cf3d9"][i % 4] +
      ";animation-duration:" +
      (1.4 + Math.random() * 1.1) +
      "s;animation-iteration-count:1;animation-delay:" +
      Math.random() * 0.4 +
      "s";
    shower.append(piece);
  }
  document.body.append(shower);
  setTimeout(() => shower.remove(), 3000);
}
function choose(label, cls, action) {
  const btn = el("button", cls, label);
  btn.type = "button";
  btn.onclick = action;
  return btn;
}
function dialog(title, ...nodes) {
  $("title").textContent = title;
  $("content").replaceChildren(...nodes);
  $("menu").showModal();
  $("menu").scrollTop = 0;
}
function showSound() {
  $("sound").replaceChildren(icon(sound ? "sound" : "mute"));
  $("sound").setAttribute("aria-pressed", sound);
  $("sound").title = sound ? "قطع صدا" : "پخش صدا";
}
function total() {
  const count = Object.values(progress).reduce((sum, entry) => sum + entry.best, 0);
  $("total").replaceChildren(
    icon("star"),
    digits(count) + " از " + digits(steps * islands.length),
  );
  $("total").setAttribute(
    "aria-label",
    digits(count) + " ستاره از " + digits(steps * islands.length),
  );
}
function showScreen(name) {
  screen = name;
  $("game").dataset.screen = name;
  $("play").hidden = name !== "play";
  $("lobby").hidden = name !== "home";
  $("reward").hidden = name !== "reward";
  $("logo").hidden = name === "play";
  $("back").hidden = name === "home";
  $("arrival").hidden = true;
  total();
  window.scrollTo(0, 0);
}
function build(count, animate = false) {
  if (scene) scene.show(current.id, count, run().paint, animate);
  else {
    $("still").hidden = false;
    $("still").replaceChildren(...Array.from({ length: count }, () => icon("star")));
  }
}

function lobby(item = current) {
  current = item;
  showScreen("home");
  const { count } = run();
  const active = invitation === null && count > 0;
  const finished = active && count === steps;
  $("number").textContent = "مرحلهٔ " + digits(islands.indexOf(item) + 1) + " · " + item.name;
  $("topic").textContent = item.topic;
  $("mission").textContent =
    invitation !== null
      ? "چالش دوستت رو با همین ۶ تا سؤال بازی کن!"
      : finished
        ? "ساختیش! حالا می‌تونی دوباره بازی کنی."
        : active
          ? digits(count) + " تکه از ۶ تکه رو ساختی."
          : "۶ تا مسئله حل کن و این " +
            (item.id === "snow" ? "آدم‌برفی" : item.name) +
            " رو بساز!";
  $("start").replaceChildren(
    icon("play"),
    finished
      ? "دیدن جایزه"
      : active
        ? "ادامهٔ بازی"
        : invitation !== null
          ? "شروع چالش"
          : "شروع بازی",
  );
  build(steps);
}
function changeIsland(item) {
  clearInvitation();
  lobby(item);
  save();
  music([392, 523]);
}
function clearInvitation() {
  invitation = null;
  if (location.search) {
    try {
      history.replaceState(null, "", location.pathname);
    } catch {}
  }
}
function newRound(seed) {
  Object.assign(run(), { count: 0, score: 0, missed: false, seed });
  clearInvitation();
  start();
}
function start() {
  if (invitation !== null) {
    const seed = invitation;
    if (run().count > 0 && run().count < steps) {
      const menu = $("menu");
      menu.returnValue = "";
      menu.addEventListener(
        "close",
        () => {
          if (menu.returnValue === "replace") return newRound(seed);
          // Dismissing the invitation also restores the player's own input mode.
          clearInvitation();
          typed = saved?.typed === true;
          if (menu.returnValue === "resume") start();
          else lobby();
        },
        { once: true },
      );
      dialog(
        "چالش تازه",
        el(
          "p",
          "",
          "اگه این چالش رو شروع کنی، دور نیمه‌کارهٔ این مرحله رو از دست می‌دی. ستاره‌هات می‌مونن.",
        ),
        choose("ادامهٔ بازی خودم", "primary", () => menu.close("resume")),
        choose("شروع چالش تازه", "flat", () => menu.close("replace")),
      );
      return;
    }
    newRound(seed);
    return;
  }
  if (run().count === steps) return reward();
  round = questions(current, run().seed);
  showScreen("play");
  build(run().count);
  music([392, 523, 659]);
  ask();
  save();
}
function showMap() {
  const list = islands.map((item, i) => {
    const entry = progress[item.id];
    const step = choose(null, "level", () => {
      $("menu").close();
      changeIsland(item);
    });
    if (item === current) step.setAttribute("aria-current", "step");
    const text = el("span", "", item.topic);
    text.append(el("small", "", item.name));
    const score = el("em", "", digits(entry.best));
    score.append(icon("star"));
    step.append(el("b", "", digits(i + 1)), text, score);
    return step;
  });
  const alef = el("a", "", "رفتن به بازی الفبا");
  alef.href = "../alef-islands/";
  dialog("مرحله‌ها", ...list, alef);
  $("content").querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
}

function meter() {
  const count = run().count;
  const index = solved ? count : count + 1;
  $("meter").replaceChildren(el("b", "", "سؤال " + digits(index) + " از " + digits(steps)));
  for (let i = 0; i < steps; i++)
    $("meter").append(el("span", i < count ? "filled" : i === count && !solved ? "now" : ""));
}
function ask() {
  solved = false;
  q = round[run().count];
  $("skill").textContent = current.topic;
  $("mode").disabled = false;
  $("mode").textContent = typed ? "دیدن گزینه‌ها" : "خودم می‌نویسم";
  $("choices").hidden = typed;
  $("write").hidden = !typed;
  $("write").reset();
  $("wholeField").hidden = q.toFraction;
  $("check").disabled = false;
  for (const field of $("fields").querySelectorAll("input")) field.disabled = false;
  $("message").className = "";
  $("message").textContent = "";
  $("next").hidden = true;
  $("hint").hidden = false;
  $("arrival").hidden = true;
  $("solution").hidden = !run().missed;
  const [prompt, expression] = problem(q);
  $("prompt").textContent = prompt;
  $("expression").replaceChildren(expression);
  $("choices").replaceChildren(
    ...q.choices.map((choice) => {
      const btn = choose(null, "choice", () =>
        answer(choice === q.answer ? "correct" : "wrong", btn),
      );
      btn.append(number(choice, !q.toFraction));
      return btn;
    }),
  );
  meter();
  $("prompt").focus({ preventScroll: true });
}
function answer(result, btn) {
  if (solved || screen !== "play") return;
  if (result !== "correct") {
    if (result !== "wrong") {
      $("message").textContent = result;
      return;
    }
    run().missed = true;
    save();
    if (btn) {
      btn.classList.add("incorrect");
      btn.disabled = true;
    }
    $("message").textContent = "یه بار دیگه امتحان کن. راهنمایی هم داری!";
    $("solution").hidden = false;
    music([294, 247]);
    return;
  }
  solved = true;
  const state = run();
  if (!state.missed) state.score++;
  state.missed = false;
  state.count++;
  state.best = Math.max(state.best, state.count);
  save();
  if (btn) btn.classList.add("correct");
  for (const item of document.querySelectorAll(".choice, #fields input, #check, #mode"))
    item.disabled = true;
  $("message").className = "good";
  $("message").textContent =
    state.count === steps ? "آفرین! " + current.name + " کامل شد!" : "درسته! یه تکه ساختی.";
  $("next").hidden = false;
  $("next").textContent = state.count === steps ? "دیدن جایزه" : "سؤال بعدی";
  $("solution").hidden = false;
  $("hint").hidden = true;
  $("arrival").hidden = false;
  $("arrival").textContent = current.name + " · " + digits(state.count) + " از " + digits(steps);
  $("next").focus({ preventScroll: true });
  total();
  meter();
  build(state.count, true);
  music([523, 659, 784, 1047]);
}
function showHelp(full) {
  if (full && !solved) {
    run().missed = true;
    save();
  }
  dialog(
    full ? "راه‌حل" : "راهنمایی",
    ...explain(q, full),
    choose(solved ? "بستن" : "برگشت به سؤال", "primary", () => $("menu").close()),
  );
}
function reward(celebrate = false) {
  showScreen("reward");
  build(steps);
  const complete = islands.every((item) => progress[item.id].best === steps);
  const nextIsland =
    islands.find((item, i) => i > islands.indexOf(current) && progress[item.id].best < steps) ??
    islands.find((item) => progress[item.id].best < steps);
  $("congrats").textContent = complete ? "هر ۱۰ جزیره رو ساختی!" : current.name + " رو ساختی!";
  $("record").textContent =
    run().score === steps
      ? "هر ۶ تا رو همون بار اول درست گفتی!"
      : digits(run().score) + " تا از ۶ سؤال رو همون بار اول درست گفتی.";
  const names = ["قرمز", "فیروزه‌ای", "بنفش", "نارنجی", "صورتی"];
  function palette() {
    $("palette").replaceChildren(
      "رنگ دلخواهت",
      ...paints.map((color, i) => {
        const swatch = choose(null, "", () => {
          run().paint = color;
          save();
          build(steps);
          palette();
          $("palette").children[i].focus({ preventScroll: true });
          music([659, 880]);
        });
        swatch.setAttribute("aria-label", names[i]);
        swatch.setAttribute("aria-pressed", run().paint === color);
        const chip = el("span");
        chip.style.backgroundColor = color;
        swatch.append(chip);
        return swatch;
      }),
    );
  }
  $("palette").hidden = !scene;
  if (scene) palette();
  $("continue").textContent = nextIsland ? "مرحلهٔ بعدی" : "همهٔ مرحله‌ها";
  $("continue").onclick = nextIsland ? () => changeIsland(nextIsland) : showMap;
  if (celebrate) {
    burst();
    music([523, 659, 784, 988, 1047, 1319]);
  }
}
function share() {
  const link = new URL(location.pathname, location.origin);
  link.searchParams.set("island", current.id);
  link.searchParams.set("seed", invitation ?? run().seed);
  if (typed) link.searchParams.set("mode", "write");
  const field = el("input");
  field.id = "link";
  field.type = "url";
  field.readOnly = true;
  field.value = link.href;
  field.setAttribute("aria-label", "لینک بازی");
  field.onclick = () => field.select();
  const copy = choose("کپی کردن لینک", "primary", async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      copy.textContent = "لینک کپی شد!";
    } catch {
      field.focus();
      field.select();
      copy.textContent = "لینک رو انتخاب کن و کپی کن";
    }
  });
  dialog(
    "چالش با دوستات",
    el(
      "p",
      "",
      "این لینک رو به دوستات بده تا اونا هم همین ۶ تا سؤال رو حل کنن. امتیازت پیش خودت می‌مونه.",
    ),
    field,
    copy,
  );
  if (navigator.share)
    $("content").append(
      choose("فرستادن لینک", "flat", async () => {
        try {
          await navigator.share({ title: document.title, url: link.href });
        } catch (error) {
          if (error.name !== "AbortError") field.select();
        }
      }),
    );
}

$("mode").onclick = () => {
  typed = !typed;
  save();
  ask();
};
$("write").onsubmit = (e) => {
  e.preventDefault();
  answer(checkFields(q, $("whole").value, $("top").value, $("bottom").value));
};
$("next").onclick = () => {
  if (!solved) return;
  if (run().count === steps) reward(true);
  else ask();
};
$("hint").onclick = () => showHelp(false);
$("solution").onclick = () => showHelp(true);
$("again").onclick = () => newRound(1 + Math.floor(Math.random() * 0xfffffffe));
$("back").onclick = () => lobby();
$("map").onclick = showMap;
$("start").onclick = start;
$("share").onclick = share;
$("close").onclick = () => $("menu").close();
$("sound").onclick = () => {
  sound = !sound;
  showSound();
  save();
  music([523, 784]);
};
function step(delta) {
  changeIsland(islands[(islands.indexOf(current) + delta + islands.length) % islands.length]);
}
$("prev").onclick = () => step(-1);
$("forward").onclick = () => step(1);
document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || $("menu").open || e.repeat || e.metaKey || e.ctrlKey || e.altKey)
    return;
  if (e.key === "Escape" && screen !== "home") return lobby();
  if (screen === "home" && ["ArrowRight", "ArrowLeft"].includes(e.key))
    step(e.key === "ArrowRight" ? -1 : 1);
  if (screen === "play" && !typed && !solved && /^[1-4]$/.test(e.key))
    $("choices").children[Number(e.key) - 1].click();
});
$("logo").prepend(icon("spark"));
$("logo").append(icon("spark"));
$("map").append(icon("map"), "مرحله‌ها");
$("hint").append(icon("bulb"), "راهنمایی");
$("solution").append("راه‌حل");
for (const [id, name] of [
  ["share", "share"],
  ["close", "close"],
  ["back", "back"],
  ["prev", "back"],
  ["forward", "next"],
])
  $(id).append(icon(name));

drawSky($("sky"));
window.addEventListener("resize", () => drawSky($("sky")));
snow();
showSound();
if (window.THREE) {
  scene = createScene($("island"));
} else {
  $("island").hidden = true;
}
lobby();
