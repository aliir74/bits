// Follow real actions in the player's world, including signs found out of order.
const tutorial = (() => {
  const key = "alef.tutorial.v1";
  const touch = matchMedia("(pointer: coarse), (max-width: 850px)");
  const tasks = [
    [
      "look",
      "Look down",
      "Move your mouse down to aim the + at the ground. Look for a square outline.",
      "Swipe down to aim the + at the ground. Look for a square outline.",
    ],
    [
      "place",
      "Place a block",
      "Left-click to place the block in your hand on the outlined square. Press 1–9 to switch blocks.",
      "Tap Place to build on the outlined ground. Pick a block from the bottom row.",
    ],
    [
      "mine",
      "Pick it back up",
      "Aim at your new block and right-click to mine it. On a trackpad, click with two fingers.",
      "Point the + at your new block and tap Mine.",
    ],
    [
      "walk",
      "Walk to the word",
      "Hold W to reach the golden sign. Move sideways with A and D, back up with S, and jump with Space.",
      "Hold ▲ to reach the golden sign. Use the other arrows to steer and Jump to hop.",
    ],
    [
      "word",
      "Learn a word",
      "Walk up to a golden sign. Listen to the word, pick its letters from right to left and match the picture.",
    ],
    [
      "craft",
      "Open Crafting",
      "Press E to craft with your supplies. Choose Free Build if you want unlimited blocks.",
      "Tap the workbench beside your blocks to craft or switch to Free Build.",
    ],
  ];
  const finished = new Set();
  let current = null,
    active = false,
    placed;
  const progress = $("progress");
  progress.replaceChildren(...tasks.map(() => document.createElement("span")));
  function close(done) {
    active = false;
    $("tour").hidden = true;
    $("spellTip").hidden = true;
    $("lesson").classList.remove("guided");
    $("inventory").classList.remove("highlight");
    $("craft").classList.remove("highlight");
    try {
      localStorage.setItem(key, "true");
    } catch {}
    if (!done) toast("Open ? to replay the tutorial.");
  }
  function render() {
    if (!active) return;
    const next = tasks.find(([id]) => !finished.has(id));
    if (!next) {
      close(true);
      $("description").textContent = freeBuild
        ? "Tutorial complete! Build freely or choose Gather to make blocks."
        : "Tutorial complete! Choose Make to craft a block. Learn more words to unlock recipes.";
      return;
    }
    const [id, title, desktop, mobile] = next;
    current = id;
    $("tour").hidden = phase !== "walk";
    $("step").textContent =
      "TUTORIAL  " + (finished.size + 1) + " / " + tasks.length;
    $("task").textContent = title;
    $("tip").textContent = touch.matches && mobile ? mobile : desktop;
    $("inventory").classList.toggle("highlight", id === "place");
    $("craft").classList.toggle("highlight", id === "craft");
    $("spellTip").hidden = false;
    $("lesson").classList.add("guided");
    tasks.forEach(([name], i) =>
      progress.children[i].classList.toggle("done", finished.has(name)),
    );
  }
  function start() {
    finished.clear();
    placed = null;
    active = true;
    if (freeBuild || stock[BRICK]) select(BRICK);
    else if (!stock[selected])
      select(slots.find((type) => stock[type]) ?? PLANK);
    render();
  }
  function update(hit) {
    if (!active || $("menu").open) return;
    if (phase !== "walk") {
      if (phase === "won" && !finished.has("word")) {
        finished.add("word");
        render();
      }
      if (!finished.has("walk")) {
        finished.add("walk");
        render();
      }
      return;
    }
    if ($("tour").hidden) render();
    if (
      current === "look" &&
      hit &&
      hit.normal.y === 1 &&
      camera.rotation.x < -0.15
    ) {
      finished.add("look");
      render();
    }
  }
  function edited(action, x, y, z) {
    if (!active) return;
    const id = [x, y, z].join();
    if (action === "place" && !finished.has("mine")) {
      placed = id;
      finished.add("look");
      finished.add("place");
      render();
    } else if (action === "mine" && id === placed && !finished.has("mine")) {
      finished.add("mine");
      render();
      if (current === "walk" || current === "word")
        camera.lookAt(signs[level].position);
    }
  }
  function crafting() {
    if (!active || current !== "craft") return;
    finished.add("craft");
    render();
  }
  $("skip").onclick = () => close(false);
  $("restart").onclick = () => {
    $("menu").close();
    home();
    start();
  };
  touch.addEventListener("change", render);
  function init() {
    if (!read(key, false)) start();
  }
  return { init, update, edited, crafting };
})();
