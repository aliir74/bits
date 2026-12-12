const keys = new Set(),
  signs = [],
  solid = [],
  tabs = [],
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
const bounds = (obj) => new T.Box3().setFromObject(obj);
lessons.forEach((lesson, i) => {
  const [x, z] = locations[i],
    y = height(x, z);
  const panel = box(x + 0.5, y + 1.8, z + 0.5, 2.65, 1.6, 0.22, 0x794024);
  solid.push(panel, box(x + 0.5, y + 0.5, z + 0.5, 0.32, 1, 0.32, 0x784126));
  const g = surface(512, 288);
  g.fillStyle = "#f1be60";
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = "#ffda83";
  g.fillRect(8, 8, 496, 270);
  g.fillStyle = "#714428";
  for (const a of [15, 476])
    for (const b of [16, 252]) g.fillRect(a, b, 18, 18);
  g.fillStyle = "#38231c";
  g.font = "bold 156px Vazirmatn,Tahoma,sans-serif";
  g.textAlign = "center";
  g.fillText(lesson.word, 256, 193);
  const map = mapFor(g.canvas);
  for (const side of [-1, 1]) {
    const face = new T.Mesh(
      new T.PlaneGeometry(2.48, 1.44),
      new T.MeshBasicMaterial({ map }),
    );
    face.position.copy(panel.position);
    face.position.z += side * 0.12;
    if (side < 0) face.rotation.y = Math.PI;
    scene.add(face);
  }
  signs.push(panel);
  const b = document.createElement("button"),
    word = document.createElement("b"),
    label = document.createElement("span");
  word.lang = "fa";
  word.dir = "rtl";
  word.textContent = lesson.word;
  b.append(word, lesson.place, label);
  b.onclick = () => {
    $("menu").close();
    navigate(i);
  };
  $("destinations").append(b);
  tabs.push(label);
});
const signBoxes = solid.map(bounds);
const marker = new T.Mesh(
  new T.OctahedronGeometry(0.265),
  new T.MeshBasicMaterial({ color: 0xffce37 }),
);
scene.add(marker);
function navigate(i) {
  ignore = signs.findIndex((s) => s.position.distanceTo(pos) < 3.5);
  if (ignore === i) ignore = -1;
  phase = "walk";
  level = i;
  index = 0;
  show();
  updateMouseUI();
  camera.lookAt(signs[i].position);
}
function home() {
  stopFlying();
  velocity = 0;
  pos.set(0.5, surfaceY(0, 10) + eyeHeight, 10.5);
  navigate(0);
  camera.rotation.x = -0.077;
}
$("home").onclick = home;
function updateSigns(time) {
  const goal = signs[level].position;
  const bearing =
    Math.atan2(goal.x - pos.x, pos.z - goal.z) + camera.rotation.y;
  $("bearing").style.transform = "rotate(" + bearing + "rad)";
  marker.position.copy(goal);
  marker.position.y += 1.47 + 0.1 * Math.sin(time * 3);
  marker.rotation.y = time;
  marker.visible = phase === "walk";
  signs.forEach((sign, i) => {
    const distance = pos.distanceTo(sign.position);
    const label =
      (completed.has(lessons[i].id) ? "✓ " : "") + Math.round(distance) + " m";
    if (tabs[i].textContent !== label) tabs[i].textContent = label;
    if (i === level && $("distance").textContent !== label)
      $("distance").textContent = label;
    if (distance > 3.5 && ignore === i) ignore = -1;
    if (distance < 3 && ignore !== i && (phase === "walk" || level !== i)) {
      releaseControls();
      level = i;
      index = 0;
      phase = "spell";
      show();
      updateMouseUI();
      play(lessons[i].id);
    }
  });
  if (phase !== "walk" && pos.distanceTo(signs[level].position) > 5) {
    phase = "walk";
    index = 0;
    show();
    updateMouseUI();
  }
}
function body(footClearance = 1e-6) {
  return new T.Box3(
    new T.Vector3(
      pos.x - 0.28,
      pos.y - eyeHeight + footClearance,
      pos.z - 0.28,
    ),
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
    matchMedia("(pointer: coarse)").matches
      ? "Flying"
      : "Space to rise · Shift to descend",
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
  const wet =
    cell(Math.floor(pos.x), Math.floor(pos.y - 1.6), Math.floor(pos.z)) ===
    WATER;
  const speed =
    (dt *
      (wet
        ? 2.8
        : keys.has("ShiftLeft") || keys.has("ShiftRight")
          ? 7.2
          : 4.7)) /
    Math.max(1, Math.hypot(dx, dz));
  const obstacles = [...signBoxes];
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
  const movedX = moveHorizontal(
    "x",
    (dx * Math.cos(yaw) + dz * Math.sin(yaw)) * speed,
  );
  const movedZ = moveHorizontal(
    "z",
    (dz * Math.cos(yaw) - dx * Math.sin(yaw)) * speed,
  );
  if (flying) {
    const climb =
      Number(keys.has("Space")) -
      Number(keys.has("ShiftLeft") || keys.has("ShiftRight"));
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
  if (!hit) return toast("Aim at a block within reach.");
  let { x, y, z, type, normal } = hit;
  if (action === "mine") {
    if (
      y <= bottom ||
      type === WATER ||
      (protectedCell(x, z) && y < height(x, z))
    )
      return toast("Try another block.");
    const resource = loot(type);
    if (!freeBuild) stock[resource]++;
    change(x, y, z, AIR);
    burst(x, y, z, type);
    tone(155, 0.12, "triangle");
    if (!freeBuild) toast("+1 " + materials[resource]);
  } else {
    if (!freeBuild && !stock[selected])
      return toast("Gather more or open Crafting.");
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
  const prompt =
    mouseInput && !captured && !dragLook && phase === "walk" && !$("menu").open;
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
    look(
      camera.rotation.y - e.movementX * 0.0025,
      camera.rotation.x - e.movementY * 0.0025,
    );
  }
});
function underPointer(e) {
  return pick(
    (e.clientX / innerWidth) * 2 - 1,
    1 - (e.clientY / innerHeight) * 2,
  );
}
canvas.onpointerdown = (e) => {
  if (e.button < 0 || e.button > 2 || $("menu").open) return;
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
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 5) drag.moved = true;
  if (drag.moved) look(drag.yaw - dx * 0.006, drag.pitch - dy * 0.006);
};
canvas.onpointerup = (e) => {
  repeatedAction = null;
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.moved) edit(underPointer(e), "place");
  drag = null;
};
canvas.onpointercancel = () => {
  drag = repeatedAction = null;
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  e.preventDefault();
  select(
    slots[
      (slots.indexOf(selected) + Math.sign(e.deltaY) + slots.length) %
        slots.length
    ],
  );
};
$("place").onclick = () => edit(pick(), "place");
$("remove").onclick = () => edit(pick(), "mine");
$("jump").onclick = jump;
onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat && !keys.has(e.code)) return;
  if (!e.repeat && e.code === "KeyE") return menu("workshop");
  if (!e.repeat && e.code === "KeyQ") return menu("words");
  if ($("menu").open) return;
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
const orb = new T.Mesh(
  cube,
  new T.MeshBasicMaterial({ color: 0xfff2ae, fog: false }),
);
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
  orb.position
    .copy(pos)
    .add(new T.Vector3(Math.cos(angle) * 34, Math.abs(day) * 30, -56));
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
    plants.setMatrixAt(
      count,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
    );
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
      (leg, i) =>
        (leg.rotation.z =
          (i === 1 || i === 2 ? 1 : -1) * Math.sin(time * 4) * 0.21),
    );
  };
}
const animals = [sheep(-3.1, 2.7), sheep(5.2, 1.4), sheep(-20, -8)];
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
const tileMats = tiles.map(
  (tile) => new T.MeshLambertMaterial({ map: mapFor(tile) }),
);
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
  arm.rotation.set(
    0.09 - 0.6 * swingArc,
    0.01 - 0.2 * swingArc,
    0.04 + 0.03 * bob,
  );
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
  const moving = !$("menu").open && movePlayer(dt);
  stream();
  decorate();
  daylight(time);
  particles(dt);
  for (const animate of animals) animate(time);
  if (!$("menu").open) updateSigns(time);
  aimed = $("aim").hidden ? null : pick();
  tutorial.update(aimed);
  outline.visible = !!aimed && aimed.type !== WATER;
  if (aimed) outline.position.set(aimed.x + 0.5, aimed.y + 0.5, aimed.z + 0.5);
  if (repeatedAction && performance.now() > repeatedAction.next) {
    edit(aimed, repeatedAction.action);
    repeatedAction.next = performance.now() + 250;
  }
  renderer.clear();
  renderer.render(scene, camera);
  drawHand(time, dt, moving);
  requestAnimationFrame(frame);
}
home();
tutorial.init();
frame();
