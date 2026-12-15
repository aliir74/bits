// A winter island is one permanent landscape and six buildable layers.
// Box centers and pivots use the same world coordinates. The renderer batches
// the boxes in each rigid part, including moving pieces like wheels and sails.
export const paints = ["#ed453b", "#08829a", "#9251d6", "#ee7e15", "#e64183"];
const snow = "#fffaf0",
  frost = "#dbf4ff",
  ice = "#92dcfa",
  dark = "#293053";
const wood = "#995338",
  bark = "#633336",
  oak = "#d88549",
  pine = "#156362";
const brass = "#fca932",
  gold = "#ffda59",
  light = "#fff59b",
  mint = "#31bfb0";

export function model(id, color) {
  const layers = Array.from({ length: 7 }, () => ({ boxes: [], parts: [] }));
  let target = layers[0];
  const layer = (i) => (target = layers[i]);
  const box = (x, y, z, w, h, d, c) => target.boxes.push([x, y, z, w, h, d, c]);
  function part(x, y, z, draw, move) {
    const parent = target;
    target = { x, y, z, boxes: [], parts: [], move };
    parent.parts.push(target);
    draw();
    target = parent;
  }
  const sides = [-1, 1];
  function fir(x, z, s) {
    box(x, 0.55 * s, z, 0.46 * s, 1.1 * s, 0.46 * s, wood);
    for (let j = 0; j < 4; j++) {
      const w = (2.4 - 0.52 * j) * s,
        y = (1.08 + j * 0.72) * s;
      box(x, y, z, w, 0.67 * s, w, j % 2 ? "#1d8b79" : pine);
      box(x, y + 0.44 * s, z, w + 0.03, 0.31 * s, w + 0.03, snow);
      box(x - 0.24 * w, y + 0.28 * s, z + 0.5 * w, 0.27 * w, 0.26 * s, 0.08, frost);
    }
    box(x, 4.03 * s, z, 0.43 * s, 0.59 * s, 0.43 * s, snow);
  }
  function parcel(x, z, w, c) {
    box(x, w / 2, z, w, w, w, c);
    box(x, w / 2, z, w * 1.04, w * 1.03, 0.16, gold);
    box(x, w / 2, z, 0.16, w * 1.03, w * 1.04, gold);
    for (const s of sides) box(x + s * w * 0.14, w + 0.08, z, w * 0.22, 0.18, 0.2, brass);
  }
  function banner(x, y, z) {
    box(x, y + 0.7, z, 0.09, 1.5, 0.1, dark);
    box(x, y + 1.5, z, 0.2, 0.2, 0.2, gold);
    part(
      x,
      y + 1.02,
      z,
      () => {
        box(0.52, 0, 0, 1, 0.61, 0.12, color);
        box(1.03, -0.08, 0, 0.25, 0.45, 0.1, color);
        box(0.35, 0, 0, 0.19, 0.2, 0.15, light);
      },
      (g, t) => (g.rotation.y = 0.28 * Math.sin(3.7 * t)),
    );
  }
  function smoke(x, y, z) {
    for (let i = 0; i < 3; i++)
      part(
        x,
        y,
        z,
        () => {
          box(0, 0, 0, 0.55, 0.5, 0.49, snow);
          box(0.34, 0.21, 0, 0.4, 0.4, 0.37, frost);
        },
        (g, t) => {
          const k = (t * 0.43 + i / 3) % 1;
          g.position.set(x + 1.4 * k * k, y + 2.25 * k, z);
          g.scale.setScalar(Math.sin(Math.PI * k) * 0.92);
        },
      );
  }
  function lamp(x, z) {
    box(x, 0.2, z, 0.48, 0.42, 0.48, wood);
    box(x, 0.82, z, 0.22, 1.35, 0.22, bark);
    box(x, 1.57, z, 0.47, 0.56, 0.47, gold);
    box(x, 1.57, z, 0.48, 0.42, 0.48, light);
    box(x, 1.9, z, 0.67, 0.18, 0.67, bark);
    box(x, 2.05, z, 0.56, 0.16, 0.56, snow);
  }
  function pane(x, y, z, w = 1, h = 1) {
    box(x, y, z, w + 0.22, h + 0.22, 0.19, bark);
    box(x, y, z + 0.1, w, h, 0.09, gold);
    box(x, y, z + 0.16, 0.09, h, 0.1, wood);
    box(x, y, z + 0.16, w, 0.09, 0.1, wood);
    box(x, y - h / 2 - 0.1, z + 0.13, w + 0.35, 0.16, 0.32, frost);
  }
  function snowPal(x, z, s, big = false) {
    const block = (dx, y, dz, w, h, d, c) =>
      box(x + dx * s, y * s, z + dz * s, w * s, h * s, d * s, c);
    const scarf = big ? color : "#f24235";
    if (big) layer(1);
    block(0, 0.67, 0, 2.25, 1.32, 1.89, snow);
    block(0, 1.45, 0, 1.87, 1.35, 1.72, frost);
    for (const y of [0.57, 1.11, 1.62]) block(0, y, 0.97, 0.2, 0.21, 0.15, dark);
    if (big) layer(2);
    block(0, 2.92, 0, 1.82, 1.73, 1.67, snow);
    block(0, 2.07, 0, 2.13, 0.37, 2.02, scarf);
    block(-0.55, 1.65, 1.02, 0.43, 1.03, 0.19, scarf);
    block(-0.55, 1.33, 1.04, 0.44, 0.18, 0.2, gold);
    if (big) layer(3);
    for (const k of sides) {
      block(k * 0.47, 3.13, 0.86, 0.2, 0.28, 0.13, dark);
      block(k * 0.64, 2.82, 0.86, 0.25, 0.15, 0.1, "#ffa6a0");
      block(k * 0.29, 2.59, 0.855, 0.15, 0.12, 0.08, bark);
    }
    block(0, 2.5, 0.855, 0.45, 0.12, 0.08, bark);
    block(0, 2.91, 1.03, 0.3, 0.31, 0.49, "#f97210");
    block(0, 2.91, 1.37, 0.19, 0.19, 0.27, "#ff9d17");
    if (big) layer(4);
    for (const k of sides) {
      part(
        x + 0.79 * k * s,
        1.62 * s,
        z,
        () => {
          box(0.44 * k * s, 0, 0, 1.12 * s, 0.18 * s, 0.2 * s, wood);
          box(0.9 * k * s, 0.21 * s, 0, 0.19 * s, 0.45 * s, 0.21 * s, wood);
          box(1.02 * k * s, 0.53 * s, 0, 0.44 * s, 0.48 * s, 0.46 * s, scarf);
          box(0.78 * k * s, 0.48 * s, 0, 0.23 * s, 0.19 * s, 0.35 * s, scarf);
        },
        (g, t) => (g.rotation.z = k * (k === 1 ? 0.35 + 0.17 * Math.sin(t * 3.6) : -0.23)),
      );
    }
    if (big) layer(5);
    block(0, 3.83, 0, 2.38, 0.28, 2.08, dark);
    block(0, 4.37, 0, 1.59, 0.97, 1.46, dark);
    block(0, 4.14, 0, 1.62, 0.27, 1.5, scarf);
    if (big) layer(6);
    block(0, 4.95, 0, 1.66, 0.21, 1.58, snow);
    block(-0.66, 4.25, 0.74, 0.36, 0.36, 0.31, gold);
    if (big) {
      block(0, 5.19, 0, 1.72, 0.41, 1.64, brass);
      for (const k of [-1, 0, 1]) block(k * 0.67, 5.5, 0, 0.38, k ? 0.49 : 0.8, 1.6, gold);
    }
  }
  function ground() {
    // Stepped granite, exposed blue ice, then a thick layer of powder.
    const widths = [3, 5, 6, 7, 7, 7, 7, 7, 6, 5, 3];
    for (let z = -5; z <= 5; z++) {
      const edge = widths[z + 5];
      for (let x = -edge; x <= edge; x++) {
        const n = Math.abs((31 * x + 43 * z + 7 * x * z + 83) % 17);
        const h = 2.1 + Math.min(edge - Math.abs(x), 5 - Math.abs(z)) * 0.41 + (n % 4) * 0.38;
        box(x, -h / 2 - 0.6, z, 1, h, 1, ["#425481", "#6276a0", "#526699", "#38517e"][n % 4]);
        box(x, -0.86, z, 1.001, 0.75, 1.001, [ice, "#6abce8", "#82d2fa"][n % 3]);
        box(x, -0.31, z, 1.01, 0.62, 1.01, n % 5 ? frost : snow);
        if (z === 5 || Math.abs(x) === edge || Math.abs(x) > (widths[z + 6] ?? 0)) {
          if (n % 3) box(x - 0.21, -1.16, z + 0.51, 0.27, 1 + n * 0.085, 0.21, ice);
          if (n % 2) box(x + 0.14, -0.47, z + 0.48, 0.53, 0.62, 0.12, snow);
          if (n % 4 === 0) box(x, -0.05, z, 0.86, 0.53, 0.82, snow);
        }
      }
    }
    for (const [x, z, s] of [
      [-5.2, -2.6, 1.1],
      [-6, 0.2, 0.7],
      [-3.5, -4.4, 0.82],
      [2.8, -4.3, 1.08],
      [5, -2.5, 1.25],
      [6.25, 0.15, 0.74],
      [-4.6, 2.8, 0.57],
    ])
      fir(x, z, s);
    for (let i = 0; i < 4; i++) {
      box(-3.9 + i * 0.86, 0.46, 3.7, 0.2, 0.95, 0.22, wood);
      box(-3.9 + i * 0.86, 0.98, 3.7, 0.28, 0.19, 0.3, snow);
    }
    for (const y of [0.32, 0.72]) box(-2.61, y, 3.7, 2.85, 0.2, 0.16, oak);
    for (let i = 0; i < 5; i++) {
      box(
        0.27 * Math.sin(i * 0.92),
        0.02,
        1.64 + 0.81 * i,
        1.7,
        0.07,
        0.68,
        i % 2 ? oak : "#e7ad77",
      );
    }
    lamp(-1.36, 2.93);
    lamp(1.59, 4.4);
    parcel(-3.6, 4.28, 0.74, "#e94150");
    parcel(-2.85, 4.38, 0.57, mint);
    for (const [x, z] of [
      [-5.52, 1.56],
      [4.8, 2.38],
      [-1.84, 4.64],
      [5.6, -0.1],
    ]) {
      box(x, 0.12, z, 0.96, 0.24, 0.87, snow);
      box(x + 0.26, 0.29, z - 0.13, 0.57, 0.22, 0.61, frost);
    }
    if (id !== "snow") snowPal(3.74, 2.46, 0.82);
    else {
      parcel(3.75, 2.28, 1.1, mint);
      parcel(4.35, 3.01, 0.83, color);
    }
    if (id !== "boat") {
      for (let i = 0; i < 7; i++)
        box(0, 0.1, -3.05 + i * 0.72, 6.61, 0.2, 0.7, i % 2 ? wood : oak);
      for (const x of sides) box(x * 3.26, 0.2, -0.89, 0.2, 0.36, 5.06, bark);
    }
  }

  function cabin() {
    layer(1);
    box(0, 0.51, -0.75, 5.8, 0.62, 4.42, "#7f7894");
    box(0, 0.35, 1.95, 1.87, 0.29, 0.86, wood);
    box(0, 0.61, 1.62, 1.69, 0.29, 0.68, oak);
    for (const k of sides)
      for (const z of [-2.7, 1.14]) box(k * 2.61, 2.08, z, 0.49, 2.83, 0.52, bark);
    layer(2);
    for (let i = 0; i < 6; i++)
      box(
        0,
        1.03 + i * 0.45,
        -0.77,
        i % 2 ? 5.61 : 5.88,
        0.43,
        i % 2 ? 4.36 : 4.06,
        i % 2 ? "#b86136" : "#c9703d",
      );
    for (let i = 0; i < 5; i++) box(0, 3.65 + i * 0.45, -0.78, 5.15 - i * 0.99, 0.46, 4.02, oak);
    layer(3);
    for (const k of sides) pane(k * 1.74, 2.13, 1.5, 1, 1.16);
    box(0, 1.95, 1.44, 1.43, 2.46, 0.24, bark);
    box(0, 1.89, 1.59, 1.16, 2.18, 0.13, pine);
    box(-0.38, 1.86, 1.74, 0.18, 0.18, 0.2, gold);
    box(0, 2.54, 1.67, 0.58, 0.54, 0.13, light);
    pane(0, 4.21, 1.28, 0.76, 0.78);
    for (const z of [-1.7, 0.19]) {
      box(2.96, 2.12, z, 0.16, 1.41, 1.31, bark);
      box(3.07, 2.12, z, 0.1, 1.09, 0.96, gold);
      box(3.14, 2.12, z, 0.09, 1.08, 0.09, wood);
      box(3.14, 2.12, z, 0.09, 0.09, 1.06, wood);
    }
    layer(4);
    for (let i = -6; i <= 6; i++) {
      const h = 5.96 - Math.abs(i) * 0.44;
      box(i * 0.54, h, -0.76, 0.57, 0.7, 5.58, color);
      box(i * 0.54, h + 0.49, -0.76, 0.56, 0.37, 5.65, snow);
      if (i % 4 === 2 || i === -5) box(i * 0.54, h + 0.22, 2.06, 0.29, 0.44, 0.11, snow);
    }
    layer(5);
    box(1.97, 5.3, -1.7, 0.87, 2.15, 0.88, wood);
    box(1.97, 6.33, -1.7, 1.18, 0.36, 1.15, bark);
    box(1.97, 6.58, -1.7, 1.12, 0.21, 1.09, snow);
    smoke(1.97, 6.74, -1.7);
    layer(6);
    for (let i = -5; i <= 5; i++) {
      box(i * 0.51, 3.6 + i * i * 0.026, 2.07, 0.54, 0.085, 0.08, bark);
      box(
        i * 0.51,
        3.44 + i * i * 0.026,
        2.1,
        0.2,
        0.25,
        0.22,
        [gold, mint, "#ff5667"][(i + 5) % 3],
      );
    }
    for (const k of sides) box(k * 2.42, 3.03, 1.67, 0.33, 0.51, 0.34, light);
    parcel(1.98, 1.99, 0.73, color);
  }
  function tower(mill) {
    for (let i = 0; i < 4; i++) {
      layer(i + 1);
      const w = 3.74 - i * 0.47;
      box(
        0,
        0.95 + 1.38 * i,
        -0.84,
        w,
        1.45,
        w,
        mill ? (i === 0 ? wood : snow) : i % 2 ? color : snow,
      );
      box(0, 1.57 + 1.38 * i, -0.84, w + 0.31, 0.21, w + 0.31, mill ? wood : dark);
      if (!i) {
        box(0, 0.9, 1.06, 1.24, 1.44, 0.22, mill ? color : dark);
        box(0.35, 0.77, 1.18, 0.16, 0.16, 0.1, gold);
      } else pane(0, 0.92 + 1.38 * i, w / 2 - 0.84, 0.58, 0.74);
      box(w / 2, 0.92 + i * 1.38, -0.84, 0.22, 0.71, 0.58, dark);
    }
    layer(5);
    if (mill) {
      for (let i = 0; i < 3; i++)
        box(
          0,
          5.94 + i * 0.51,
          -0.84,
          3.73 - i * 1.14,
          0.54,
          3.73 - i * 1.14,
          i === 2 ? snow : color,
        );
      layer(6);
      part(
        0,
        4.17,
        1.44,
        () => {
          for (let k = 0; k < 4; k++)
            part(
              0,
              0,
              0,
              () => {
                box(0, 1.72, 0, 0.21, 3.53, 0.2, bark);
                box(0.55, 2.09, 0, 0.93, 2.62, 0.17, snow);
                box(0.55, 3.26, 0, 0.95, 0.47, 0.19, color);
                for (let j = 0; j < 3; j++) box(0.5, 1 + j * 0.74, 0.11, 1.14, 0.12, 0.08, oak);
              },
              (g) => (g.rotation.z = (k * Math.PI) / 2),
            );
          box(0, 0, 0.19, 0.72, 0.72, 0.53, brass);
        },
        (g, t) => (g.rotation.z = 0.5 + t * 0.39),
      );
    } else {
      box(0, 6.42, -0.84, 1.66, 1.53, 1.66, light);
      for (const x of sides) for (const z of sides) box(x, 6.35, z - 0.84, 0.2, 1.55, 0.2, dark);
      layer(6);
      box(0, 7.22, -0.84, 3.12, 0.43, 3.12, color);
      box(0, 7.6, -0.84, 2.21, 0.51, 2.21, color);
      box(0, 7.99, -0.84, 1.41, 0.31, 1.41, snow);
      part(
        0,
        6.39,
        -0.84,
        () => {
          box(0, 0, 1.1, 0.93, 0.93, 0.53, gold);
          box(0, 0, 1.47, 0.65, 0.65, 0.26, light);
        },
        (g, t) => (g.rotation.y = t * 1.65),
      );
    }
  }
  function train() {
    layer(1);
    for (const z of [-2.2, 0.41]) box(0, 0.31, z, 7.22, 0.21, 0.23, dark);
    box(0, 1.41, -0.91, 6.42, 0.52, 3.12, bark);
    layer(2);
    for (const x of [-2.19, -0.73, 0.73, 2.19])
      for (const k of sides) {
        part(
          x,
          0.99,
          -0.91 + k * 1.31,
          () => {
            box(0, 0, 0, 1.17, 1.17, 0.46, dark);
            box(0, 0, k * 0.26, 0.68, 0.68, 0.15, brass);
          },
          (g, t) => (g.rotation.z = -t * 0.95),
        );
      }
    layer(3);
    box(1, 2.47, -0.91, 3.66, 1.76, 2.31, color);
    for (const x of [-0.53, 1.64, 2.81]) box(x, 2.47, -0.91, 0.21, 1.93, 2.46, brass);
    layer(4);
    box(-1.94, 3.15, -0.91, 2.54, 3, 2.97, color);
    pane(-1.94, 3.58, 0.59, 1.44, 1.3);
    box(-1.94, 4.8, -0.91, 2.99, 0.37, 3.45, dark);
    box(-1.94, 5.06, -0.91, 2.96, 0.25, 3.49, snow);
    layer(5);
    box(2.06, 3.91, -0.91, 0.75, 1.57, 0.75, dark);
    box(2.06, 4.53, -0.91, 1.23, 0.44, 1.25, dark);
    box(2.06, 4.81, -0.91, 1.31, 0.14, 1.31, brass);
    layer(6);
    box(3.14, 2.48, -0.91, 0.57, 1.37, 1.62, dark);
    box(3.5, 2.56, -0.91, 0.26, 0.83, 0.84, light);
    box(0.22, 3.61, -0.91, 0.71, 0.56, 0.77, brass);
    smoke(2.06, 4.86, -0.91);
  }
  function balloon() {
    layer(1);
    box(0, 0.91, -0.71, 2.26, 1.29, 1.94, oak);
    for (const y of [0.5, 1.48]) box(0, y, -0.71, 2.41, 0.22, 2.13, wood);
    layer(2);
    for (const x of sides) for (const z of sides) box(x, 2.15, z - 0.71, 0.12, 2.32, 0.12, bark);
    box(0, 2.7, -0.71, 0.62, 0.73, 0.62, brass);
    const widths = [2.89, 3.99, 5.21, 5.96, 5.96, 5.18, 3.93, 2.44];
    widths.forEach((w, i) => {
      layer(3 + Math.floor(i / 2));
      for (let k = -2; k <= 2; k++) {
        box(
          (k * w) / 5,
          3.57 + i * 0.62,
          -0.71,
          w / 5 + 0.005,
          0.64,
          Math.abs(k) === 2 ? w * 0.57 : w * 0.91,
          i === 0 || i === 7 ? gold : k % 2 === 0 ? color : snow,
        );
      }
    });
    box(0, 8.43, -0.71, 1.67, 0.38, 1.54, brass);
  }
  function fort() {
    layer(1);
    box(0, 1.31, -0.81, 6.02, 2.32, 4.17, ice);
    for (let x = -3; x <= 3; x++) box(x, 2.68, 1, 0.56, 0.56, 0.46, snow);
    for (let i = 0; i < 2; i++) {
      layer(2 + i);
      const x = i ? 2.44 : -2.44;
      box(x, 2.24, 1, 1.59, 4.16, 1.74, frost);
      pane(x, 3.14, 1.92, 0.43, 0.75);
      for (let j = 0; j < 3; j++)
        box(x, 4.58 + j * 0.49, 1, 2.04 - j * 0.66, 0.51, 2.04 - j * 0.66, color);
    }
    layer(4);
    box(0, 3.32, -1.46, 3.18, 5.91, 2.67, "#93cdef");
    for (let j = 0; j < 3; j++)
      box(0, 6.48 + j * 0.54, -1.46, 4.01 - j * 1.23, 0.57, 3.44 - j * 1.1, color);
    layer(5);
    pane(0, 4.7, -0.08, 1.22, 1.44);
    box(0, 1.15, 1.45, 1.81, 2.13, 0.53, dark);
    for (let k = -2; k <= 2; k++) box(k * 0.35, 1, 1.74, 0.25, 1.78, 0.11, wood);
    layer(6);
    banner(0, 7.77, -1.46);
    for (const s of sides) box(0.95 * s, 2, 1.67, 0.36, 0.55, 0.36, light);
  }
  function boat() {
    layer(1);
    box(0, 0.11, -0.78, 7.61, 0.39, 4.57, "#34c3ed");
    for (const k of sides) box(k * 2.36, 0.36, 1.49, 1.65, 0.13, 0.3, frost);
    layer(2);
    for (let i = 0; i < 3; i++)
      box(
        0,
        0.58 + 0.48 * i,
        -0.83,
        4.4 + i * 1.37,
        0.55,
        2.14 + 0.29 * i,
        i === 1 ? color : wood,
      );
    for (let i = -2; i <= 2; i++) box(i, 1.16, 0.39, 0.36, 0.36, 0.2, gold);
    layer(3);
    box(0, 4.1, -0.83, 0.33, 5.78, 0.33, bark);
    box(-1.5, 2.16, -0.83, 3.3, 0.19, 0.21, oak);
    for (let i = 0; i < 6; i++) {
      layer(4);
      box(
        -1.44 + 0.19 * i,
        2.65 + i * 0.67,
        -0.83,
        2.5 - 0.39 * i,
        0.66,
        0.41 + (i % 3) * 0.12,
        i % 3 ? frost : color,
      );
      layer(5);
      box(
        1.55 - 0.2 * i,
        2.54 + i * 0.58,
        -0.84,
        2.56 - 0.4 * i,
        0.57,
        0.46,
        i % 3 ? gold : snow,
      );
    }
    layer(6);
    banner(0, 6.53, -0.82);
  }
  function observatory() {
    layer(1);
    box(0, 0.77, -0.94, 5.52, 1, 4.61, dark);
    layer(2);
    box(0, 1.98, -0.94, 4.91, 2.6, 4.2, frost);
    for (const k of sides) pane(1.6 * k, 2.14, 1.16, 0.63, 1.12);
    box(0, 1.58, 1.22, 1.18, 1.95, 0.14, color);
    layer(3);
    for (let i = 0; i < 3; i++)
      box(0, 3.57 + 0.64 * i, -0.94, 5.72 - i * 0.82, 0.67, 5.03 - i * 0.69, i ? color : brass);
    layer(4);
    box(0, 5.47, -0.94, 2.87, 0.78, 2.63, color);
    box(0, 5.94, -0.94, 1.76, 0.37, 1.71, snow);
    box(0, 4.56, 1.07, 1.81, 1.81, 1.05, dark);
    layer(5);
    part(
      0,
      4.62,
      1.42,
      () => {
        box(0, 0, 1.59, 1.09, 1.09, 3.49, dark);
        for (const z of [0.75, 2.46, 3.42]) box(0, 0, z, 1.45, 1.45, 0.43, brass);
        box(0, 0, 3.68, 1.09, 1.09, 0.28, mint);
      },
      (g, t) =>
        g.rotation.set(-0.66 + Math.sin(t) * 0.075, -0.12 + 0.37 * Math.sin(0.65 * t), 0, "YXZ"),
    );
    layer(6);
    for (const x of sides) {
      box(x * 2, 4.27, 1.26, 0.43, 0.99, 0.31, gold);
      box(x * 2, 4.27, 1.26, 0.99, 0.43, 0.33, light);
    }
    banner(-0.8, 6.07, -0.9);
  }
  function wheel() {
    layer(1);
    box(0, 0.56, -0.93, 5.21, 0.72, 2.84, dark);
    layer(2);
    for (const k of sides)
      part(
        0,
        4.19,
        -0.87,
        () => {
          box(0, -1.79, 0, 0.43, 4.04, 1.2, brass);
        },
        (g) => (g.rotation.z = k * 0.41),
      );
    for (let j = 0; j < 8; j++) {
      layer(j % 2 ? 4 : 3);
      const angle = (t) => (j * Math.PI) / 4 + t * 0.32;
      part(
        0,
        4.19,
        0,
        () => {
          box(0, 1.51, 0, 0.2, 3, 0.29, dark);
          box(0, 2.87, 0, 2.51, 0.33, 0.44, color);
          box(0, 2.87, 0.23, 0.26, 0.26, 0.12, light);
        },
        (g, t) => (g.rotation.z = angle(t)),
      );
      layer(j % 2 ? 6 : 5);
      part(
        0,
        4.19,
        0.51,
        () => {
          box(0, 0, 0, 0.98, 0.86, 0.94, j % 2 ? mint : brass);
          box(0, 0.14, 0.47, 0.69, 0.4, 0.1, light);
          box(0, 0.51, 0, 1.16, 0.18, 1.13, snow);
        },
        (g, t) =>
          g.position.set(-3.07 * Math.sin(angle(t)), 4.19 + 3.07 * Math.cos(angle(t)), 0.51),
      );
    }
    layer(3);
    box(0, 4.19, 0.36, 1.04, 1.04, 0.5, brass);
    box(0, 4.19, 0.68, 0.61, 0.61, 0.19, light);
  }
  ground();
  const build = {
    cabin,
    mill: () => tower(true),
    beacon: () => tower(false),
    train,
    balloon,
    fort,
    boat,
    stars: observatory,
    wheel,
    snow: () => snowPal(0, -0.76, 1.47, true),
  };
  build[id]();
  return layers;
}
