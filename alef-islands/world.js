const keys = new Set(),
  signs = [],
  solid = [],
  ray = new T.Raycaster();
const eyeHeight = 1.65;
let ignore = -1,
  velocity = 0,
  standing = true,
  drag,
  repeatedAction,
  aimed,
  swing = 0;
function box(x, y, z, w, h, d, color, parent = scene) {
  const obj = new T.Mesh(cube, new T.MeshLambertMaterial({ color }));
  obj.scale.set(w, h, d);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
// A wooden hub carries the turning sails. Removing its block stops the mill.
const sails = new T.Group();
sails.position.set(mill.x + 0.5, mill.y + 7.5, mill.z + 4.22);
scene.add(sails);
for (let n = 0; n < 4; n++) {
  const blade = new T.Group();
  blade.rotation.z = (n * Math.PI) / 2;
  sails.add(blade);
  box(0, 2.38, 0, 0.28, 4.9, 0.23, 0x643827, blade);
  box(0.68, 2.93, -0.04, 1.14, 3.3, 0.16, 0xffefc8, blade);
  box(0.68, 4.36, 0.01, 1.14, 0.46, 0.21, 0xbf4831, blade);
  box(0.68, 1.66, 0.01, 1.14, 0.21, 0.21, 0xd9aa60, blade);
  for (let k = 0; k < 3; k++)
    box(0.68, 2.1 + k * 0.74, 0.06, 1.14, 0.085, 0.13, 0xe6ca8b, blade);
}
box(0, 0, 0.09, 1.09, 1.09, 0.69, 0x69331e, sails);
box(0, 0, 0.49, 0.72, 0.72, 0.2, 0xffc23f, sails);
const gentleMotion = matchMedia("(prefers-reduced-motion: reduce)");
const bounds = (obj) => new T.Box3().setFromObject(obj);
const signFace = new T.PlaneGeometry(2.5, 1.47);
const signPosts = new T.Group();
scene.add(signPosts);
function repaintSign(i) {
  const l = lessons[i],
    panel = signs[i],
    { g, map } = panel.userData,
    done = completed.has(l.id);
  g.fillStyle = done ? "#18715e" : "#b47730";
  g.fillRect(0, 0, 512, 300);
  g.fillStyle = done ? "#bdedbc" : "#ffda89";
  g.fillRect(8, 8, 496, 284);
  g.fillStyle = done ? "#e0ffd3" : "#ffedb3";
  g.fillRect(14, 14, 484, 264);
  g.fillStyle = done ? "#277d5c" : "#925525";
  for (const x of [21, 467]) for (const y of [21, 255]) g.fillRect(x, y, 23, 23);
  g.direction = "rtl";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = done ? "#184b40" : "#422621";
  let size = 156;
  do {
    g.font = "900 " + size + "px Vazirmatn,Tahoma,sans-serif";
    size -= 5;
  } while (g.measureText(l.word).width > 414 && size > 55);
  const m = g.measureText(l.word);
  g.fillText(l.word, 256, 145 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  map.needsUpdate = true;
}
lessons.forEach((lesson, i) => {
  const [x, z] = lesson.coords,
    y = height(x, z);
  const panel = box(x + 0.5, y + 1.8, z + 0.5, 2.65, 1.6, 0.22, 0x764522, signPosts);
  const post = box(x + 0.5, y + 0.5, z + 0.5, 0.32, 1, 0.32, 0x764522, signPosts);
  const g = surface(512, 300),
    map = mapFor(g.canvas),
    mat = new T.MeshBasicMaterial({ map });
  const [cx, cz] = regions[lesson.area].center;
  const flip = lesson.area > 0 && Math.abs(x - cx) > Math.abs(z - cz);
  if (flip) panel.rotation.y = Math.PI / 2;
  const parts = [panel, post];
  for (const side of [-1, 1]) {
    const face = new T.Mesh(signFace, mat);
    face.position.copy(panel.position);
    face.position[flip ? "x" : "z"] += side * 0.117;
    face.rotation.y = (flip ? Math.PI / 2 : 0) + (side < 0 ? Math.PI : 0);
    signPosts.add(face);
    parts.push(face);
  }
  const seal = new T.Sprite(
    new T.SpriteMaterial({
      map: mapFor(picture(lesson.id)),
      transparent: true,
      alphaTest: 0.4,
    }),
  );
  seal.position.copy(panel.position);
  seal.position.y += 1.47;
  seal.scale.setScalar(1.04);
  signPosts.add(seal);
  panel.userData = { g, map, parts, seal };
  solid.push(panel, post);
  signs.push(panel);
  repaintSign(i);
});
document.fonts
  ?.load("900 120px Vazirmatn", "آب")
  .then(() => lessons.forEach((l, i) => repaintSign(i)))
  .catch(() => {});
const signBoxes = solid.map(bounds);
const nearbySigns = new Set();
function refreshSigns() {
  nearbySigns.clear();
  signs.forEach((s, i) => {
    const shown = s.position.distanceToSquared(pos) < 49 * 49;
    for (const part of s.userData.parts) part.visible = shown;
    s.userData.seal.visible = shown;
    if (shown) nearbySigns.add(i);
  });
}
const marker = new T.Mesh(
  new T.OctahedronGeometry(0.2),
  new T.MeshBasicMaterial({ color: 0xffd352 }),
);
scene.add(marker);
function moveToClear(x, z) {
  const offsets = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
  ];
  let best = -Infinity,
    dest;
  for (const [dx, dz] of offsets) {
    const a = x + dx,
      b = z + dz,
      y = surfaceY(a, b);
    const score =
      -Math.abs(y - height(a, b)) * 6 - Math.abs(dx) - Math.abs(dz) - (y < 0 ? 30 : 0);
    if (
      score > best &&
      !locations.some(([sx, sz]) => Math.abs(sx - a) < 2 && Math.abs(sz - b) < 2)
    ) {
      best = score;
      dest = [a + 0.5, y + eyeHeight, b + 0.5];
    }
  }
  if (!dest) dest = [0.5, surfaceY(0, 10) + eyeHeight, 10.5];
  pos.set(...dest);
  velocity = 0;
  standing = true;
  refreshSigns();
}
function travelNear(i) {
  stopFlying();
  moveToClear(...approach(lessons[i]));
}
function navigate(i, travel = false) {
  stopHunt();
  if (project) closeProject();
  releaseControls();
  stopVoice();
  if (travel) travelNear(i);
  ignore = signs.findIndex((s) => s.position.distanceTo(pos) < 3.5);
  if (ignore === i) ignore = -1;
  level = i;
  index = 0;
  practiceRun = null;
  question = null;
  setScreen("walk");
  camera.lookAt(signs[i].position);
  camera.rotation.x = T.MathUtils.clamp(camera.rotation.x, -0.45, 0.35);
  save();
}
function home() {
  stopFlying();
  moveToClear(0, 10);
  navigate(0);
  camera.rotation.x = -0.077;
}
$("home").onclick = home;
function updateSigns(time) {
  const goal = signs[level].position;
  const bearing = Math.atan2(goal.x - pos.x, pos.z - goal.z) + camera.rotation.y;
  $("bearing").style.transform = "rotate(" + bearing + "rad)";
  const distance = Math.round(goal.distanceTo(pos)) + " m";
  if ($("distance").textContent !== distance) $("distance").textContent = distance;
  marker.position.copy(goal);
  marker.position.y += 2.39 + 0.09 * Math.sin(time * 3);
  marker.rotation.y = time;
  marker.visible =
    (!hunt || hunt.hint) && phase === "walk" && goal.distanceToSquared(pos) < 49 * 49;
  if (ignore >= 0 && signs[ignore].position.distanceTo(pos) > 3.8) ignore = -1;
  for (const i of nearbySigns) {
    const s = signs[i],
      d = s.position.distanceToSquared(pos);
    s.userData.seal.visible = !hunt;
    s.userData.seal.position.y = s.position.y + 1.49 + 0.085 * Math.sin(time * 2 + i);
    if (d < 9 && ignore !== i && phase === "walk") {
      hitSign(i);
      break;
    }
  }
}

function body(footClearance = 1e-6) {
  return new T.Box3(
    new T.Vector3(pos.x - 0.28, pos.y - eyeHeight + footClearance, pos.z - 0.28),
    new T.Vector3(pos.x + 0.28, pos.y + 0.15, pos.z + 0.28),
  );
}
function unit(x, y, z) {
  return new T.Box3(new T.Vector3(x, y, z), new T.Vector3(x + 1, y + 1, z + 1));
}
function stopFlying() {
  flying = false;
  $("fly").textContent = "Fly";
  $("jump").textContent = "Jump";
  $("lower").hidden = true;
}
function toggleFlight() {
  if (!freeBuild) return;
  velocity = 0;
  if (flying) {
    stopFlying();
    toast("Walking");
    return;
  }
  flying = true;
  $("fly").textContent = "Land";
  $("jump").textContent = "Up";
  $("lower").hidden = false;
  toast(
    matchMedia("(pointer: coarse)").matches ? "Flying" : "Space to rise · Shift to descend",
  );
}
$("fly").onclick = toggleFlight;
function jump() {
  if (standing && !flying) {
    velocity = 7;
    standing = false;
  }
}
function movePlayer(dt) {
  if (!dt) return false;
  const yaw = camera.rotation.y;
  const dx = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
    dz = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
  const wet = cell(Math.floor(pos.x), Math.floor(pos.y - 1.6), Math.floor(pos.z)) === WATER;
  const speed =
    (dt * (wet ? 2.8 : keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7.2 : 4.7)) /
    Math.max(1, Math.hypot(dx, dz));
  const obstacles = signBoxes.filter((b) => b.distanceToPoint(pos) < 4);
  for (let x = Math.floor(pos.x) - 1; x <= Math.floor(pos.x) + 1; x++)
    for (let z = Math.floor(pos.z) - 1; z <= Math.floor(pos.z) + 1; z++)
      for (let y = Math.floor(pos.y) - 3; y <= Math.floor(pos.y) + 1; y++)
        if (isSolid(cell(x, y, z))) obstacles.push(unit(x, y, z));
  function moveHorizontal(axis, d) {
    if (!d) return false;
    const old = pos[axis];
    pos[axis] += d;
    const player = body();
    if (obstacles.some((box) => box.intersectsBox(player))) pos[axis] = old;
    return pos[axis] !== old;
  }
  const movedX = moveHorizontal("x", (dx * Math.cos(yaw) + dz * Math.sin(yaw)) * speed);
  const movedZ = moveHorizontal("z", (dz * Math.cos(yaw) - dx * Math.sin(yaw)) * speed);
  if (flying) {
    const climb =
      Number(keys.has("Space")) - Number(keys.has("ShiftLeft") || keys.has("ShiftRight"));
    velocity = pos.y > 55 && climb > 0 ? 0 : climb * 6;
  } else velocity = Math.max(-16, velocity - 18 * dt);
  pos.y += velocity * dt;
  // Test down to the soles so even a short frame keeps jump available.
  const player = body(0);
  const hits = obstacles.filter((box) => box.intersectsBox(player));
  standing = velocity <= 0 && hits.length > 0;
  if (hits.length) {
    pos.y = standing
      ? Math.max(...hits.map((box) => box.max.y)) + eyeHeight
      : Math.min(...hits.map((box) => box.min.y)) - 0.16;
    velocity = 0;
  }
  return movedX || movedZ;
}
// Traverse grid boundaries in order, stopping at the first reachable face.
function pick(u = 0, v = 0) {
  camera.updateMatrixWorld();
  ray.setFromCamera({ x: u, y: v }, camera);
  const direction = ray.ray.direction,
    cellPos = pos.clone().floor(),
    normal = new T.Vector3();
  const step = direction.clone(),
    delta = new T.Vector3(),
    distance = new T.Vector3();
  let reach = 6;
  for (const box of signBoxes) {
    if (box.distanceToPoint(pos) > reach) continue;
    const point = ray.ray.intersectBox(box, new T.Vector3());
    if (point) reach = Math.min(reach, point.distanceTo(pos));
  }
  for (const axis of ["x", "y", "z"]) {
    step[axis] = direction[axis] > 0 ? 1 : -1;
    delta[axis] = Math.abs(1 / direction[axis]);
    distance[axis] = direction[axis]
      ? (cellPos[axis] + Number(step[axis] > 0) - pos[axis]) / direction[axis]
      : Infinity;
  }
  while (true) {
    const axis =
      distance.x < distance.y
        ? distance.x < distance.z
          ? "x"
          : "z"
        : distance.y < distance.z
          ? "y"
          : "z";
    if (distance[axis] > reach) return null;
    cellPos[axis] += step[axis];
    distance[axis] += delta[axis];
    const { x, y, z } = cellPos,
      type = cell(x, y, z);
    if (type !== AIR) {
      normal.set(0, 0, 0);
      normal[axis] = -step[axis];
      return { x, y, z, normal, type };
    }
  }
}
const outline = new T.LineSegments(
  new T.EdgesGeometry(cube),
  new T.LineBasicMaterial({
    color: 0x261a14,
    transparent: true,
    opacity: 0.82,
  }),
);
outline.scale.setScalar(1.005);
scene.add(outline);
function loot(type) {
  if (type === DIRT) return GRASS;
  if (type === PATH || type === SNOW) return SAND;
  if (type === ROOF) return BRICK;
  return type;
}
function edit(hit, action) {
  if (phase !== "walk" || $("menu").open) return;
  if (!hit) return toast("Aim at a block within reach.");
  let { x, y, z, type, normal } = hit;
  if (action === "mine") {
    if (y <= bottom || type === WATER || (protectedCell(x, z) && y < height(x, z)))
      return toast("Try another block.");
    const resource = loot(type);
    if (!freeBuild) stock[resource]++;
    change(x, y, z, AIR);
    burst(x, y, z, type);
    tone(155, 0.12, "triangle");
    if (!freeBuild) toast("+1 " + materials[resource]);
  } else {
    if (!freeBuild && !stock[selected]) return toast("Gather more or open Crafting.");
    x += normal.x;
    y += normal.y;
    z += normal.z;
    const area = unit(x, y, z).expandByScalar(-0.001);
    if (
      y > maxHeight ||
      isSolid(cell(x, y, z)) ||
      area.intersectsBox(body()) ||
      signBoxes.some((box) => area.intersectsBox(box))
    )
      return toast("Choose an open spot.");
    change(x, y, z, selected);
    if (!freeBuild) stock[selected]--;
    tone(96, 0.14, "triangle");
  }
  plantCenter = "";
  swing = 1;
  inventory();
  save();
  tutorial.edited(action, x, y, z);
}
// Pointer lock needs a user gesture. The click that enters play never edits a block.
let mouseInput = matchMedia("(pointer: fine)").matches;
let lockPending = false;
let dragLook = !canvas.requestPointerLock;
let played = false;

function locked() {
  return document.pointerLockElement === canvas;
}
function updateMouseUI() {
  const captured = locked();
  const prompt = mouseInput && !captured && !dragLook && phase === "walk" && !$("menu").open;
  $("capture").hidden = !prompt;
  $("capture").disabled = lockPending;
  $("capture").textContent = played ? "Click to resume" : "Click to play";
  $("aim").hidden = prompt || phase !== "walk" || $("menu").open;
  $("lookHint").innerHTML = captured
    ? "<kbd>Esc</kbd> Release mouse"
    : dragLook
      ? "Drag to look"
      : "<kbd>F</kbd> Play";
  $("look").hidden = !canvas.requestPointerLock || phase !== "walk";
  canvas.classList.toggle("ready", prompt);
}
function releaseControls() {
  keys.clear();
  drag = repeatedAction = null;
  lockPending = false;
  if (locked()) document.exitPointerLock();
  else updateMouseUI();
}
function useDragLook() {
  if (!lockPending || locked()) return;
  lockPending = false;
  dragLook = true;
  updateMouseUI();
  toast("Mouse lock unavailable. Drag to look, or press F to retry.");
}
function mouseLook() {
  if (locked()) return releaseControls();
  if (phase !== "walk" || $("menu").open || lockPending) return;
  lockPending = true;
  updateMouseUI();
  try {
    if (!canvas.requestPointerLock) return useDragLook();
    canvas.requestPointerLock()?.catch(useDragLook);
  } catch {
    useDragLook();
  }
}
document.onpointerlockerror = useDragLook;
document.onpointerlockchange = () => {
  // A menu or focus change can cancel the request before the browser grants it.
  if (locked() && (!lockPending || phase !== "walk" || $("menu").open)) {
    releaseControls();
    return;
  }
  lockPending = false;
  drag = repeatedAction = null;
  if (locked()) {
    if (!played) toast("Press Esc to use the cursor.");
    played = true;
    dragLook = false;
  } else {
    keys.clear();
  }
  updateMouseUI();
};
// Hybrid devices can switch between a touch screen and a mouse during play.
document.addEventListener(
  "pointerdown",
  (e) => {
    const usingMouse = e.pointerType === "mouse";
    if (usingMouse !== mouseInput) {
      mouseInput = usingMouse;
      updateMouseUI();
    }
  },
  true,
);
$("menu").addEventListener("close", updateMouseUI);
$("look").onclick = mouseLook;
$("capture").onclick = mouseLook;
function look(yaw, pitch) {
  camera.rotation.set(T.MathUtils.clamp(pitch, -1.53, 1.53), yaw, 0, "YXZ");
}
document.addEventListener("mousemove", (e) => {
  if (locked() && phase === "walk" && !$("menu").open) {
    look(camera.rotation.y - e.movementX * 0.0025, camera.rotation.x - e.movementY * 0.0025);
  }
});
function underPointer(e) {
  return pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
}
canvas.onpointerdown = (e) => {
  if (phase !== "walk" || e.button < 0 || e.button > 2 || $("menu").open) return;
  const touch = e.pointerType === "touch" || e.pointerType === "pen";
  if (!touch && !locked() && !dragLook) {
    if (phase === "walk" && e.button === 0) mouseLook();
    return;
  }
  if (lockPending) return;
  if (touch || (dragLook && e.button === 0)) {
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: camera.rotation.y,
      pitch: camera.rotation.x,
      moved: false,
    };
    return;
  }
  const hit = locked() ? pick() : underPointer(e);
  if (e.button === 1) {
    e.preventDefault();
    if (hit && isSolid(hit.type)) select(loot(hit.type));
    return;
  }
  const action = e.button === 0 ? "place" : "mine";
  edit(hit, action);
  if (locked()) repeatedAction = { action, next: performance.now() + 390 };
};
canvas.onpointermove = (e) => {
  if (phase !== "walk" || !drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 5) drag.moved = true;
  if (drag.moved) look(drag.yaw - dx * 0.006, drag.pitch - dy * 0.006);
};
canvas.onpointerup = (e) => {
  repeatedAction = null;
  if (phase !== "walk" || !drag || drag.id !== e.pointerId) return;
  if (!drag.moved) edit(underPointer(e), "place");
  drag = null;
};
canvas.onpointercancel = () => {
  drag = repeatedAction = null;
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  if (phase !== "walk" || $("menu").open) return;
  e.preventDefault();
  select(slots[(slots.indexOf(selected) + Math.sign(e.deltaY) + slots.length) % slots.length]);
};
$("place").onclick = () => edit(pick(), "place");
$("remove").onclick = () => edit(pick(), "mine");
$("jump").onclick = jump;
onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat && !keys.has(e.code)) return;
  if ($("menu").open) {
    const active = $("menu").dataset.view;
    if (
      !e.repeat &&
      ((e.code === "KeyE" && active === "workshop") ||
        (["KeyM", "KeyQ"].includes(e.code) && active === "words"))
    )
      $("menu").close();
    return;
  }
  if (phase !== "walk") {
    if (e.repeat) return;
    if (e.code === "Escape") {
      leaveActivity();
      return;
    }
    if (e.code === "KeyL") {
      if (phase === "build") $("buildOptions").querySelector(".soundBtn")?.click();
      else if (currentClip) play(currentClip, true);
    }
    if (e.code === "KeyH" && !$("hint").hidden) showClue();
    if (/^Digit[1-9]$/.test(e.code)) {
      const opts =
        phase === "build"
          ? $("buildOptions").querySelectorAll(".wordBrick")
          : $("stones").querySelectorAll("button");
      opts[Number(e.code.slice(-1)) - 1]?.click();
    }
    if (
      (e.code === "Space" || e.code === "Enter") &&
      phase !== "build" &&
      !$("next").hidden &&
      document.activeElement === document.body
    ) {
      e.preventDefault();
      $("next").click();
    }
    return;
  }
  if (!e.repeat && e.code === "KeyH" && hunt) return hintHunt();
  if (!e.repeat && e.code === "KeyE") return menu("workshop");
  if (!e.repeat && e.code === "KeyQ") return menu("words");
  if (!e.repeat && e.code === "KeyM") return menu("words", "map");
  if (!e.repeat && e.code === "KeyL") return play((wildlifeWord ?? lessons[level]).id, true);
  if (e.code === "Escape") return releaseControls();
  keys.add(e.code);
  if (e.code === "Space") {
    e.preventDefault();
    jump();
  }
  if (!e.repeat && e.code === "KeyF") mouseLook();
  if (!e.repeat && e.code === "KeyR") toggleFlight();
  if (/^Digit[1-9]$/.test(e.code)) select(slots[Number(e.code.slice(-1)) - 1]);
};
onkeyup = (e) => keys.delete(e.code);
onblur = releaseControls;
for (const b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
}

