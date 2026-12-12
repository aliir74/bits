const letters = {
  aa: ["آ", "Ā", "the “ah” in the Persian word āb"],
  be: ["ب", "Be", "the “b” in ball"],
  sin: ["س", "Sin", "the “s” in sun"],
  ye: ["ی", "Ye", "the long “ee” in this word"],
  te: ["ت", "Te", "the “t” in top"],
  vav: ["و", "Vāv", "the long “oo” in this word"],
  pe: ["پ", "Pe", "the “p” in pen"],
};
const lessons = [
  {
    place: "Willow Spring",
    name: "Water",
    word: "آب",
    read: "āb",
    id: "water",
    parts: ["aa", "be"],
    icon: "💧",
  },
  {
    place: "Apple Orchard",
    name: "Apple",
    word: "سیب",
    read: "sib",
    id: "apple",
    parts: ["sin", "ye", "be"],
    icon: "🍎",
  },
  {
    place: "Village Green",
    name: "Ball",
    word: "توپ",
    read: "tup",
    id: "ball",
    parts: ["te", "vav", "pe"],
    icon: "⚽",
  },
];
const $ = (id) => document.getElementById(id);
const saveKey = "alef.valley.v4";
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
// Old saves used separate keys for the three stages of world editing.
const state = read(saveKey, null);
const legacy = lessons
  .slice(0, read("alef-islands.words.v1", 0))
  .map((l) => l.id);
const completed = new Set(state?.words ?? read("alef.discovery.v2", legacy));
const stock = state?.stock ?? [
  16,
  completed.size ? 16 : 6,
  completed.size >= 2 ? 16 : 6,
  completed.size >= 3 ? 12 : 0,
  8,
  4,
  8,
  6,
  2,
];
// Give older worlds the starter supply once, even if their brick slot was empty.
if (state && !state.starterBricks && stock[BRICK] === 0) stock[BRICK] = 6;
const edits = new Map(state?.edits ?? []);
let flying = false;
let freeBuild = state?.free ?? false,
  selected = PLANK,
  level = 0,
  phase = "walk",
  index = 0,
  sound = true,
  voice;
let audio, toastTimer;
function toast(message) {
  $("feedback").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("feedback").textContent = ""), 2100);
}
function save() {
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify({
        words: [...completed],
        stock,
        edits: [...edits],
        free: freeBuild,
        starterBricks: true,
      }),
    );
  } catch {
    toast("Storage full. This change is only in this session.");
  }
}
function tone(frequency, length = 0.13, shape = "sine") {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  const oscillator = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(
    frequency * 0.67,
    now + length,
  );
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(now + length);
}
function play(id) {
  if (!sound) return;
  voice?.pause();
  voice = new Audio("audio/" + id + ".mp3?v=2");
  voice.play().catch(() => {});
}
for (const id of ["listen", "craft", "look", "home", "help"])
  $(id).append(sprite(id));
