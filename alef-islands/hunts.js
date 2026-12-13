// Optional reading challenge. The clues have pictures but the signs do not.
// The player chooses when to reveal a direction. There is no clock or penalty.
let hunt = null;
const huntLength = 3;
function huntCard(r) {
  const played = hunts.has(r.id),
    ready = regionCount(r) >= huntLength;
  const card = element("div", "practiceIntro huntIntro");
  const words = element("div");
  words.append(
    element("h3", "", r.name + " · Sign hunt"),
    element(
      "p",
      "",
      !ready
        ? "Learn three words here to unlock a sign hunt."
        : played
          ? "Flag earned! Try another set of signs."
          : "Find three signs by sound and picture to earn a gold flag.",
    ),
  );
  const launch = button(
    "primary",
    played ? "Again" : "Hunt",
    bookAction(() => startHunt(r)),
  );
  launch.disabled = !ready;
  card.append(picture("flag"), words, launch);
  return card;
}
function startHunt(r) {
  const learned = r.lessons.filter((l) => completed.has(l.id));
  if (learned.length < huntLength) return;
  releaseControls();
  stopVoice();
  stopFlying();
  practiceRun = question = null;
  hunt = { r, queue: shuffle(learned).slice(0, huntLength), at: 0, hint: false };
  const [x, z] = r.center;
  if (r.index) moveToClear(x + 3, z + 8);
  else moveToClear(0, 10);
  camera.lookAt(x + 0.5, height(x, z) + 2, z + 0.5);
  ignore = -1;
  nextClue();
}
function nextClue() {
  const l = hunt.queue[hunt.at];
  hunt.hint = false;
  level = l.number;
  setScreen("walk");
  play(l.id);
}
function renderHunt() {
  const l = hunt.queue[hunt.at];
  $("quest").textContent = "SIGN HUNT · " + (hunt.at + 1) + " / " + hunt.queue.length;
  const title = element("span", "huntGoal", l.name);
  const distance = element("span");
  distance.id = "distance";
  distance.hidden = !hunt.hint;
  const arrow = element("span", "", "↑");
  arrow.id = "bearing";
  arrow.hidden = !hunt.hint;
  $("heading").replaceChildren(picture(l.id), title, distance, arrow);
  $("tally").textContent = completed.size + " / " + totalWords;
  $("route").hidden = true;
  $("journeyTip").hidden = true;
  $("huntBar").hidden = false;
  $("helpHunt").replaceChildren(...(hunt.hint ? [fa(l.word), l.read] : ["Hint"]));
  $("journal").title = "Adventure book (Q)";
}
function hintHunt() {
  if (!hunt) return;
  hunt.hint = !hunt.hint;
  renderHunt();
}
function stopHunt() {
  if (!hunt) return;
  hunt = null;
  $("huntBar").hidden = true;
  for (const i of nearbySigns) signs[i].userData.seal.visible = true;
}
function hitSign(i) {
  if (!hunt) return beginWord(i);
  ignore = i;
  const l = lessons[i],
    goal = hunt.queue[hunt.at];
  if (goal !== l) {
    play(l.id);
    toast("That’s " + l.name.toLowerCase() + ". Find " + goal.name.toLowerCase() + ".");
    return;
  }
  const { r, queue } = hunt;
  if (++hunt.at < queue.length) {
    toast(
      "Found " +
        l.name.toLowerCase() +
        "! Now find " +
        queue[hunt.at].name.toLowerCase() +
        ".",
    );
    tone(740);
    nextClue();
    return;
  }
  releaseControls();
  stopHunt();
  const first = !hunts.has(r.id);
  let raised = false;
  if (first) {
    hunts.add(r.id);
    const [a, c] = r.plot,
      x = a - 4,
      z = c + 4,
      y = height(x, z);
    const flag = [];
    for (let k = 0; k < 6; k++) flag.push([x, y + k, z, k === 5 ? GOLD : LOG]);
    for (let d = 1; d <= 3; d++)
      for (let k = 3; k <= 4; k++)
        flag.push([x + d, y + k, z, d === 2 ? specialties[r.index] : GOLD]);
    // Only raise a whole flag in open space. Keep existing work intact.
    if (flag.every(([x, y, z]) => cell(x, y, z) === AIR && !edits.has([x, y, z].join()))) {
      changeMany(flag);
      plantCenter = "";
      raised = true;
    } else stock[GOLD] += 6;
    inventory();
    save();
  }
  panel("huntWon", "Sign hunt complete!", l.id);
  meter("steps", queue.length, queue.length, false);
  $("clue").append(picture("flag"));
  $("guide").textContent = queue.length + " signs found in " + r.name + "!";
  $("spellTip").textContent = first
    ? raised
      ? "You raised a gold flag by the building plot!"
      : "You earned 6 gold blocks. Your own blocks stayed put."
    : "All three clues solved!";
  for (const found of queue) {
    const item = button("huntWord", null, () => play(found.id, true));
    item.append(picture(found.id), fa(found.word));
    $("stones").append(item);
  }
  $("stones").append(button("buildAction", "Hunt again", () => startHunt(r)));
  advance("Keep exploring", leaveActivity);
  flourish();
  celebrate();
  play(l.id);
}
$("helpHunt").onclick = hintHunt;
$("leaveHunt").onclick = () => {
  stopHunt();
  releaseControls();
  stopVoice();
  setScreen("walk");
  toast("Back to exploring.");
};
