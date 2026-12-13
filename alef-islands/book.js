// The book can be opened in any order. Only approaching a sign starts its lesson.
let bookRegion = 0,
  bookPage = "journey",
  bookLetter = "alef";
const pageButtons = [...$("bookTabs").children];
for (const b of pageButtons) b.onclick = () => turnPage(b.dataset.page);
function openBook(page) {
  bookRegion = lessons[level].area;
  turnPage(page);
}
function turnPage(page) {
  bookPage = page;
  $("menu").dataset.page = page;
  for (const b of pageButtons) b.setAttribute("aria-pressed", String(b.dataset.page === page));
  $("bookPage").replaceChildren();
  $("menu").scrollTop = 0;
  if (page === "journey") regionPage(regions[bookRegion]);
  if (page === "letters") alphabetPage();
  if (page === "map") worldPage();
  if (page === "practice") practicePage();
}
const bookAction = (run) => () => {
  stopHunt();
  $("menu").close();
  stopVoice();
  run();
};
function visit(l, travel = true) {
  $("menu").close();
  stopVoice();
  navigate(l.number, travel);
}
function soundButton(id, label) {
  const b = button("soundBtn", null, () => play(id, true));
  b.title = "Hear " + label;
  b.setAttribute("aria-label", b.title);
  b.append(sprite("listen"));
  return b;
}
function changeRegion(i) {
  bookRegion = (i + regions.length) % regions.length;
  turnPage("journey");
}
function regionPage(r) {
  const page = $("bookPage");
  const head = element("div", "regionHead");
  const step = (dir, label) => {
    const b = button("step", dir === 1 ? "›" : "‹", () => changeRegion(bookRegion + dir));
    b.setAttribute("aria-label", label);
    return b;
  };
  const heading = element("div");
  heading.append(
    element("small", "", "REGION " + (r.index + 1) + " / " + regions.length),
    element("h3", "", r.name),
  );
  const title = button("regionName", null, () => turnPage("map"));
  title.append(picture(r.emblem), heading);
  head.append(step(-1, "Previous region"), title, step(1, "Next region"));
  const words = element("div", "wordGrid");
  r.lessons.forEach((l) => {
    const row = element("div", "wordCard" + (l.number === level ? " tracked" : ""));
    const text = element("span", "trans");
    text.append(
      fa(l.word),
      element("span", "mini", l.name + " · " + l.read),
      stars(wordStars(l)),
    );
    const track = button("chooseWord", null, () => visit(l, false));
    track.title = "Face the sign for " + l.name;
    track.append(picture(l.id), text);
    const go = button("travel", "Go ↗", () => visit(l));
    go.setAttribute("aria-label", "Travel near " + l.name);
    const controls = element("div", "bookControls");
    controls.append(soundButton(l.id, l.name), go);
    row.append(track, controls);
    words.append(row);
  });
  const info = element(
    "p",
    "bookInfo",
    "Pick a word to face it. Go takes you close. Walk the last few steps.",
  );
  page.append(head, info, words, projectPanel(r));
}
function projectPanel(r) {
  const panel = element("div", "progressPanel");
  const earned = regionCount(r),
    used = regionCount(r, built);
  const detail = element("div");
  const complete = used === r.lessons.length && sentences.has(r.id);
  detail.append(
    element("b", "", r.project + " · " + used + " / 6"),
    element(
      "p",
      "",
      complete
        ? "Region badge earned!"
        : earned > used
          ? earned - used + (earned - used === 1 ? " piece" : " pieces") + " ready to build"
          : earned === 6
            ? "Solve the sentence for your badge."
            : "Each word adds a building piece.",
    ),
  );
  const build = button(
    "primary",
    used > 0 && used === earned ? "Visit" : "Build",
    bookAction(() => startProject(r)),
  );
  build.disabled = earned === 0;
  const sentence = button(
    "secondary",
    sentences.has(r.id)
      ? "✓ Sentence"
      : earned === 6
        ? "Sentence"
        : "Sentence · " + earned + "/6",
    bookAction(() => startSentence(r)),
  );
  sentence.disabled = earned < 6;
  panel.append(icon(specialties[r.index]), detail, build, sentence);
  return panel;
}
// A hand-drawn style atlas. Pin positions follow the same compass axes as the world.
function paintAtlas() {
  const w = 352,
    h = 206,
    g = surface(w, h);
  function fill(x, z, b, d, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(z), b, d);
  }
  const coords = regions.map((r) => [
    Math.round(59 + (r.center[0] + 144) * 1.09),
    Math.round(36 + (r.center[1] + 72) * 0.93),
  ]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ripple =
        2.1 * Math.sin(x * 0.19) +
        2 * Math.cos(y * 0.22) +
        1.8 * Math.sin((x + y) * 0.46) +
        1.2 * Math.sin((x - y) * 0.74);
      let coast = -99,
        near = 0;
      coords.forEach(([cx, cz], i) => {
        const depth = 1 - ((x - cx) / 41) ** 2 - ((y - cz) / 32) ** 2;
        if (depth > coast) {
          near = i;
          coast = depth;
        }
      });
      const elev = coast * 18 + ripple,
        n = noise(x, y);
      let c =
        elev < -8
          ? "#20688d"
          : elev < -4
            ? "#2485a0"
            : elev < 0
              ? "#46b7bf"
              : elev < 2
                ? "#ffe091"
                : elev < 4
                  ? "#bbbd65"
                  : regions[near].theme;
      if (elev < -2 && n > 0.99) fill(x, y, 3, 1, "#92dde4");
      else if (elev < 0 && x > 0 && noise(x - 1, y) > 0.99) continue;
      else fill(x, y, 1, 1, c);
      if (elev > 4 && n > 0.84) fill(x, y, 1, 1, "#293c5230");
    }
  for (let i = 0; i < coords.length; i++) {
    const [cx, cz] = coords[i];
    for (let k = 0; k < 15; k++) {
      const t = k * 2.4,
        x = cx + Math.cos(t) * (23 + noise(k, i) * 9),
        z = cz + Math.sin(t) * (14 + noise(i, k) * 9);
      if (i === 6 || i === 9) {
        for (let j = 0; j < 6; j++)
          fill(x - j, z + j, 1 + j * 2, 1, j < 2 ? "#fffae6" : "#6a7195");
      } else if (i === 2 || i === 4 || i === 8) {
        fill(x, z, 3, 2, "#ffe49e");
      } else {
        fill(x - 1, z, 2, 4, "#71513f");
        fill(x - 2, z - 2, 5, 4, "#2e7853");
        fill(x - 1, z - 4, 3, 4, "#80ba51");
      }
    }
    if (i > 0) {
      const [ox, oz] = coords[i - 1],
        n = Math.round(Math.hypot(cx - ox, cz - oz) / 6);
      for (let step = 1; step < n; step++) {
        const a = step / n,
          x = ox + (cx - ox) * a,
          z = oz + (cz - oz) * a + 3 * Math.sin(a * Math.PI);
        fill(x, z, 3, 3, "#584137aa");
        fill(x, z, 2, 2, "#ffefb8");
      }
    }
  }
  return { canvas: g.canvas, pins: coords.map(([x, y]) => [(x / w) * 100, (y / h) * 100]) };
}
let atlasMap;
function worldPage() {
  const page = $("bookPage"),
    r = regions[bookRegion];
  const map = element("div", "atlas");
  atlasMap ??= paintAtlas();
  map.append(atlasMap.canvas);
  const legend = element("div", "legend");
  legend.append(
    element("b", "", completed.size + " / " + totalWords + " words"),
    element("b", "", letterSet().size + " / 32 letters"),
    element("b", "", badges() + " / 10 badges"),
  );
  const list = element("div", "atlasList");
  atlasMap.pins.forEach(([x, z], i) => {
    const zone = regions[i],
      pin = button("pin", null, () => changeRegion(i));
    pin.style.left = x + "%";
    pin.style.top = z + "%";
    pin.setAttribute("aria-current", String(r === zone));
    pin.title = zone.name;
    pin.setAttribute("aria-label", zone.name);
    pin.append(picture(zone.emblem), element("small", "", i + 1));
    if (sentences.has(zone.id) && regionCount(zone, built) === 6) pin.classList.add("earned");
    map.append(pin);
    const link = button("mapLink", null, () => changeRegion(i));
    link.append(
      element("b", "", i + 1),
      element("span", "", zone.name),
      element("span", "amount", regionCount(zone) + "/6"),
    );
    if (i === r.index) link.classList.add("tracked");
    list.append(link);
  });
  const chart = element("div", "atlasLayout");
  chart.append(map, list);
  page.append(
    legend,
    chart,
    element("p", "bookInfo", "Pick a region. Use Go beside any word to travel."),
  );
}
function alphabetPage() {
  const page = $("bookPage"),
    seen = letterSet(),
    grid = element("div", "alphabetGrid");
  grid.dir = "rtl";
  const detail = element("div", "letterDetail");
  const example = (id) =>
    lessons.find((l) => l.parts.includes(id) && completed.has(l.id)) ??
    lessons.find((l) => l.parts.includes(id));
  const challenge = button(
    "primary letterLaunch",
    "",
    bookAction(() => startLetters(bookLetter)),
  );
  function focusLetter(id) {
    bookLetter = id;
    challenge.textContent = "Play set " + (letterGroup(id) + 1) + " →";
    const [ch, name, tip] = letters[id],
      ex = example(id);
    for (const b of grid.children)
      b.setAttribute("aria-pressed", String(b.dataset.id === family(id)));
    const info = element("div", "letterText");
    info.append(element("b", "", name), element("p", "", tip));
    const word = button("exampleWord", null, () => visit(ex));
    word.append(picture(ex.id), fa(ex.word), element("span", "", ex.name + " ↗"));
    detail.replaceChildren(
      fa(ch, "letterLarge"),
      soundButton(id, name),
      info,
      word,
      challenge,
    );
    if (family(id) === "alef") {
      const other = id === "aa" ? "alef" : "aa";
      const alternate = button("alternate", null, () => {
        focusLetter(other);
        play(other, true);
      });
      alternate.append("Hear ", fa(letters[other][0]));
      info.append(alternate);
    }
  }
  for (const [id, glyph, name] of alphabet) {
    const b = button("alphabetTile" + (seen.has(id) ? " learned" : ""), null, () => {
      focusLetter(id);
      play(id, true);
      detail.scrollIntoView({ block: "nearest" });
    });
    if (letterWins.has(id)) b.classList.add("mastered");
    b.dataset.id = id;
    b.append(fa(glyph), element("span", "", name));
    grid.append(b);
  }
  focusLetter(bookLetter);
  page.append(
    element(
      "p",
      "bookInfo",
      seen.size + " / 32 letters · Tap to listen. Play a set of four to earn stars.",
    ),
    grid,
    detail,
  );
}
function practicePage() {
  const page = $("bookPage"),
    header = element("div", "practiceIntro");
  const info = element("div");
  info.append(
    element("h3", "", "Quick practice"),
    element(
      "p",
      "",
      completed.size
        ? "Five questions. Your tricky words come first."
        : "Visit a sign and finish a word to start.",
    ),
  );
  const start = button("primary", "Start", bookAction(practice));
  start.disabled = !completed.size;
  header.append(picture("book"), info, start);
  page.append(header, huntCard(regions[bookRegion]));
  if (badges() === regions.length) {
    const award = element("div", "champion");
    award.append(picture("crown"), element("b", "", "Island champion! All 10 badges earned."));
    page.prepend(award);
  } else
    page.append(
      element(
        "p",
        "bookInfo",
        "Build all six pieces and solve the sentence to earn each badge.",
      ),
    );
  const list = element("div", "badges");
  for (const r of regions) {
    const finished = regionCount(r, built) === 6 && sentences.has(r.id);
    const b = button("badge" + (finished ? " earned" : ""), null, () => changeRegion(r.index));
    b.append(
      picture(r.emblem),
      element("b", "", r.name),
      element(
        "span",
        "",
        finished
          ? "★ Complete"
          : regionCount(r, built) + "/6 built · " + regionCount(r) + "/6 words",
      ),
    );
    list.append(b);
  }
  page.append(list);
}
