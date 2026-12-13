// A building grows in six passes. A learned word pays for one pass, once.
// Generated blocks go through the same saved voxel edits as hand-placed blocks.
function blueprint(r) {
  const [ox, oz] = r.plot,
    base = height(ox, oz),
    tile = specialties[r.index];
  const cells = new Map();
  function put(stage, x, y, z, type) {
    const block = [ox + x, base + y, oz + z, type];
    cells.set(block.slice(0, 3).join(), { stage, block });
  }
  function slab(stage, y, w, d, type, rim = false) {
    for (let x = -w; x <= w; x++)
      for (let z = -d; z <= d; z++)
        if (!rim || Math.abs(x) === w || Math.abs(z) === d) put(stage, x, y, z, type);
  }
  function pillars(stage, low, high, w, d, type) {
    for (let x of [-w, w])
      for (let z of [-d, d]) for (let y = low; y <= high; y++) put(stage, x, y, z, type);
  }
  function walls(stage, y, w, d, type, windows = false) {
    for (let x = -w; x <= w; x++)
      for (let z = -d; z <= d; z++) {
        const front = z === d;
        if ((Math.abs(x) !== w && Math.abs(z) !== d) || (front && !x)) continue;
        const corner = Math.abs(x) === w && Math.abs(z) === d;
        put(
          stage,
          x,
          y,
          z,
          corner
            ? LOG
            : windows && ((Math.abs(x) === 1 && Math.abs(z) === d) || !z)
              ? LIGHT
              : type,
        );
      }
  }
  function gable(stage, y, w, d, type) {
    for (let x = -w; x <= w; x++)
      for (let z = -d; z <= d; z++) put(stage, x, y + w - Math.abs(x), z, type);
  }
  if (r.id === "valley" || r.id === "school") {
    const library = r.id === "school";
    slab(0, 0, 3, 2, STONE);
    put(0, 0, 0, 3, PLANK);
    walls(1, 1, 3, 2, library ? MARBLE : PLANK);
    walls(2, 2, 3, 2, library ? MARBLE : PLANK, true);
    walls(3, 3, 3, 2, library ? LAPIS : TURQUOISE);
    put(3, 0, 3, 2, GOLD);
    for (let i = -2; i <= 2; i++)
      for (let y = 4; y <= 6 - Math.abs(i); y++)
        for (const z of [-2, 2]) put(3, i, y, z, library ? MARBLE : PLANK);
    gable(4, 3, 4, 3, library ? LAPIS : ROOF);
    if (library) {
      pillars(5, 1, 3, 2, 3, MARBLE);
      put(5, 0, 5, 3, LIGHT);
      for (let x = -2; x <= 2; x++)
        for (let y = 1; y <= 2; y++) put(5, x, y, -1, specialties[(x + 2 + y * 3) % 10]);
    } else {
      for (let y = 4; y < 8; y++) put(5, 2, y, -1, BRICK);
      put(5, 2, 8, -1, STONE);
      put(5, 0, 3, 3, LIGHT);
    }
  } else if (r.id === "woods") {
    slab(0, 0, 2, 2, MOSS, true);
    for (let y = 0; y < 4; y++) put(0, 0, y, 0, LOG);
    pillars(1, 0, 3, 2, 2, LOG);
    slab(1, 3, 3, 3, PLANK);
    walls(2, 4, 2, 2, MOSS);
    walls(3, 5, 2, 2, PLANK, true);
    slab(4, 6, 3, 3, LEAF);
    slab(4, 7, 2, 2, LEAF);
    slab(4, 8, 1, 1, MOSS);
    for (let k = 0; k < 4; k++) put(5, k - 3, k, 4, PLANK);
    for (let x of [-3, 3]) put(5, x, 4, 3, LIGHT);
    put(5, 0, 9, 0, LIGHT);
  } else if (["bay", "town", "peaks"].includes(r.id)) {
    const clock = r.id === "town",
      dome = r.id === "peaks";
    slab(0, 0, 3, 3, STONE);
    slab(0, 1, 2, 2, tile, true);
    slab(1, 2, 2, 2, MARBLE, true);
    slab(1, 3, 2, 2, clock ? BRICK : MARBLE, true);
    slab(2, 4, 2, 2, tile, true);
    slab(2, 5, 2, 2, tile, true);
    slab(3, 6, 2, 2, MARBLE, true);
    if (clock) {
      for (let x = -1; x <= 1; x++) for (let y = 4; y <= 6; y++) put(3, x, y, 2, MARBLE);
      put(3, 0, 5, 3, LOG);
      put(3, 0, 6, 3, LOG);
      put(3, 1, 5, 3, LOG);
    } else pillars(3, 3, 6, 1, 1, LIGHT);
    slab(4, 7, 3, 3, dome ? LAPIS : PLANK);
    if (dome) {
      slab(5, 8, 2, 2, ICE);
      slab(5, 9, 1, 1, LAPIS);
      put(5, 0, 10, 0, LIGHT);
      for (let k = 0; k <= 3; k++)
        put(5, 1, 9 + Math.floor(k / 2), k, k === 3 ? GOLD : COPPER);
    } else {
      slab(5, 8, 1, 1, LIGHT, true);
      slab(5, 9, 2, 2, clock ? COPPER : ROOF);
      slab(5, 10, 1, 1, tile);
      put(5, 0, 11, 0, GOLD);
    }
  } else if (r.id === "orchard" || r.id === "market") {
    const exotic = r.id === "market";
    slab(0, 0, 3, 2, exotic ? MARBLE : PLANK);
    pillars(1, 1, 4, 3, 2, LOG);
    for (let x = -2; x <= 2; x++) put(2, x, 1, 2, tile);
    for (let x = -3; x <= 3; x++)
      for (let z = -3; z <= 3; z++)
        put(3, x, 5 + (exotic && Math.abs(x) < 2 ? 1 : 0), z, x % 2 === 0 ? MARBLE : tile);
    if (exotic) {
      slab(4, 7, 1, 1, LAPIS);
      put(4, 0, 8, 0, GOLD);
    } else for (let x = -3; x <= 3; x++) put(4, x, 4, 3, x % 2 === 0 ? MARBLE : ROOF);
    for (const x of [-2, 2]) {
      put(5, x, 4, 2, LIGHT);
      put(5, x, 2, 2, GOLD);
    }
    for (let x = -1; x <= 1; x++)
      put(5, x, 2, 2, exotic ? TURQUOISE : [JADE, CORAL, GOLD][x + 1]);
  } else if (r.id === "oasis") {
    slab(0, 0, 3, 3, MARBLE);
    slab(1, 1, 3, 3, JADE, true);
    slab(2, 1, 2, 2, TURQUOISE);
    for (let y = 1; y <= 3; y++) put(3, 0, y, 0, MARBLE);
    slab(4, 4, 1, 1, JADE);
    put(4, 0, 5, 0, LIGHT);
    for (let d of [-2, 2])
      for (let y = 2; y <= 4; y++) {
        put(5, d, y, 0, ICE);
        put(5, 0, y, d, ICE);
      }
    pillars(5, 2, 2, 3, 3, GOLD);
  } else {
    for (let sign of [-1, 1]) {
      for (let y = 0; y < 7; y++)
        for (let x = 1; x <= 3; x++)
          for (let z = -1; z <= 1; z++)
            put(
              Math.floor(y / 2),
              sign * x,
              y,
              z,
              y === 5 ? tile : y === 3 && x === 2 && z === 1 ? LIGHT : STONE,
            );
      for (let x = 1; x <= 3; x++) put(4, sign * x, 7, 0, AMETHYST);
      put(4, sign * 2, 8, 0, GOLD);
      put(5, sign * 2, 9, 0, ROOF);
    }
    for (let y = 4; y < 7; y++)
      for (let z = -1; z <= 1; z++) put(3, 0, y, z, y === 4 ? GOLD : MARBLE);
    put(5, 0, 6, 2, LIGHT);
  }
  const stages = Array.from({ length: r.lessons.length }, () => []);
  for (const { stage, block } of cells.values()) stages[stage].push(block);
  return stages;
}

