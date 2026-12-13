const $ = (id) => document.getElementById(id);
function element(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function fa(text, cls) {
  const node = element("bdi", cls, text);
  node.lang = "fa";
  node.dir = "rtl";
  return node;
}
function button(cls, label, action) {
  const b = element("button", cls, label);
  b.type = "button";
  b.onclick = action;
  return b;
}
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
const saveKey = "alef.valley.v4";
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
const state = read(saveKey, null);
const positionKey = "alef.position.v1";
const lastPosition = read(positionKey, null);
const legacy = lessons
  .slice(0, Math.min(3, read("alef-islands.words.v1", 0)))
  .map((l) => l.id);
const completed = new Set(
  (state?.words ?? read("alef.discovery.v2", legacy)).filter((id) => wordById.has(id)),
);
const letterWins = new Set(
  (state?.letterWins ?? []).filter((id) => alphabet.some(([key]) => key === id)),
);
const sentences = new Set(state?.sentences ?? []);
const hunts = new Set(state?.hunts ?? []);
const built = new Set(state?.built ?? []);
const practiceDue = new Set(state?.practice ?? []);
const checkpoints = state?.checkpoints ?? {};
const edits = new Map(state?.edits ?? []);
const supply = [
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
const stock = materials.map((_, i) => state?.stock?.[i] ?? supply[i] ?? 0);
if (state && !state.starterBricks && stock[BRICK] === 0) stock[BRICK] = 6;
let freeBuild = state?.free ?? false,
  selected = PLANK,
  flying = false,
  level = 0,
  phase = "walk",
  index = 0,
  sound = state?.sound ?? true;
let voice, audio, toastTimer;
const totalWords = lessons.length;
const regionCount = (r, set = completed) => r.lessons.filter((l) => set.has(l.id)).length;
const letterSet = () =>
  new Set([
    ...letterWins,
    ...lessons.filter((l) => completed.has(l.id)).flatMap((l) => l.parts.map(family)),
  ]);
const badges = () =>
  regions.filter((r) => regionCount(r, built) === r.lessons.length && sentences.has(r.id))
    .length;
const wordStars = (l) => (completed.has(l.id) ? 3 : (checkpoints[l.id]?.stars ?? 0));
function nextLesson(n = level) {
  for (let d = 1; d <= lessons.length; d++) {
    const i = (n + d) % lessons.length;
    if (!completed.has(lessons[i].id)) return i;
  }
  return (n + 1) % lessons.length;
}
function save() {
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify({
        words: [...completed],
        sentences: [...sentences],
        letterWins: [...letterWins],
        hunts: [...hunts],
        practice: [...practiceDue],
        built: [...built],
        checkpoints,
        stock,
        edits: [...edits],
        free: freeBuild,
        target: lessons[level].id,
        selected,
        sound,
        starterBricks: true,
      }),
    );
  } catch {
    toast("Storage is full. This change lasts until you leave.");
  }
}
function toast(message) {
  $("feedback").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("feedback").textContent = ""), 2500);
}
function tone(frequency, length = 0.13, shape = "sine", delay = 0) {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  const oscillator = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime + delay;
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(
    frequency * (shape === "sine" ? 1 : 0.67),
    now + length,
  );
  gain.gain.setValueAtTime(0.067, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + length);
}
function flourish() {
  [523, 659, 784, 1046].forEach((v, i) => tone(v, 0.31, "sine", 0.1 * i));
}
function stopVoice() {
  voice?.pause();
  document.body.classList.remove("speaking");
}
function play(id, explicit = false) {
  if (explicit && !sound) {
    sound = true;
    updateSound();
    save();
  }
  if (!sound) return;
  stopVoice();
  voice ??= new Audio();
  voice.onended = () => document.body.classList.remove("speaking");
  const url = "audio/" + id + ".mp3?v=3";
  voice.src = url;
  document.body.classList.add("speaking");
  voice.play().catch((error) => {
    if (error.name === "AbortError" || !voice.src.endsWith(url)) return;
    document.body.classList.remove("speaking");
    if (phase === "hear" || phase === "review") showClue();
    else if (explicit) toast("Tap the speaker to try again.");
  });
}
function updateSound() {
  $("sound").textContent = sound ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", String(sound));
}
$("sound").onclick = () => {
  sound = !sound;
  if (!sound) {
    stopVoice();
    if (phase === "hear" || phase === "review") showClue();
  }
  updateSound();
  save();
};
for (const id of ["listen", "craft", "look", "home", "help", "map"]) $(id).append(sprite(id));
$("bookArt").append(sprite("book"));
$("listen").onclick = () => play(lessons[level].id, true);
const buttons = slots.map((type, i) => {
  const b = button("", null, () => select(slots[i]));
  b.append(icon(type), element("i", "", i + 1), element("em"));
  $("inventory").append(b);
  return b;
});
function select(type) {
  if (!basics.includes(type) && !specialties.includes(type)) return;
  if (!slots.includes(type)) {
    slots[8] = type;
    buttons[8].firstElementChild.replaceWith(icon(type));
  }
  selected = type;
  inventory();
}
function inventory() {
  slots.forEach((type, i) => {
    const b = buttons[i],
      amount = freeBuild ? "∞" : stock[type];
    b.title = materials[type];
    b.classList.toggle("active", type === selected);
    b.classList.toggle("empty", !amount);
    b.lastChild.textContent = amount;
    b.setAttribute("aria-label", materials[type] + " " + amount);
    b.setAttribute("aria-pressed", String(type === selected));
  });
  $("fly").hidden = !freeBuild;
  $("held").textContent = materials[selected] + (freeBuild ? " · Free Build" : "");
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
  ...specialties.map((output, area) => ({
    output,
    area,
    amount: 6,
    cost: [
      [STONE, 1],
      [[SAND, LEAF, BRICK, LEAF, LIGHT, BRICK, SAND, SAND, LEAF, LIGHT][area], 1],
    ],
  })),
];
function recipeLocked(recipe) {
  if (recipe.area !== undefined) return regionCount(regions[recipe.area]) < 3;
  return completed.size < (recipe.words ?? 0);
}
function make(recipe) {
  if (freeBuild || recipeLocked(recipe) || recipe.cost.some(([t, n]) => stock[t] < n)) return;
  for (const [t, n] of recipe.cost) stock[t] -= n;
  stock[recipe.output] += recipe.amount;
  select(recipe.output);
  tone(690);
  save();
  workshop();
  $("description").textContent =
    "Made " +
    recipe.amount +
    " " +
    materials[recipe.output].toLowerCase() +
    " blocks. You have " +
    stock[recipe.output] +
    ".";
}
let craftPage = "recipes";
function workshop() {
  $("free").setAttribute("aria-pressed", String(freeBuild));
  $("gather").setAttribute("aria-pressed", String(!freeBuild));
  const palette = freeBuild || craftPage === "palette";
  $("craftPages").hidden = freeBuild;
  $("makeTab").setAttribute("aria-pressed", String(!palette));
  $("blocksTab").setAttribute("aria-pressed", String(palette));
  $("description").textContent = freeBuild
    ? "Unlimited blocks. Choose a block below. Press R or tap Fly to fly."
    : palette
      ? "Choose a block. Special blocks go in slot 9. Pick Glow tiles to switch it back."
      : "Mine blocks for supplies. Learn three words in a region for its special recipe.";
  $("recipes").replaceChildren();
  $("recipes").classList.toggle("palette", palette);
  if (palette) {
    for (const type of [...basics, ...specialties]) {
      const b = button("blockPick", null, () => {
        select(type);
        save();
        $("menu").close();
      });
      b.append(
        icon(type),
        element("span", "", materials[type]),
        element("small", "", freeBuild ? "∞" : stock[type]),
      );
      b.setAttribute("aria-pressed", String(type === selected));
      b.disabled = !freeBuild && !stock[type];
      $("recipes").append(b);
    }
    return;
  }
  for (const recipe of recipes) {
    const { output, amount, cost, words, area } = recipe;
    const b = button("recipe", null, () => make(recipe));
    const label = element("span", "", materials[output] + " × " + amount);
    const locked = recipeLocked(recipe),
      short = cost.some(([t, n]) => stock[t] < n);
    const need =
      area === undefined
        ? words + (words === 1 ? " word" : " words")
        : regionCount(regions[area]) + " / 3 words in " + regions[area].name;
    label.append(
      element(
        "small",
        "",
        locked
          ? "Unlock · " + need
          : cost
              .map(
                ([t, n]) => n + " " + materials[t].toLowerCase() + " (" + stock[t] + " held)",
              )
              .join(" + "),
      ),
    );
    b.disabled = locked || short;
    b.append(icon(output), label, locked ? "Locked" : short ? "Gather" : "Make");
    $("recipes").append(b);
  }
}
function mode(value) {
  freeBuild = value;
  if (!value) stopFlying();
  inventory();
  save();
  workshop();
}
$("makeTab").onclick = () => {
  craftPage = "recipes";
  workshop();
};
$("blocksTab").onclick = () => {
  craftPage = "palette";
  workshop();
};
$("gather").onclick = () => mode(false);
$("free").onclick = () => mode(true);
function menu(id, page) {
  if ($("menu").open) {
    $("menu").close();
    return;
  }
  releaseControls();
  stopVoice();
  for (const view of ["workshop", "settings", "words"]) $(view).hidden = view !== id;
  $("menu").dataset.view = id;
  $("title").textContent = {
    workshop: "Crafting",
    settings: "How to play",
    words: "Adventure book",
  }[id];
  if (id === "workshop") workshop();
  if (id === "words") openBook(page ?? "journey");
  $("menu").showModal();
  $("menu").scrollTop = 0;
  updateMouseUI();
  if (id === "workshop") tutorial.crafting();
}
$("close").onclick = () => $("menu").close();
$("craft").onclick = () => menu("workshop");
$("journal").onclick = () => menu("words");
$("map").onclick = () => menu("words", "map");
$("help").onclick = () => menu("settings");
function stars(count, total = 3) {
  const strip = element("span", "stars");
  strip.setAttribute("aria-label", count + " of " + total + " stars");
  for (let i = 0; i < total; i++) {
    const star = sprite("star");
    if (i >= count) star.className = "dimmed";
    strip.append(star);
  }
  return strip;
}
function showTarget() {
  if (hunt && phase === "walk") return renderHunt();
  const l = lessons[level],
    r = regions[l.area];
  $("quest").textContent = r.name.toUpperCase();
  $("heading").replaceChildren(fa(l.word), element("span", "reading", l.read));
  const distance = element("span");
  distance.id = "distance";
  const arrow = element("span", "", "↑");
  arrow.id = "bearing";
  $("heading").append(distance, arrow);
  $("tally").textContent = completed.size + " / " + totalWords;
  $("journal").title = "Adventure book (Q) · " + completed.size + " of " + totalWords;
  $("miniProgress").replaceChildren(
    ...r.lessons.map((item) =>
      element("span", completed.has(item.id) ? "done" : item === l ? "now" : ""),
    ),
  );
  $("regionProgress").textContent = regionCount(r) + " / " + r.lessons.length;
  $("route").hidden = phase !== "walk";
  const available = regionCount(r) - regionCount(r, built);
  const canSolve = regionCount(r) === r.lessons.length && !sentences.has(r.id);
  $("journeyTip").hidden = phase !== "walk" || (!available && !canSolve);
  if (!$("journeyTip").hidden) {
    $("buildTip").replaceChildren(
      icon(specialties[r.index]),
      available ? "Build " + r.project.toLowerCase() + " · " + available : "Try the sentence",
    );
    $("buildTip").onclick = () => (available ? startProject(r) : startSentence(r));
  }
}
updateSound();
select(state?.selected ?? PLANK);
