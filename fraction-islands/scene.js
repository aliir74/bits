import { model } from "./models.js";
import { canvasRenderer } from "./canvas.js";

// Keep the scenery out of the 3D draw loop. Draw it once per resize on a
// deliberately small pixel grid, with the distant ridges fading into haze.
export function drawSky(canvas) {
  const w = (canvas.width = Math.round(innerWidth / 3));
  const h = (canvas.height = Math.round(innerHeight / 3));
  const ctx = canvas.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  for (const [stop, color] of [
    [0, "#3c86d5"],
    [0.34, "#75cafa"],
    [0.62, "#ffefd1"],
    [1, "#d2e8fa"],
  ])
    sky.addColorStop(stop, color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  function rect(x, y, b, d, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(b), Math.ceil(d));
  }
  const sunX = w * 0.81,
    sunY = h * 0.27;
  const s = Math.max(8, Math.min(w, h) * 0.059);
  const glow = ctx.createRadialGradient(sunX, sunY, s, sunX, sunY, s * 4);
  glow.addColorStop(0, "#fffacf99");
  glow.addColorStop(1, "#fffacf00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  rect(sunX - s, sunY - s, 2 * s, 2 * s, "#ffec9d");
  rect(sunX - s + 1, sunY - s + 1, 2 * s - 2, 2 * s - 2, "#fff9cf");
  let state = 392;
  function rand() {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  }
  for (let i = 0; i < Math.max(5, w / 32); i++) {
    const x = rand() * w,
      y = (0.13 + 0.38 * rand()) * h,
      sw = (0.036 + rand() * 0.11) * w;
    const size = 2 + Math.floor(rand() * 4);
    const c = i % 2 ? "#edfcff86" : "#fffbeeb0";
    rect(x - sw / 2, y, sw, size, c);
    rect(x - sw / 3, y - size, sw * 0.69, size, c);
    rect(x - sw / 8, y - 2 * size, sw * 0.25, size, c);
    rect(x + sw / 3, y + size + 2, sw * 0.56, 1, c);
  }
  const rows = [
    [0.4, "#aed6f1", "#c6e4fb", "#fffdf1", "#d9effc"],
    [0.5, "#78b0e1", "#92c7ef", "#f0faff", "#c7e5fc"],
    [0.6, "#528fc9", "#74abdc", "#cceaff", "#9bc9f3"],
  ];
  for (const [level, shade, lit, cap, shadow] of rows) {
    const range = Math.min(0.44 * h, w * 0.39);
    for (let center = -10; center < w + range; center += range * (0.35 + rand() * 0.65)) {
      const peak = h * level + range * 0.17 * rand();
      let drift = 0;
      for (let x = -range; x <= range; x += 2) {
        drift += (rand() - 0.5) * 2.7;
        const y = peak + Math.abs(x) * 0.88 + drift;
        const ridge = x < 0 ? shade : lit;
        rect(center + x, y, 2, h, ridge);
        const snowLine = range * 0.19 - Math.abs(x) * 0.56 + 3 * Math.sin(x * 0.23) + rand() * 3;
        if (snowLine > 0) rect(center + x, y, 2, snowLine, x < 0 ? shadow : cap);
      }
    }
  }
  for (const [j, c] of ["#6fabe2", "#5896d1", "#3f7bb7"].entries()) {
    for (let x = -3; x < w + 6; x += 3) {
      const y = h * (0.65 + j * 0.075) + Math.sin(x * 0.029) * 9 + Math.sin(x * 0.083) * 3;
      const tall = 0.32 + rand() * 0.69 + j * 0.26;
      rect(x, y, 4, h, c);
      for (let k = 0; k < 4; k++)
        rect(x - (1 + k) * tall, y - (14 - 3 * k) * tall, (2 + 2 * k) * tall, 6 * tall, c);
    }
  }
  const haze = ctx.createLinearGradient(0, h * 0.55, 0, h);
  haze.addColorStop(0, "#f1faff00");
  haze.addColorStop(0.54, "#b4dffa80");
  haze.addColorStop(1, "#e7f9ff");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);
}