const buildCamera = new T.PerspectiveCamera(55, 1, 0.08, 130);
const ghostMaterial = new T.MeshBasicMaterial({
  color: 0x8fffea,
  transparent: true,
  depthWrite: false,
  opacity: 0.47,
});
const blueprintGhost = new T.InstancedMesh(cube, ghostMaterial, 180);
blueprintGhost.visible = false;
blueprintGhost.frustumCulled = false;
scene.add(blueprintGhost);
let project = null;
function projectFrame(time) {
  const { region: r, base, top } = project;
  const [x, z] = r.plot;
  const angle =
    (r.id === "orchard" ? 0.22 : 0.48) +
    (gentleMotion.matches ? 0 : Math.sin(time * 0.29) * 0.073);
  const ratio = innerWidth / innerHeight;
  const range = Math.max(15.1, top * 1.58, 12 / Math.max(0.36, ratio));
  buildCamera.aspect = ratio;
  buildCamera.updateProjectionMatrix();
  const pivot = base + Math.max(1.7, top * 0.46);
  buildCamera.position.set(
    x + 0.5 + Math.sin(angle) * range,
    pivot + range * 0.54,
    z + 0.5 + Math.cos(angle) * range,
  );
  buildCamera.lookAt(x + 0.5, pivot - range * (innerHeight < 510 ? 0.14 : 0.105), z + 0.5);
  ghostMaterial.opacity = gentleMotion.matches ? 0.42 : 0.37 + 0.12 * Math.cos(time * 3);
  return buildCamera;
}
function startProject(r, requested) {
  const paid = r.lessons.filter((l) => completed.has(l.id) && !built.has(l.id));
  if (!paid.length && !regionCount(r, built)) return;
  releaseControls();
  stopVoice();
  stopFlying();
  const [x, z] = r.plot;
  moveToClear(x, z + 8);
  const plan = blueprint(r);
  const base = height(x, z);
  project = {
    region: r,
    base,
    plan,
    top: Math.max(...plan.flat().map((cell) => cell[1])) - base + 1,
  };
  setScreen("build");
  projectStep(paid.includes(requested) ? requested : paid[0], true);
}
function projectStep(l, visiting = false) {
  const { region: r, plan } = project,
    used = regionCount(r, built),
    total = r.lessons.length;
  const options = $("buildOptions");
  options.replaceChildren();
  $("buildHUD").scrollTop = 0;
  $("planFeedback").textContent = "";
  $("planTitle").textContent = r.project + " · " + used + " / " + total;
  meter("layerMeter", total, used);
  blueprintGhost.visible = !!l;
  if (!l) {
    $("planTask").textContent =
      used === total
        ? sentences.has(r.id)
          ? badges() === regions.length
            ? "Island champion! All 10 badges!"
            : "Badge earned!"
          : "Building complete!"
        : visiting
          ? "Learn a word to build the next piece."
          : "Piece built!";
    if (used === total && !sentences.has(r.id)) {
      options.append(
        button("primary", "Try the sentence", () => {
          closeProject();
          startSentence(r);
        }),
      );
    } else
      options.append(
        button("primary", completed.size === totalWords ? "Open map" : "Next word →", () => {
          closeProject();
          if (completed.size === totalWords) menu("words", "map");
          else nextAdventure();
        }),
      );
    options.append(button("secondary", "Explore here", leaveProject));
    return;
  }
  const cells = plan[used].filter(
    ([x, y, z]) => !edits.has([x, y, z].join()) && cell(x, y, z) === AIR,
  );
  cells.forEach(([x, y, z], i) =>
    blueprintGhost.setMatrixAt(
      i,
      new T.Matrix4().makeScale(0.97, 0.97, 0.97).setPosition(x + 0.5, y + 0.5, z + 0.5),
    ),
  );
  blueprintGhost.count = cells.length;
  blueprintGhost.instanceMatrix.needsUpdate = true;
  $("planTask").textContent = "Choose “" + l.name + "” to build";
  play(l.id);
  options.append(soundButton(l.id, l.name));
  const tiles = alternatives(l, 3);
  for (const item of tiles) {
    const b = button("wordBrick", null, () => {
      if (!project || built.has(l.id)) return;
      if (item !== l) {
        b.disabled = true;
        $("planFeedback").replaceChildren("Find ", fa(l.word), " · " + l.read);
        tone(210, 0.15, "triangle");
        return;
      }
      level = l.number;
      built.add(l.id);
      blueprintGhost.visible = false;
      changeMany(cells);
      plantCenter = "";
      save();
      flourish();
      celebrate();
      const next = r.lessons.find((v) => completed.has(v.id) && !built.has(v.id));
      projectStep(next);
      if (cells.length < plan[used].length)
        $("planFeedback").textContent = "Your own block changes were kept.";
      else if (next) $("planFeedback").textContent = "Great! Another piece is ready.";
      else if (used + 1 < total)
        $("planFeedback").textContent = "Learn another word here for the next piece.";
    });
    b.append(fa(item.word));
    options.append(b);
  }
}
function closeProject() {
  blueprintGhost.visible = false;
  project = null;
  stopVoice();
  index = 0;
  setScreen("walk");
}
function leaveProject() {
  if (!project) return;
  const [x, z] = project.region.plot;
  closeProject();
  ignore = level;
  camera.lookAt(x + 0.5, height(x, z) + 2, z + 0.5);
}
$("leaveBuild").onclick = leaveProject;
