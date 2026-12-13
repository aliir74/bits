// Shared pixel tiles for the terrain, held block, hotbar and recipes.
const T = THREE;
const [
  PLANK,
  STONE,
  BRICK,
  GOLD,
  GRASS,
  LOG,
  LEAF,
  SAND,
  LIGHT,
  DIRT,
  WATER,
  BARK,
  SOD,
  PATH,
  ROOF,
  SNOW,
  TURQUOISE,
  MOSS,
  CORAL,
  BLOSSOM,
  LAPIS,
  COPPER,
  ICE,
  MARBLE,
  JADE,
  AMETHYST,
] = Array.from({ length: 26 }, (_, i) => i);
const materials = [
  "Planks",
  "Stone",
  "Brick",
  "Gold",
  "Grass",
  "Timber",
  "Leaves",
  "Sand",
  "Glow tiles",
  "Dirt",
  "Water",
  "Bark",
  "Sod",
  "Path",
  "Roof",
  "Snow",
  "Turquoise",
  "Moss brick",
  "Coral",
  "Blossom",
  "Star tile",
  "Copper",
  "Ice",
  "Marble",
  "Jade",
  "Amethyst",
];
const basics = [PLANK, LOG, GRASS, STONE, LEAF, SAND, BRICK, GOLD, LIGHT];
const specialties = [
  TURQUOISE,
  MOSS,
  CORAL,
  BLOSSOM,
  LAPIS,
  COPPER,
  ICE,
  MARBLE,
  JADE,
  AMETHYST,
];
const slots = [...basics];
const colors = [
  "#d49954",
  "#8d949b",
  "#bc6045",
  "#f4be3a",
  "#83bd44",
  "#b67b41",
  "#4b963c",
  "#ebce8d",
  "#ffb93a",
  "#95603b",
  "#3baed4",
  "#78432b",
  "#935733",
  "#d7a963",
  "#a53c35",
  "#f2f8ff",
  "#20afb0",
  "#66a35b",
  "#ed7862",
  "#fb96ae",
  "#3362a2",
  "#c36c40",
  "#98dcfa",
  "#f4dfbc",
  "#2c9967",
  "#9664c7",
];
function surface(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return ctx;
}
function mapFor(canvas) {
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.NearestFilter;
  map.generateMipmaps = false;
  return map;
}
function tile(type) {
  const g = surface(16);
  function paint(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  paint(0, 0, 16, 16, colors[type]);
  let seed = type + 43;
  function rnd(n) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  }
  if ([PLANK, BRICK, STONE, ROOF, MOSS, MARBLE, CORAL, COPPER].includes(type)) {
    const row = [STONE, MOSS, MARBLE].includes(type) ? 8 : 4;
    for (let y = 0; y < 16; y += row) {
      paint(0, y, 16, 1, "#fff3");
      paint(0, y + row - 1, 16, 1, "#270f0666");
      for (let x = ((y / row) % 2) * 4; x < 16; x += type === PLANK ? 16 : 8)
        paint(x, y, 1, row, "#30181966");
    }
  }
  if ([TURQUOISE, LAPIS, JADE, AMETHYST, ICE].includes(type)) {
    for (let d = 0; d < 16; d++) {
      paint(d, 0, 1, 1, "#ffffff88");
      paint(0, d, 1, 1, "#ffffff55");
      paint(15, d, 1, 1, "#031b4233");
      paint(d, 15, 1, 1, "#031b4255");
      if (type === ICE) {
        paint(d, (d + 4) % 16, 2, 1, "#fff7");
        paint(d, (d + 2) % 16, 1, 1, "#fff6");
      } else {
        const k = Math.abs(7.5 - d) - 0.5;
        paint(d, k, 1, 1, "#07295c55");
        paint(d, 15 - k, 1, 1, "#07295c55");
        if (k < 5) {
          const c = type === LAPIS ? "#ffd862" : "#ffffff70";
          paint(d, k + 3, 1, 1, c);
          paint(d, 12 - k, 1, 1, c);
        }
      }
    }
    if (type === LAPIS) {
      paint(7, 2, 2, 12, "#ffce53");
      paint(2, 7, 12, 2, "#ffce53");
      paint(6, 6, 4, 4, "#fff4b6");
    }
  }
  if (type === BLOSSOM)
    for (let i = 0; i < 53; i++)
      paint(
        rnd(16),
        rnd(16),
        2 + rnd(2),
        2,
        ["#ffccd3", "#dc5682", "#f787a9", "#ffebdb"][rnd(4)],
      );
  if (type === BARK)
    for (let i = 0; i < 36; i++)
      paint(rnd(16), rnd(16), 1, 2 + rnd(10), i % 2 ? "#2f1b1670" : "#efa95a56");
  if (type === LOG || type === GOLD || type === LIGHT) {
    for (let j = 0; j < 7; j += type === LOG ? 2 : 4) {
      const dark = type === LOG ? "#743e26" : type === GOLD ? "#cb791e" : "#8b461f";
      paint(j, j, 16 - 2 * j, 16 - 2 * j, dark);
      paint(
        j + 1,
        j + 1,
        14 - 2 * j,
        14 - 2 * j,
        type === LOG ? "#dc9958" : type === LIGHT ? "#ffed86" : "#ffd762",
      );
    }
    if (type === LIGHT) paint(5, 5, 6, 6, "#fffbd7");
  }
  if (type === SOD) for (let x = 0; x < 16; x++) paint(x, 0, 1, 3 + rnd(4), colors[GRASS]);
  if (type === LEAF)
    for (let i = 0; i < 65; i++)
      paint(rnd(16), rnd(16), 2 + rnd(2), 2, ["#193f2f85", "#a7d64390", "#0d512564"][rnd(3)]);
  for (let i = 0; i < 85; i++)
    paint(
      rnd(16),
      rnd(16),
      type === WATER ? 5 : type === PLANK ? 3 : 1 + rnd(2),
      1,
      i % 2 ? "#ffffff21" : "#421c171c",
    );
  return g.canvas;
}
const tiles = colors.map((_, i) => tile(i));
const atlasWidth = 32;
const atlas = surface(16 * atlasWidth, 16);
tiles.forEach((image, i) => atlas.drawImage(image, 16 * i, 0));
function faceType(type, axis) {
  if (type === LOG && axis !== 1) return BARK;
  if (type === GRASS && axis !== 1) return SOD;
  return type;
}
function icon(type) {
  const g = surface(48);
  function side(tex, shade, ...transform) {
    g.setTransform(...transform);
    g.drawImage(tiles[tex], 0, 0);
    g.fillStyle = shade;
    g.fillRect(0, 0, 16, 16);
  }
  side(faceType(type, 0), "#1f08092b", 1.25, 0.625, 0, 1.4, 4, 12);
  side(faceType(type, 0), "#180e1a63", 1.25, -0.625, 0, 1.4, 24, 22);
  side(type, "#fff1", 1.25, 0.625, -1.25, 0.625, 24, 2);
  return g.canvas;
}
const sprites = {
  map: [
    "....dd.....d",
    "..dywydd.dyy",
    "dywgwyyydywy",
    "ygggwyggygwy",
    "ygwgwgggywwy",
    "ywwwwgyyygwy",
    "yggwgywwygwy",
    "ygwwgygwyyyd",
    "yywwwgggyd..",
    "d.dywyyd....",
    "...ddy......",
  ],
  star: [
    ".....y.....",
    "....ywy....",
    "....ywy....",
    "yyyywwwyyyy",
    ".ywwwwwwwy.",
    "..yywwwyy..",
    "...yyyyy...",
    "..yyyyyyy..",
    "..yyy.yyy..",
    ".yy.....yy.",
  ],
  book: [
    "....yyyyyyy..",
    "..yywwwwwwyd.",
    ".ywwwwwwwydd.",
    "dyyyyyyyyddd.",
    "dggggggggdwd.",
    "dggaaaaggywd.",
    "dggawaggdywd.",
    "dggawaggdywd.",
    "dggaaaaggywd.",
    "dggggggggdyd.",
    "dyyyyyyyydd..",
    ".dddddddd....",
  ],
  listen: [
    ".....w...y..",
    "....ww....y.",
    "...www.y...y",
    "wwwwww..y..y",
    "wwwwww..y..y",
    "wwwwww..y..y",
    "...www.y...y",
    "....ww....y.",
    ".....w...y..",
  ],
  home: [
    ".....yy.....",
    "....yyyy..w.",
    "...yyyyyy.w.",
    "..yyywwyyyw.",
    ".yyywwwwyyy.",
    "yyywwwwwwyyy",
    "..wwwwwwww..",
    "..wwwddwww..",
    "..wwwddwww..",
    "..wwwddwww..",
    "..wwwddwww..",
  ],
  help: [
    "....yyyy....",
    "..yywwwwyy..",
    ".ywwwddwwwy.",
    ".ywwdwwdwwy.",
    "ywwwwwwdwwwy",
    "ywwwwwdwwwwy",
    "ywwwwdwwwwwy",
    "ywwwwdwwwwwy",
    ".ywwwwwwwwy.",
    ".ywwwdwwwwy.",
    "..yywwwwyy..",
    "....yyyy....",
  ],
  look: [
    "yyyy....yyyy",
    "y..........y",
    "y..........y",
    "y....ww....y",
    ".....ww.....",
    "...wwwwww...",
    "...wwwwww...",
    ".....ww.....",
    "y....ww....y",
    "y..........y",
    "y..........y",
    "yyyy....yyyy",
  ],
  craft: [
    "...yyyyyy...",
    "..yddyyddy..",
    ".yyyyyyyyyy.",
    "yydyyyyyydyy",
    "yyyydyyydyyy",
    "dyyyyddyyyyd",
    "dddddddddddd",
    ".wwddwwddww.",
    ".wwddwwddww.",
    ".wwddddddww.",
    ".yy......yy.",
    ".yy......yy.",
  ],
};
function sprite(name) {
  const rows = sprites[name],
    g = surface(rows[0].length, rows.length);
  rows.forEach((line, y) =>
    [...line].forEach((c, x) => {
      if (c === ".") return;
      g.fillStyle = {
        w: "#fff1cf",
        d: "#37251e",
        g: "#509e86",
        a: "#255454",
        y: "#ffc75b",
      }[c];
      g.fillRect(x, y, 1, 1);
    }),
  );
  return g.canvas;
}
