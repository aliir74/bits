// Learn a letter in isolation, then recognize it in a connected word.
const groupSize = 4;
const letterGroup = (id) =>
  Math.floor(alphabet.findIndex(([key]) => key === family(id)) / groupSize);
function startLetters(id) {
  releaseControls();
  stopVoice();
  practiceRun = null;
  const set = letterGroup(id);
  const group = alphabet.slice(groupSize * set, groupSize * (set + 1));
  const earnedBefore = letterWins.size;
  function turn(n, findWord) {
    const [key, glyph, name, tip] = group[n];
    const part = 2 * n + Number(findWord);
    bookLetter = key;
    panel(
      findWord ? "letterWord" : "letterSound",
      "Letter set " + (set + 1) + " · " + (part + 1) + " / " + 2 * group.length,
      key,
    );
    meter("steps", 2 * group.length, part);
    if (!findWord) {
      $("repeat").hidden = true;
      const replay = button("listenBig", null, () => play(key, true));
      replay.setAttribute("aria-label", "Hear " + name);
      replay.append(sprite("listen"));
      $("clue").append(replay);
      $("guide").textContent = "Find " + name;
      $("spellTip").textContent = tip;
      ask(
        shuffle(group.map(([k]) => k)),
        key,
        "Look for " + glyph + ".",
        (b, k) => b.append(fa(letters[k][0])),
        () => {
          tone(620, 0.12);
          turn(n, true);
        },
      );
      play(key);
      return;
    }
    const contains = (l) => l.parts.includes(key);
    const choices = shuffle(lessons.filter(contains));
    const correct = choices.find((l) => completed.has(l.id)) ?? choices[0];
    const other = shuffle(
      lessons.filter((l) => !l.parts.some((k) => family(k) === key)),
    ).slice(0, 2);
    $("practice").append(fa(glyph, "wordBig"));
    $("guide").textContent = "Which word has " + name + "?";
    $("spellTip").textContent = "Look closely. Letters can change shape when they join.";
    $("stones").className = "wordChoices letterHunt";
    ask(
      shuffle([correct, ...other]),
      correct,
      "Look inside " + correct.word + " (" + correct.name.toLowerCase() + ").",
      (b, l) => {
        b.append(fa(l.word), picture(l.id));
      },
      () => {
        letterWins.add(key);
        save();
        if (n + 1 < group.length) {
          tone(760);
          turn(n + 1, false);
        } else finishSet();
      },
    );
  }
  function finishSet() {
    const gained = letterWins.size - earnedBefore;
    panel(
      "lettersWon",
      letterWins.size === alphabet.length ? "Alphabet complete!" : "Letter set complete!",
      null,
    );
    meter("steps", group.length, group.length, false);
    $("clue").append(stars(group.length, group.length));
    $("guide").textContent = letterWins.size + " / " + alphabet.length + " letter stars";
    $("spellTip").textContent = gained
      ? "Tap a letter to hear it again."
      : "You practiced all four. Try a new set!";
    $("stones").dir = "rtl";
    group.forEach(([id, ch, name]) => {
      const b = button("letterKey", null, () => play(id, true));
      b.append(fa(ch), element("span", "", name));
      $("stones").append(b);
    });
    const after = [
      ...alphabet.slice((set + 1) * groupSize),
      ...alphabet.slice(0, (set + 1) * groupSize),
    ];
    const next = after.find(([id]) => !letterWins.has(id));
    if (next)
      $("stones").append(
        button("buildAction", "Next four letters →", () => startLetters(next[0])),
      );
    advance("Letter book", () => {
      leaveActivity();
      menu("words", "letters");
    });
    flourish();
    celebrate();
  }
  turn(0, false);
}