export function createScene(canvas) {
  const T = window.THREE;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const context =
    canvas.getContext("webgl2", { alpha: true, antialias: true }) ||
    canvas.getContext("webgl", { alpha: true, antialias: true });
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context, alpha: true })
    : canvasRenderer(canvas, T);
  if (context) {
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
  }
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-9, 9, 9, -9, 0.1, 130);
  const y = 1.19;
  camera.position.set(0, y + 18.2, 40);
  camera.lookAt(0, y, 0);
  const sun = new T.DirectionalLight(0xffedcb, 2.45);
  sun.position.set(-7, 15, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    bottom: -12,
    top: 12,
    near: 0.1,
    far: 45,
  });
  sun.shadow.normalBias = 0.032;
  sun.shadow.bias = -0.00035;
  const fill = new T.HemisphereLight(0xf4f7ff, 0xb0caff, 2.0);
  const rim = new T.DirectionalLight(0x91ceff, 1.2);
  rim.position.set(5, 3, -4);
  const island = new T.Group();
  scene.add(fill, sun, rim, island);
  const cube = new T.BoxGeometry(1, 1, 1);
  const material = new T.MeshLambertMaterial();
  const matrix = new T.Matrix4();
  let moves = [],
    meshes = [],
    layers = [];
  let yaw = -0.46,
    pitch = 0,
    drag,
    buildStart,
    last = 0,
    loop = 0,
    dirty = true;
  function group(data, parent) {
    const g = new T.Group();
    if (data.move) {
      g.position.set(data.x, data.y, data.z);
      moves.push((t) => data.move(g, t));
    }
    if (data.boxes.length) {
      const mesh = new T.InstancedMesh(cube, material, data.boxes.length);
      data.boxes.forEach(([x, y, z, w, h, d, c], i) => {
        mesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
        mesh.setColorAt(i, new T.Color(c));
      });
      mesh.receiveShadow = mesh.castShadow = true;
      g.add(mesh);
      meshes.push(mesh);
    }
    for (const item of data.parts) group(item, g);
    parent.add(g);
    return g;
  }
  function show(id, steps, paint, animate = false) {
    for (const mesh of meshes) mesh.dispose();
    moves = [];
    meshes = [];
    island.clear();
    const data = model(id, paint);
    layers = data.slice(0, steps + 1).map((part) => group(part, island));
    if (!animate) {
      yaw = -0.46;
      pitch = 0;
    }
    buildStart =
      animate && context && !reduce.matches && !document.hidden ? performance.now() : null;
    resize();
    draw(performance.now());
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(7.74, (8.63 * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    dirty = true;
  }
  function draw(ms) {
    const t = reduce.matches ? 0 : ms / 1000;
    for (const move of moves) move(t);
    if (buildStart !== null && layers.length) {
      const f = Math.min(1, Math.max(0, (ms - buildStart) / 570));
      const g = layers.at(-1);
      g.position.y = (1 - f) ** 3 * 5 - Math.sin(f * Math.PI * 2) * (1 - f) * 0.75;
      g.scale.setScalar(1 - 0.18 * (1 - f) ** 2);
      if (f >= 1 || reduce.matches) {
        g.position.y = 0;
        g.scale.setScalar(1);
        buildStart = null;
      }
    }
    island.rotation.y = yaw;
    island.rotation.x = pitch;
    island.position.y = Math.sin(t * 1.48) * 0.105;
    renderer.render(scene, camera);
    last = ms;
    dirty = false;
  }
  function frame(ms) {
    if (dirty || (context && !reduce.matches && ms - last >= 32)) draw(ms);
    loop = requestAnimationFrame(frame);
  }
  function pause() {
    cancelAnimationFrame(loop);
    if (document.visibilityState !== "hidden") loop = requestAnimationFrame(frame);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || !e.isPrimary) return;
    yaw = drag.yaw + (e.clientX - drag.x) * 0.013;
    pitch = Math.max(-0.22, Math.min(0.41, drag.pitch + (e.clientY - drag.y) * 0.006));
    dirty = true;
  });
  canvas.addEventListener("lostpointercapture", () => (drag = null));
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      yaw += e.key === "ArrowLeft" ? -0.27 : 0.27;
      e.preventDefault();
      dirty = true;
    }
  });
  document.addEventListener("visibilitychange", pause);
  canvas.addEventListener("webglcontextrestored", () => (dirty = true));
  reduce.addEventListener("change", () => (dirty = true));
  new ResizeObserver(resize).observe(canvas);
  resize();
  pause();
  return { show };
}