$("bookArt").append(sprite("book"));
const buttons = slots.map((type, i) => {
  const b = document.createElement("button");
  b.title = materials[type];
  b.onclick = () => select(type);
  const number = document.createElement("i");
  number.textContent = i + 1;
  b.append(icon(type), number, document.createElement("em"));
  $("inventory").append(b);
  return b;
});
function select(type) {
  selected = type;
  inventory();
}
function inventory() {
  slots.forEach((type, i) => {
    const b = buttons[i],
      amount = freeBuild ? "∞" : stock[type];
    b.classList.toggle("active", type === selected);
    b.classList.toggle("empty", !amount);
    b.lastChild.textContent = amount;
    b.setAttribute("aria-label", materials[type] + " " + amount);
    b.setAttribute("aria-pressed", String(type === selected));
  });
  $("fly").hidden = !freeBuild;
  $("held").textContent =
    materials[selected] + (freeBuild ? " · Free Build" : "");
}
const recipes = [
  { output: PLANK, amount: 4, cost: [[LOG, 1]] },
  {
    output: LIGHT,
    amount: 2,
    cost: [
      [PLANK, 2],
      [SAND, 1],
    ],
  },
  { output: STONE, amount: 4, cost: [[GRASS, 2]], words: 1 },
  {
    output: BRICK,
    amount: 4,
    cost: [
      [STONE, 1],
      [SAND, 1],
    ],
    words: 2,
  },
  {
    output: GOLD,
    amount: 2,
    cost: [
      [STONE, 2],
      [LIGHT, 1],
    ],
    words: 3,
  },
];
function workshop() {
  $("free").setAttribute("aria-pressed", String(freeBuild));
  $("gather").setAttribute("aria-pressed", String(!freeBuild));
  $("description").textContent = freeBuild
    ? "Unlimited blocks. Your supplies are saved. Press R or tap Fly to fly."
    : "Mine blocks to collect supplies. Learn words to unlock recipes.";
  $("recipes").replaceChildren();
  for (const recipe of recipes) {
    const { output, amount, cost, words } = recipe;
    const button = document.createElement("button");
    button.className = "recipe";
    const label = document.createElement("span"),
      detail = document.createElement("small");
    label.textContent = materials[output] + " × " + amount;
    detail.textContent = cost
      .map(
        ([type, n]) =>
          n +
          " " +
          materials[type].toLowerCase() +
          " (" +
          stock[type] +
          " held)",
      )
      .join(" + ");
    const locked = words > completed.size,
      short = cost.some(([t, n]) => stock[t] < n);
    if (locked)
      detail.textContent =
        "Learn " + words + (words === 1 ? " word" : " words") + " to unlock";
    button.disabled = locked || short;
    label.append(detail);
    button.append(
      icon(output),
      label,
      locked ? "Locked" : short ? "Gather" : "Make",
    );
    button.onclick = () => {
      if (freeBuild || cost.some(([t, n]) => stock[t] < n)) return;
      for (const [type, n] of cost) stock[type] -= n;
      stock[output] += amount;
      select(output);
      tone(690);
      save();
      workshop();
      $("description").textContent =
        "Made " +
        amount +
        " × " +
        materials[output] +
        ". You have " +
        stock[output] +
        ".";
    };
    if (!freeBuild) $("recipes").append(button);
  }
}
function mode(value) {
  freeBuild = value;
  if (!value) stopFlying();
  inventory();
  save();
  workshop();
}
$("gather").onclick = () => mode(false);
$("free").onclick = () => mode(true);
function menu(id) {
  if ($("menu").open) {
    $("menu").close();
    return;
  }
  releaseControls();
  for (const view of ["workshop", "settings", "words"])
    $(view).hidden = view !== id;
  $("title").textContent = {
    workshop: "Crafting",
    settings: "How to play",
    words: "Word book · " + completed.size + " / " + lessons.length,
  }[id];
  if (id === "workshop") workshop();
  $("menu").showModal();
  updateMouseUI();
  if (id === "workshop") tutorial.crafting();
}
$("close").onclick = () => $("menu").close();
$("craft").onclick = () => menu("workshop");
$("journal").onclick = () => menu("words");
$("help").onclick = () => menu("settings");
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
let prize;
function show() {
  const l = lessons[level];
  $("quest").textContent = l.place.toUpperCase();
  const word = document.createElement("b");
  word.lang = "fa";
  word.dir = "rtl";
  word.textContent = l.word;
  const distance = document.createElement("span");
  distance.id = "distance";
  const arrow = document.createElement("span");
  arrow.id = "bearing";
  arrow.textContent = "↑";
  $("heading").replaceChildren(word, l.read, distance, arrow);
  $("journal").title =
    "Word book (Q) · " + completed.size + " / " + lessons.length;
  $("lesson").hidden = phase === "walk";
  $("lesson").classList.toggle("spelling", phase === "spell");
  if (phase !== "walk") $("tour").hidden = true;
  $("answer").textContent = "";
  $("stones").replaceChildren();
  $("next").hidden = phase !== "won";
  if (phase === "walk") return;
  $("practice").textContent = l.word;
  if (phase === "won") {
    $("stage").textContent = prize ? "WORD COLLECTED" : "WORD PRACTICED";
    $("guide").textContent =
      l.read +
      " means " +
      l.name.toLowerCase() +
      "." +
      (prize
        ? " You earned 12 " +
          materials[prize].toLowerCase() +
          " blocks and a recipe!"
        : "");
    return;
  }
  const meaning = phase === "meaning",
    target = meaning ? l.id : l.parts[index];
  $("stage").textContent = meaning
    ? "WHAT DOES IT MEAN?"
    : "LETTER " + (index + 1) + " / " + l.parts.length;
  $("guide").textContent = meaning
    ? "Pick the picture."
    : "Find " +
      letters[target][0] +
      " (" +
      letters[target][1] +
      "), " +
      letters[target][2] +
      ".";
  if (!meaning)
    $("practice").textContent =
      l.word + "  ·  " + l.word.slice(0, index) + "＿";
  const choices = meaning
    ? lessons.map((item) => item.id)
    : [
        target,
        ...shuffle(Object.keys(letters).filter((id) => id !== target)).slice(
          0,
          2,
        ),
      ];
  for (const id of shuffle(choices)) {
    const b = document.createElement("button");
    b.textContent = meaning
      ? lessons.find((item) => item.id === id).icon
      : letters[id][0];
    b.onclick = () => {
      play(id);
      if (id !== target) {
        $("answer").textContent = meaning
          ? "Try another picture."
          : "That’s " + letters[id][1] + ". Try again.";
        return;
      }
      if (meaning) {
        phase = "won";
        prize = null;
        if (!completed.has(l.id)) {
          completed.add(l.id);
          prize = [STONE, BRICK, GOLD][completed.size - 1];
          stock[prize] += 12;
          select(prize);
          save();
        }
      } else if (++index === l.parts.length) phase = "meaning";
      show();
    };
    $("stones").append(b);
  }
}
$("next").onclick = () => {
  const next = lessons.findIndex((l) => !completed.has(l.id));
  navigate(next < 0 ? (level + 1) % lessons.length : next);
};
$("listen").onclick = () => {
  sound = true;
  $("sound").textContent = "Sound on";
  play(lessons[level].id);
};
$("sound").onclick = () => {
  sound = !sound;
  if (!sound) voice?.pause();
  $("sound").textContent = sound ? "Sound on" : "Sound off";
};
inventory();
show();
