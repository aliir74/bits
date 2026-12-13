// Activities share one answer handler. A mistaken guess never costs supplies
// or pushes the player back to the beginning of a spelling or a sentence.
let question, currentClip, practiceRun, prize, activeSentence;
const wordStages = (l) =>
  l.area < 3
    ? ["learn", "spell", "match", "hear"]
    : ["learn", "spell", "gap", "match", "hear"];
const stageNames = {
  learn: "Discover",
  spell: "Spell",
  gap: "Missing letter",
  match: "Match",
  hear: "Listen",
};
$("repeat").append(sprite("listen"));
$("repeat").onclick = () => play(currentClip, true);
$("leave").onclick = () => leaveActivity();
$("hint").onclick = () => showClue();
function setScreen(mode) {
  phase = mode;
  const building = mode === "build",
    normal = mode === "walk",
    lesson = !building && !normal;
  document.body.classList.toggle("learning", lesson);
  document.body.classList.toggle("building", building);
  $("studyShade").hidden = !lesson;
  $("lesson").hidden = !lesson;
  $("buildHUD").hidden = !building;
  if (!normal) $("tour").hidden = true;
  showTarget();
  updateMouseUI();
}
function leaveActivity() {
  if (phase === "build") return leaveProject();
  stopVoice();
  question = null;
  practiceRun = null;
  index = 0;
  releaseControls();
  ignore = level;
  setScreen("walk");
}
function meter(id, total, done, current = true) {
  $(id).replaceChildren(
    ...Array.from({ length: total }, (_, i) =>
      element("i", i < done ? "filled" : i === done && current ? "active" : ""),
    ),
  );
}
function panel(mode, label, clip) {
  setScreen(mode);
  question = null;
  currentClip = clip;
  $("lesson").dataset.mode = mode;
  $("stage").textContent = label;
  for (const name of ["practice", "clue", "guide", "spellTip", "stones", "steps", "answer"])
    $(name).replaceChildren();
  $("answer").className = "";
  $("stones").className = "";
  $("stones").dir = "ltr";
  $("hint").hidden = $("next").hidden = true;
  $("next").onclick = null;
  $("repeat").hidden = !clip;
  $("lesson").querySelector(".lessonScroll").scrollTop = 0;
  $("lesson").scrollTop = 0;
}
function advance(label, action) {
  $("next").textContent = label;
  $("next").hidden = false;
  $("next").onclick = action;
}
function artCue(l, withName = false) {
  $("clue").append(picture(l.id));
  if (withName) $("clue").append(element("span", "gloss", l.name));
}
function wordCue(l) {
  $("practice").append(fa(l.word, "wordBig"), element("span", "latin", l.read));
}
function beginWord(i) {
  releaseControls();
  practiceRun = null;
  level = i;
  index = 0;
  const l = lessons[i],
    r = regions[l.area];
  panel("learn", r.name + " · " + (r.lessons.indexOf(l) + 1) + " / " + r.lessons.length, l.id);
  meter("steps", wordStages(l).length, 0);
  artCue(l);
  wordCue(l);
  $("guide").textContent = l.name;
  $("spellTip").textContent = "Tap a letter to hear its name. Start on the right.";
  $("stones").dir = "rtl";
  $("stones").className = "sample";
  for (const part of l.parts) {
    const [glyph, name] = letters[part];
    const b = button("letterKey", null, () => {
      play(part, true);
      $("answer").textContent = letters[part][2];
    });
    b.append(fa(glyph), element("span", "", name));
    $("stones").append(b);
  }
  const stage = checkpoints[l.id]?.stage;
  const resume = !completed.has(l.id) && wordStages(l).includes(stage) && stage !== "learn";
  advance(resume ? "Continue" : completed.has(l.id) ? "Play again" : "Spell it", () => {
    index =
      resume && stage === "spell"
        ? Math.min(checkpoints[l.id].index || 0, l.parts.length - 1)
        : 0;
    activity(resume ? stage : "spell", l);
  });
  play(l.id);
  save();
}
function alternatives(l, count) {
  const near = regions[l.area].lessons.filter((item) => item !== l);
  const familiar = lessons.filter((item) => item !== l && completed.has(item.id));
  const pool = Array.from(new Set([...shuffle(familiar).slice(0, 2), ...shuffle(near)]));
  return shuffle([l, ...pool.slice(0, count - 1)]);
}
function letterChoices(correct, l) {
  const similar = [
    "بپتث",
    "جچحخ",
    "دذ",
    "رزژ",
    "سش",
    "صض",
    "طظ",
    "عغ",
    "فق",
    "کگ",
    "اآ",
    "نی",
  ].find((g) => g.includes(letters[correct][0]));
  const peers = Array.from(similar || "", (c) => byGlyph[c]).filter((id) => id !== correct);
  const distractors = shuffle(
    Array.from(
      new Set([...l.parts, ...letterSet(), ...alphabet.slice(0, 6).map((v) => v[0])]),
    ).filter((id) => id !== correct),
  );
  const candidates = [
    ...new Set([
      ...(l.area >= 3 ? shuffle(peers).slice(0, 1) : []),
      ...distractors,
      ...shuffle(alphabet.map((a) => a[0])),
    ]),
  ].filter((id) => id !== correct);
  return shuffle([correct, ...candidates.slice(0, l.area >= 5 ? 3 : 2)]);
}
function correctCue(text) {
  $("answer").className = "positive";
  $("answer").textContent = text;
}
function showClue() {
  if (!question) return;
  $("answer").className = "";
  $("answer").textContent = question.clue;
  question.right.classList.add("suggested");
}
function ask(items, correct, clue, draw, success) {
  const row = $("stones");
  const q = { clue, right: null };
  question = q;
  $("hint").hidden = false;
  for (const item of items) {
    const b = button("choice", null, () => {
      if (question !== q || b.disabled) return;
      if (item !== correct) {
        b.disabled = true;
        b.classList.add("wrong");
        if (q.word && !practiceRun) {
          practiceDue.add(q.word.id);
          save();
        }
        if (practiceRun) practiceRun.missed = true;
        if (sound) tone(225, 0.16, "triangle");
        $("answer").className = "";
        $("answer").textContent = "Try another one. " + clue;
        q.right.classList.add("suggested");
        return;
      }
      question = null;
      b.classList.add("right");
      success();
    });
    b.dataset.answer = typeof item === "object" ? item.id : item;
    draw(b, item);
    if (item === correct) q.right = b;
    row.append(b);
  }
  if (!q.right) throw Error("Missing correct choice");
}
function letterTiles(l, blank, spell) {
  const line = element("div", "letterLine");
  line.dir = "rtl";
  for (const [i, part] of l.parts.entries()) {
    const missing = spell ? i >= blank : i === blank;
    line.append(
      fa(
        missing ? "" : letters[part][0],
        "piece " + (i === blank ? "focus" : missing ? "empty" : "set"),
      ),
    );
  }
  $("practice").append(line);
}
function stepDone(l, mode) {
  if (practiceRun) return finishRound(l);
  const stages = wordStages(l),
    next = stages[stages.indexOf(mode) + 1];
  if (!next) return finishWord(l);
  if (mode === "spell" && index < l.parts.length) return activity("spell", l);
  index = 0;
  activity(next, l);
}
function activity(mode, l) {
  const stages = wordStages(l),
    turn = stages.indexOf(mode);
  if (practiceRun) {
    panel(
      "review",
      "Practice · " + (practiceRun.at + 1) + " / " + practiceRun.queue.length,
      l.id,
    );
    meter("steps", practiceRun.queue.length, practiceRun.at);
    $("lesson").dataset.mode = mode;
  } else {
    panel(mode, stageNames[mode] + " · " + (turn + 1) + " / " + stages.length, l.id);
    meter("steps", stages.length, turn);
    if (!completed.has(l.id)) {
      checkpoints[l.id] = {
        stage: mode,
        index,
        stars: mode === "hear" ? 2 : mode === "match" || mode === "gap" ? 1 : 0,
      };
      save();
    }
  }
  if (mode === "spell" || mode === "gap") {
    const spell = mode === "spell";
    const n = spell ? index : Math.floor(Math.random() * l.parts.length),
      part = l.parts[n];
    const [glyph, name, tip] = letters[part];
    artCue(l, true);
    if (spell && l.area < 6) {
      const connected = fa("", "wordBig");
      connected.append(
        l.word.slice(0, n),
        element("span", "highlightLetter", glyph),
        l.word.slice(n + 1),
      );
      $("practice").append(connected);
    } else $("practice").append(element("span", "latin", l.read));
    letterTiles(l, n, spell);
    if (spell) {
      $("guide").textContent = "Letter " + (n + 1) + " of " + l.parts.length;
      if (l.area < 3) $("guide").append(" · ", fa(glyph), " " + name);
      $("spellTip").textContent =
        l.area < 3
          ? tip
          : l.area < 6
            ? "Match the highlighted letter."
            : "Spell the word from right to left.";
    } else {
      $("guide").textContent = "Which letter is missing?";
      $("spellTip").textContent = "Use the speaker to hear the whole word.";
    }
    ask(
      letterChoices(part, l),
      part,
      "Look for " + name + " (" + glyph + ").",
      (b, id) => b.append(fa(letters[id][0])),
      () => {
        if (spell) index++;
        play(part);
        stepDone(l, mode);
      },
    );
    if (practiceRun) play(l.id);
  } else if (mode === "match") {
    wordCue(l);
    $("guide").textContent = "Which picture matches?";
    $("stones").className = "pictureChoices";
    ask(
      alternatives(l, 3),
      l,
      "Find the picture for " + l.name.toLowerCase() + ".",
      (b, item) => {
        b.append(picture(item.id), element("span", "", item.name));
      },
      () => stepDone(l, mode),
    );
    if (practiceRun) play(l.id);
  } else {
    const speakButton = button("listenBig", null, () => {
      play(l.id, true);
      $("guide").textContent = "Which word did you hear?";
      $("spellTip").textContent = "Tap the speaker to listen again.";
    });
    speakButton.setAttribute("aria-label", "Replay the word");
    speakButton.append(sprite("listen"));
    $("clue").append(speakButton);
    $("repeat").hidden = true;
    $("guide").textContent = sound
      ? "Which word did you hear?"
      : "Find the Persian word for " + l.name.toLowerCase() + ".";
    $("spellTip").textContent = sound
      ? "Tap the speaker to listen again."
      : "Sound is off. Tap the speaker to turn it on.";
    $("stones").className = "wordChoices";
    ask(
      alternatives(l, 3),
      l,
      l.name + " sounds like “" + l.read + "”.",
      (b, item) => b.append(fa(item.word)),
      () => stepDone(l, mode),
    );
    play(l.id);
  }
  if (question) question.word = l;
}
function nextAdventure() {
  const i = nextLesson(),
    l = lessons[i],
    away = l.area !== lessons[level].area;
  navigate(i, away);
}
function finishWord(l) {
  const r = regions[l.area],
    fresh = !completed.has(l.id);
  const before = regionCount(r),
    firstMaterials = [STONE, BRICK, GOLD];
  prize = null;
  delete checkpoints[l.id];
  if (fresh) {
    completed.add(l.id);
    prize = firstMaterials[completed.size - 1] ?? specialties[l.area];
    stock[prize] += 12;
    select(prize);
    repaintSign(l.number);
  }
  save();
  panel("won", fresh ? "Word collected!" : "Word practiced!", l.id);
  meter("steps", wordStages(l).length, wordStages(l).length, false);
  artCue(l);
  wordCue(l);
  $("guide").textContent = l.name;
  $("spellTip").append(
    stars(3),
    element(
      "span",
      "",
      regionCount(r) +
        " / 6 in " +
        r.name +
        " · " +
        completed.size +
        " / " +
        totalWords +
        " words",
    ),
  );
  if (prize !== null) {
    const gift = element("div", "reward");
    gift.append(icon(prize), "+12 " + materials[prize]);
    if (before === 2) gift.append(" · " + materials[specialties[l.area]] + " recipe!");
    $("stones").append(gift);
  }
  if (fresh && before === 2)
    $("stones").append(
      button("buildAction", "Sign hunt unlocked! Play →", () => startHunt(r)),
    );
  if (!built.has(l.id))
    $("stones").append(
      button("buildAction", "Build · " + r.project, () => startProject(r, l)),
    );
  if (regionCount(r) === 6 && !sentences.has(r.id))
    advance("Try the sentence", () => startSentence(r));
  else if (completed.size === totalWords)
    advance("My adventure", () => {
      leaveActivity();
      menu("words", "practice");
    });
  else advance("Next word →", nextAdventure);
  play(l.id);
  if (fresh) {
    flourish();
    celebrate();
  }
}
function startSentence(r) {
  if (regionCount(r) < r.lessons.length) return;
  releaseControls();
  practiceRun = null;
  activeSentence = r;
  index = 0;
  renderSentence();
  play(sentenceId(r));
}
function renderSentence() {
  const r = activeSentence,
    [text, meaning, say] = r.sentence,
    words = text.split(" ");
  panel("sentence", r.name + " · Sentence", sentenceId(r));
  meter("steps", words.length, index);
  $("guide").textContent = meaning;
  $("spellTip").textContent = "Put the words in order, starting on the right.";
  const assembled = element("div", "assembled");
  assembled.dir = "rtl";
  words.forEach((word, i) =>
    assembled.append(
      fa(
        i < index ? word : "",
        "piece " + (i === index ? "focus" : i < index ? "set" : "empty"),
      ),
    ),
  );
  $("practice").append(assembled);
  $("stones").className = "wordChoices";
  const target = words[index],
    pool = shuffle([...new Set(words.slice(index))]);
  if (pool.length === 1) pool.push(r.lessons.find((l) => !words.includes(l.word)).word);
  ask(
    shuffle(pool),
    target,
    "Next comes " + say.split(" ")[index] + " (" + target + ").",
    (b, w) => b.append(fa(w)),
    () => {
      const item = lessons.find((l) => l.word === target);
      if (item) play(item.id);
      else tone(540 + index * 95);
      index++;
      if (index < words.length) return renderSentence();
      const fresh = !sentences.has(r.id);
      sentences.add(r.id);
      if (fresh) {
        stock[specialties[r.index]] += 24;
        inventory();
        save();
      }
      panel(
        "sentenceWon",
        badges() === regions.length ? "Island champion! All 10 badges!" : "Sentence complete!",
        sentenceId(r),
      );
      meter("steps", words.length, words.length, false);
      artCue(wordById.get(r.emblem));
      $("practice").append(fa(text + ".", "sentenceText"), element("span", "latin", say));
      $("guide").textContent = meaning;
      const done = regionCount(r, built) === r.lessons.length;
      $("spellTip").textContent =
        (fresh ? "+24 " + materials[specialties[r.index]] + " blocks. " : "") +
        (done
          ? "You earned the " + r.name + " badge!"
          : "Finish your " + r.project.toLowerCase() + " for the badge.");
      if (!done)
        $("stones").append(
          button("buildAction", "Build · " + r.project, () => startProject(r)),
        );
      advance("World map", () => {
        leaveActivity();
        menu("words", "map");
      });
      play(sentenceId(r));
      celebrate();
      flourish();
    },
  );
  if (!sound) $("spellTip").textContent = say + " · Start on the right.";
}
function practice() {
  if (!completed.size) return;
  const learned = shuffle(lessons.filter((l) => completed.has(l.id)));
  learned.sort((a, b) => Number(practiceDue.has(b.id)) - Number(practiceDue.has(a.id)));
  practiceRun = {
    queue: Array.from({ length: 5 }, (_, i) => ({
      l: learned[i % learned.length],
      kind: ["hear", "match", "gap", "hear", "match"][i],
    })),
    at: 0,
    score: 0,
    missed: false,
  };
  const { kind, l } = practiceRun.queue[0];
  activity(kind, l);
}
function finishRound(l) {
  const run = practiceRun;
  if (run.missed) practiceDue.add(l.id);
  else {
    run.score++;
    practiceDue.delete(l.id);
  }
  run.missed = false;
  run.at++;
  save();
  if (run.at < run.queue.length) {
    const next = run.queue[run.at];
    tone(580 + 20 * run.at);
    activity(next.kind, next.l);
    return;
  }
  panel("reviewWon", "Practice complete!", null);
  $("clue").append(stars(run.score, run.queue.length));
  $("guide").textContent = run.score + " of " + run.queue.length + " on the first try";
  $("spellTip").textContent =
    run.score === 5
      ? "Every answer right!"
      : "You finished all five. Tricky words come back for practice.";
  $("stones").append(button("buildAction", "Play again", practice));
  advance("Keep exploring", leaveActivity);
  flourish();
  celebrate();
}
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pop = element("div", "celebration");
  pop.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 34; i++) {
    const c = element("i");
    c.style.cssText =
      "--x:" +
      Math.floor(Math.random() * 100) +
      "%;--delay:" +
      Math.random() * 0.5 +
      "s;--spin:" +
      Math.floor(Math.random() * 420) +
      "deg";
    pop.append(c);
  }
  document.body.append(pop);
  setTimeout(() => pop.remove(), 2250);
}