// The sky follows the player, including after a long walk.
const sky = new T.Mesh(
  new T.SphereGeometry(92, 30, 16),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: new T.Color() },
      zenith: { value: new T.Color() },
    },
    vertexShader:
      "varying float h;void main(){h=position.y/92.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying float h;uniform vec3 horizon,zenith;
 void main(){gl_FragColor=vec4(mix(horizon,zenith,smoothstep(0.,.7,max(0.,h))),1.);
 #include <colorspace_fragment>
 }`,
  }),
);
sky.renderOrder = -2;
scene.add(sky);
const clouds = new T.Group();
scene.add(clouds);
const cloudMat = new T.MeshBasicMaterial({ color: 0xfff9eb, fog: false });
for (let i = 0; i < 30; i++) {
  const x = noise(i, 1) * 132 - 66,
    z = noise(i, 2) * 132 - 66,
    y = 14 + noise(i, 4) * 7;
  for (let j = 0; j < 3; j++) {
    const puff = new T.Mesh(cube, cloudMat);
    puff.position.set(x + j * 3, y + (j === 1 ? 0.58 : 0), z + j);
    puff.scale.set(4 + j, 1 + noise(i, j), 3 + j);
    clouds.add(puff);
  }
}
const orb = new T.Mesh(cube, new T.MeshBasicMaterial({ color: 0xfff2ae, fog: false }));
orb.scale.set(7, 7, 1);
scene.add(orb);
const daytime = [0xc6e7f3, 0x428de5, 0xfffeef].map((c) => new T.Color(c));
const evening = [0xffb680, 0x9365af, 0xffdbb6].map((c) => new T.Color(c));
const night = [0x6c7ca5, 0x182551, 0x99a6d1].map((c) => new T.Color(c));
function daylight(time) {
  const angle = (time * Math.PI) / 210 + 0.68,
    day = Math.sin(angle);
  const light = T.MathUtils.smoothstep(day, -0.34, 0.54);
  const dusk = 1 - T.MathUtils.smoothstep(Math.abs(day), 0, 0.4);
  const skyColors = [
    sky.material.uniforms.horizon.value,
    sky.material.uniforms.zenith.value,
    cloudMat.color,
  ];
  skyColors.forEach((color, i) =>
    color.copy(night[i]).lerp(daytime[i], light).lerp(evening[i], dusk),
  );
  sky.position.copy(pos);
  clouds.position.set(pos.x + Math.sin(time * 0.024) * 12, 0, pos.z);
  orb.position.copy(pos).add(new T.Vector3(Math.cos(angle) * 34, Math.abs(day) * 30, -56));
  orb.material.color.set(day >= 0 ? 0xfff2ae : 0xe1f5ff);
  scene.fog.color.copy(skyColors[0]);
  updateLights();
  terrainMaterial.uniforms.sunlight.value
    .set(0x6673a3)
    .lerp(new T.Color(0xffffff), light)
    .lerp(new T.Color(0xffb784), dusk * 0.65);
  sun.intensity = 0.5 + 1.35 * light;
}
const plantMaterial = new T.MeshLambertMaterial();
const plants = new T.InstancedMesh(cube, plantMaterial, 6500);
plants.frustumCulled = false;
scene.add(plants);
let plantCenter = "";
function decorate() {
  const cx = Math.floor(pos.x / 8),
    cz = Math.floor(pos.z / 8);
  const id = cx + "," + cz;
  if (id === plantCenter) return;
  plantCenter = id;
  let count = 0;
  function sprig(x, y, z, w, h, d, color) {
    plants.setMatrixAt(count, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
    plants.setColorAt(count++, new T.Color(color));
  }
  for (let x = cx * 8 - 25; x <= cx * 8 + 32; x++)
    for (let z = cz * 8 - 25; z <= cz * 8 + 32; z++) {
      const n = noise(z + 123, x);
      if (n > 0.28) continue;
      const y = height(x, z);
      if (cell(x, y - 1, z) !== GRASS || cell(x, y, z) !== AIR) continue;
      const a = x + 0.4 + noise(x, z) * 0.3,
        b = z + 0.35 + noise(z, x) * 0.4;
      if (n < 0.077) {
        const color = [0xff6153, 0xffda46, 0xfffdf4, 0xa584ef][
          Math.floor(noise(x + 4, z) * 4)
        ];
        sprig(a, y + 0.19, b, 0.065, 0.38, 0.065, 0x478839);
        sprig(a, y + 0.43, b, 0.24, 0.17, 0.24, color);
        sprig(a, y + 0.53, b, 0.135, 0.05, 0.135, 0xffc846);
      } else {
        sprig(a, y + 0.115, b, 0.07, 0.23, 0.07, 0x67a635);
        sprig(a + 0.1, y + 0.07, b, 0.07, 0.14, 0.07, 0x86bd38);
        sprig(a - 0.1, y + 0.08, b, 0.08, 0.16, 0.08, 0x589e3e);
      }
    }
  plants.count = count;
  plants.instanceMatrix.needsUpdate = true;
  plants.instanceColor.needsUpdate = true;
}
function sheep(x, z) {
  const animal = new T.Group();
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.5, 0.9),
    new T.MeshBasicMaterial({
      color: 0x281914,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  animal.add(shadow);
  scene.add(animal);
  animal.position.set(x, 0, z);
  const part = (...params) => box(...params, animal);
  part(0, 0.78, 0, 1.25, 0.83, 0.82, 0xfff1ce);
  part(0.65, 1.12, 0, 0.62, 0.63, 0.64, 0xfff7e7);
  part(0.92, 1.02, 0, 0.31, 0.49, 0.52, 0x624641);
  part(1.09, 0.94, 0, 0.15, 0.19, 0.32, 0xd6957a);
  const legs = [];
  for (const side of [-1, 1]) {
    part(1.08, 1.12, 0.17 * side, 0.035, 0.11, 0.08, 0x1b1525);
    part(0.72, 1.16, 0.39 * side, 0.2, 0.15, 0.19, 0x7b5443);
    for (const a of [-0.4, 0.4])
      legs.push(part(a, 0.24, 0.25 * side, 0.19, 0.48, 0.18, 0x65473e));
  }
  return (time) => {
    const a = x + Math.sin(time * 0.38) * 1.25,
      b = z + Math.sin(time * 0.22) * 0.48;
    const h = surfaceY(Math.floor(a), Math.floor(b));
    animal.visible = h < height(Math.floor(a), Math.floor(b)) + 2 && h >= 0;
    animal.position.set(a, h + Math.abs(Math.sin(time * 4)) * 0.032, b);
    shadow.position.y = h - animal.position.y + 0.012;
    animal.rotation.y = (x < 0 ? -0.87 : -2.18) + Math.sin(time * 0.63) * 0.42;
    legs.forEach(
      (leg, i) => (leg.rotation.z = (i === 1 || i === 2 ? 1 : -1) * Math.sin(time * 4) * 0.21),
    );
  };
}
const animals = [makeWildlife(), sheep(-3.1, 2.7), sheep(5.2, 1.4), sheep(-20, -8)];
const debris = Array.from({ length: 12 }, () => {
  const piece = box(0, 0, 0, 0.1, 0.1, 0.1, 0xffffff);
  piece.visible = false;
  return piece;
});
function burst(x, y, z, type) {
  for (const piece of debris) {
    piece.position.set(x + Math.random(), y + Math.random(), z + Math.random());
    piece.visible = true;
    piece.material.color.set(colors[type]);
    piece.userData.speed = new T.Vector3(
      Math.random() * 4 - 2,
      Math.random() * 4,
      Math.random() * 4 - 2,
    );
    piece.userData.life = 0.25 + Math.random() * 0.24;
  }
}
function particles(dt) {
  for (const piece of debris)
    if (piece.visible) {
      piece.userData.life -= dt;
      piece.userData.speed.y -= 10 * dt;
      piece.position.addScaledVector(piece.userData.speed, dt);
      piece.rotation.x += dt * 7;
      piece.visible = piece.userData.life > 0;
    }
}
const hands = new T.Scene(),
  handCam = new T.PerspectiveCamera(62, 1, 0.01, 5);
hands.add(new T.HemisphereLight(0xfff9ed, 0xc7bfb4, 1.9));
const handLight = new T.DirectionalLight(0xfff1d5, 1.8);
handLight.position.set(-4, 6, 2);
hands.add(handLight);
const arm = new T.Group();
hands.add(arm);
box(0.03, -0.26, 0.07, 0.23, 0.46, 0.23, 0x267276, arm);
box(0.03, -0.102, 0.07, 0.24, 0.055, 0.24, 0xffc45e, arm);
box(0.03, -0.027, 0.07, 0.234, 0.115, 0.234, 0xcf8851, arm);
const tileMats = tiles.map((tile) => new T.MeshLambertMaterial({ map: mapFor(tile) }));
const handBlocks = materials.map((_, type) =>
  faces.map(({ n }) => tileMats[faceType(type, n[1] ? 1 : 0)]),
);
const held = new T.Mesh(cube, handBlocks[selected]);
arm.add(held);
held.scale.setScalar(0.24);
held.position.set(-0.065, 0.155, 0.04);
function drawHand(time, dt, moving) {
  swing = Math.max(0, swing - dt * 4);
  const swingArc = Math.sin(swing * Math.PI),
    bob = moving && standing ? Math.sin(time * 12) : Math.sin(time * 2) * 0.15;
  held.material = handBlocks[selected];
  held.visible = freeBuild || stock[selected] > 0;
  const ratio = handCam.aspect,
    s = Math.min(1, ratio * 0.82);
  arm.scale.setScalar(s);
  arm.position.set(
    0.435 * ratio - 0.19 * s * swingArc,
    -0.375 + 0.018 * bob + 0.105 * swingArc,
    -1 - 0.16 * swingArc,
  );
  arm.rotation.set(0.09 - 0.6 * swingArc, 0.01 - 0.2 * swingArc, 0.04 + 0.03 * bob);
  renderer.clearDepth();
  renderer.render(hands, handCam);
}
onresize = () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = handCam.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  handCam.updateProjectionMatrix();
};
onresize();
renderer.autoClear = false;
const clock = new T.Clock();
function frame() {
  const dt = Math.min(0.06, clock.getDelta()),
    time = clock.elapsedTime;
  const moving = phase === "walk" && !$("menu").open && movePlayer(dt);
  const oldChunk = lastChunk;
  stream();
  if (oldChunk !== lastChunk) refreshSigns();
  decorate();
  daylight(time);
  sails.visible =
    sails.position.distanceToSquared(pos) < 51 ** 2 &&
    cell(mill.x, mill.y + 7, mill.z + 3) === LOG;
  if (sails.visible) sails.rotation.z = 0.48 + (gentleMotion.matches ? 0 : time * 0.27);
  particles(dt);
  for (const animate of animals) animate(time);
  if (!$("menu").open && phase === "walk") updateSigns(time);
  else marker.visible = false;
  aimed = $("aim").hidden ? null : pick();
  tutorial.update(aimed);
  outline.visible = !!aimed && aimed.type !== WATER;
  if (aimed) outline.position.set(aimed.x + 0.5, aimed.y + 0.5, aimed.z + 0.5);
  if (repeatedAction && performance.now() > repeatedAction.next) {
    edit(aimed, repeatedAction.action);
    repeatedAction.next = performance.now() + 250;
  }
  renderer.clear();
  if (project) {
    renderer.render(scene, projectFrame(time));
  } else {
    renderer.render(scene, camera);
    if (phase === "walk") drawHand(time, dt, moving);
  }
  requestAnimationFrame(frame);
}
// A walk can resume where it ended. An interrupted lesson instead resumes
// on its approach, and edits from an older save can never bury the player.
function rememberSpot() {
  const location =
    phase === "walk" && !hunt && standing && !flying
      ? [...pos.toArray(), camera.rotation.y, camera.rotation.x, lessons[level].id]
      : null;
  try {
    localStorage.setItem(positionKey, JSON.stringify(location));
  } catch {}
}
function restoreSpot(i) {
  if (!Array.isArray(lastPosition) || lastPosition[5] !== lessons[i].id) return false;
  const [x, y, z, yaw, pitch] = lastPosition;
  if (
    ![x, y, z, yaw, pitch].every(Number.isFinite) ||
    Math.max(Math.abs(x), Math.abs(z)) > 1000000 ||
    y < bottom ||
    y > maxHeight + 3
  )
    return false;
  pos.set(x, y, z);
  const feet = y - eyeHeight;
  if (!isSolid(cell(Math.floor(x), Math.round(feet) - 1, Math.floor(z)))) return false;
  const player = body();
  if (signBoxes.some((b) => b.intersectsBox(player))) return false;
  for (let a = Math.floor(player.min.x); a <= Math.floor(player.max.x); a++)
    for (let b = Math.floor(player.min.y); b <= Math.floor(player.max.y); b++)
      for (let c = Math.floor(player.min.z); c <= Math.floor(player.max.z); c++)
        if (isSolid(cell(a, b, c))) return false;
  refreshSigns();
  navigate(i);
  look(yaw, pitch);
  return true;
}
window.addEventListener("pagehide", rememberSpot);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) rememberSpot();
});
const resumeWord = wordById.get(state?.target);
const resumeLevel =
  resumeWord && (!completed.has(resumeWord.id) || lastPosition?.[5] === resumeWord.id)
    ? resumeWord.number
    : nextLesson(-1);
if (!restoreSpot(resumeLevel)) {
  if (
    (resumeLevel > 0 || checkpoints[lessons[resumeLevel].id]) &&
    (read("alef.tutorial.v1", false) || completed.size || Object.keys(checkpoints).length)
  )
    navigate(resumeLevel, true);
  else home();
}
tutorial.init();
frame();
