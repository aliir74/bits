// Small voxel animals put a few words in context outside the lesson cards.
// They never collide with the player or stand between a tool and a block.
let wildlifeWord = null;
function makeWildlife() {
  const residents = [];
  const cream = 0xffefd7,
    dark = 0x352029,
    pink = 0xfc9994,
    brown = 0x7b492e;
  const origin = (word) => wordById.get(word).coords;
  function resident(id, x, z, angle) {
    const root = new T.Group(),
      body = new T.Group(),
      parts = [];
    scene.add(root);
    root.add(body);
    root.rotation.y = angle;
    function part(a, b, c, w, h, d, color) {
      parts.push([a, b, c, w, h, d, color]);
    }
    function finish() {
      const model = new T.InstancedMesh(cube, plantMaterial, parts.length);
      for (const [i, [x, y, z, w, h, d, color]] of parts.entries()) {
        model.setMatrixAt(i, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
        model.setColorAt(i, new T.Color(color));
      }
      body.add(model);
    }
    const data = { root, body, part, finish, x, z, angle, l: wordById.get(id) };
    residents.push(data);
    return data;
  }
  function pet(id, coat, patch) {
    const [x, z] = origin(id),
      [cx, cz] = regions[wordById.get(id).area].center;
    const side = Math.abs(cx - x) > Math.abs(cz - z);
    const a = side ? Math.sign(cx - x) * 2 : 2,
      b = side ? 2 : Math.sign(cz - z) * 2;
    const item = resident(
      id,
      x + 0.5 + a,
      z + 0.5 + b,
      side ? Math.sign(a) * 2.03 : Math.sign(b) > 0 ? -0.58 : -2.5,
    );
    item.eye = 0.75;
    const { body, part, finish } = item;
    const bunny = id === "rabbit",
      pup = id === "dog",
      fox = id === "fox";
    part(0, 0.47, -0.12, 0.66, 0.52, 0.86, coat);
    part(0, 0.8, 0.34, 0.75, 0.61, 0.63, coat);
    part(0, 0.67, 0.648, 0.48, 0.24, 0.19, cream);
    part(0, 0.735, 0.75, 0.14, 0.11, 0.09, bunny ? pink : dark);
    part(0, 0.415, 0.313, 0.4, 0.29, 0.13, cream);
    for (const s of [-1, 1]) {
      part(s * 0.22, 0.86, 0.667, 0.09, 0.14, 0.05, dark);
      part(s * 0.22, 0.905, 0.698, 0.04, 0.04, 0.01, cream);
      for (const z of [-0.39, 0.16]) {
        part(s * 0.2, 0.2, z, 0.185, 0.39, 0.21, coat);
        part(s * 0.2, 0.076, z + 0.05, 0.21, 0.15, 0.28, cream);
      }
      if (bunny) {
        part(s * 0.205, 1.33, 0.33, 0.18, 0.57, 0.18, coat);
        part(s * 0.205, 1.32, 0.43, 0.087, 0.41, 0.03, pink);
      } else if (pup) {
        part(s * 0.42, 0.865, 0.22, 0.18, 0.49, 0.35, patch);
        part(s * 0.36, 1.08, 0.24, 0.25, 0.12, 0.26, patch);
      } else {
        part(s * 0.25, 1.13, 0.3, 0.23, 0.21, 0.21, fox ? dark : coat);
        part(s * 0.25, 1.12, 0.415, 0.13, 0.13, 0.03, pink);
        if (!fox) part(s * 0.38, 0.52, -0.19, 0.13, 0.21, 0.1, patch);
      }
    }
    if (!pup && !bunny) part(0, 1, 0.66, 0.096, 0.21, 0.04, patch);
    const tail = new T.Group();
    tail.position.set(0, 0.5, -0.56);
    body.add(tail);
    box(
      0,
      bunny ? 0.06 : 0.22,
      -0.09,
      fox ? 0.36 : 0.22,
      bunny ? 0.23 : 0.49,
      0.25,
      bunny ? cream : coat,
      tail,
    );
    if (!bunny) box(0, 0.5, -0.09, fox ? 0.38 : 0.21, 0.18, 0.25, cream, tail);
    finish();
    item.animate = (t) => {
      const hop = Math.max(0, Math.sin(t * 3));
      const px = Math.floor(item.x),
        pz = Math.floor(item.z),
        h = height(px, pz);
      if (cell(px, h, pz) !== AIR || !isSolid(cell(px, h - 1, pz))) return false;
      item.root.position.set(item.x, h, item.z);
      body.position.y = bunny ? 0.29 * hop : 0.014 * Math.abs(Math.sin(t * 3));
      body.rotation.y = Math.sin(t * 0.9) * 0.39;
      tail.rotation.z = 0.5 * Math.sin(t * (pup ? 7 : 3));
      return true;
    };
  }
  function bird(id, x, z, plumage, wing, altitude) {
    const item = resident(id, x, z, 0),
      { part, body, finish } = item;
    part(0, 0, 0, 0.49, 0.46, 0.76, plumage);
    part(0, 0.23, 0.29, 0.47, 0.45, 0.43, plumage);
    part(0, -0.12, 0.1, 0.42, 0.28, 0.56, cream);
    part(0, 0.15, 0.56, 0.26, 0.19, 0.23, 0xffb534);
    part(0, 0.07, -0.49, 0.39, 0.13, 0.44, wing);
    const wings = [];
    for (const s of [-1, 1]) {
      part(s * 0.19, 0.28, 0.49, 0.07, 0.09, 0.055, dark);
      const pivot = new T.Group();
      body.add(pivot);
      pivot.position.set(s * 0.2, 0.06, 0);
      box(s * 0.32, 0, 0, 0.69, 0.14, 0.42, wing, pivot);
      box(s * 0.7, 0, -0.06, 0.28, 0.12, 0.3, plumage, pivot);
      wings.push(pivot);
    }
    finish();
    item.animate = (t) => {
      const a = t * 0.49 + x;
      item.root.position.set(
        x + Math.sin(a) * 3.2,
        altitude + 0.36 * Math.sin(2 * a),
        z + Math.cos(a) * 2,
      );
      body.rotation.y = Math.atan2(3.2 * Math.cos(a), -2 * Math.sin(a));
      wings[0].rotation.z = 0.57 * Math.sin(t * 7);
      wings[1].rotation.z = -wings[0].rotation.z;
      return true;
    };
  }
  pet("rabbit", 0xfffdf3, pink);
  pet("fox", 0xee7835, cream);
  pet("dog", 0xca985a, brown);
  pet("cat", 0xeaa341, 0xb46526);
  bird("bird", -71, -9, 0x58b7eb, 0x256bc8, 6.9);
  bird("bird", -5, 4, 0x55a2f2, 0x254aa0, 4.8);
  bird("bird", -63, -70, 0xfcfbf4, 0x8eabcd, 5.3);
  bird("parrot", -64, 66, 0x4eb15d, 0xd93838, 5.1);
  bird("parrot", 10, -73, 0xd53335, 0x257ada, 7.4);
  const aimDirection = new T.Vector3(),
    delta = new T.Vector3();
  const cue = $("wildCue");
  cue.onclick = () => {
    if (wildlifeWord) play(wildlifeWord.id, true);
  };
  return (time) => {
    camera.getWorldDirection(aimDirection);
    const canRead =
      phase === "walk" && !$("menu").open && !hunt && $("capture").hidden && $("tour").hidden;
    let best = 0.977,
      focus = null;
    for (const item of residents) {
      const { root, x, z } = item;
      if (Math.abs(pos.x - x) > 46 || Math.abs(pos.z - z) > 46 || hunt) {
        root.visible = false;
        continue;
      }
      root.visible = item.animate(gentleMotion.matches ? 0 : time);
      if (!root.visible || !canRead) continue;
      delta.copy(root.position).sub(pos);
      delta.y += item.eye ?? 0;
      if (delta.lengthSq() > 9 * 9) continue;
      const distance = delta.length(),
        match = delta.normalize().dot(aimDirection);
      if (match <= best) continue;
      let blocked = false;
      for (let i = 0.25; i < distance; i += 0.25) {
        if (
          isSolid(
            cell(
              Math.floor(pos.x + delta.x * i),
              Math.floor(pos.y + delta.y * i),
              Math.floor(pos.z + delta.z * i),
            ),
          )
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      best = match;
      focus = item.l;
    }
    if (focus !== wildlifeWord) {
      wildlifeWord = focus;
      cue.hidden = !focus;
      if (focus) {
        cue.replaceChildren(sprite("listen"), fa(focus.word), focus.name);
        if (locked()) cue.append(element("kbd", "", "L"));
      }
    }
  };
}
