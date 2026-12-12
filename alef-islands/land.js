const canvas = $("view"),
  renderer = new T.WebGLRenderer({ canvas, antialias: false });
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(72, 1, 0.045, 130),
  pos = camera.position;
camera.rotation.order = "YXZ";
scene.fog = new T.Fog(0xc4e7ec, 24, 49);
const cube = new T.BoxGeometry();
const ambient = new T.HemisphereLight(0xfff6de, 0xebc7bb, 1.65);
const sun = new T.DirectionalLight(0xffefcd, 1.85);
sun.position.set(6, 10, 4);
scene.add(ambient, sun);
const locations = [
  [0, 0],
  [-24, -11],
  [26, 8],
];
const AIR = -1,
  bottom = -6,
  maxHeight = 48,
  size = 16;
const lamps = new Map();
const chunks = new Map(),
  columns = new Map(),
  structures = new Map(),
  changed = new Map();
const [oldCuts, oldTrees] = read("alef.land", [[], []]);
const cuts = new Map(oldCuts),
  cleared = new Set(oldTrees);
function noise(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function protectedCell(x, z) {
  return (
    locations.some(([a, b]) => Math.abs(x - a) <= 2 && Math.abs(z - b) <= 2) ||
    (x === 0 && z === 10)
  );
}
function naturalHeight(x, z) {
  const hills =
    3 * Math.sin(x * 0.12) +
    2 * Math.cos(z * 0.18) +
    2 * Math.sin((x + z) * 0.083) +
    3;
  const plateau = Math.max(
    0,
    Math.min(1, (Math.max(Math.abs(x), Math.abs(z)) - 20) / 14),
  );
  const lake = Math.hypot(x - 10, z + 7);
  if (lake < 7) return -1;
  if (lake < 8) return 0;
  // A ridge above the lake, with a clear path to the three signs.
  const ridge =
    Math.max(0, 1 - Math.abs(z + 25) / 11) *
    Math.max(0, 1 - Math.abs(x - 4) / 22);
  return Math.max(
    -1,
    Math.round(plateau * hills + ridge * (9 + 3 * Math.cos(x * 0.55))),
  );
}
function height(x, z) {
  return cuts.get(x + "," + z) ?? naturalHeight(x, z);
}
function stamp(x, y, z, type) {
  const id = x + "," + z;
  if (!structures.has(id)) structures.set(id, []);
  structures.get(id).push([y, type]);
  if (type === LIGHT)
    lamps.set([x, y, z].join(), new T.Vector3(x + 0.5, y + 0.5, z + 0.5));
}
function cottage(cx, cz) {
  for (let i = -3; i <= 3; i++)
    for (let j = -2; j <= 2; j++) {
      const x = cx + i,
        z = cz + j;
      stamp(x, -1, z, STONE);
      if (Math.abs(i) === 3 || Math.abs(j) === 2) {
        for (let y = 0; y < 4; y++) {
          const corner = Math.abs(i) === 3 && Math.abs(j) === 2;
          const door = j === 2 && !i && y < 3;
          const window = y === 1 && (Math.abs(i) === 2 || !j);
          if (!door)
            stamp(
              x,
              y,
              z,
              corner ? LOG : window ? LIGHT : y === 0 ? STONE : PLANK,
            );
        }
      }
      if (Math.abs(j) === 2)
        for (let y = 4; y < 7 - Math.abs(i); y++) stamp(x, y, z, PLANK);
    }
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++) stamp(cx + i, 7 - Math.abs(i), cz + j, ROOF);
  for (let y = 4; y < 8; y++) stamp(cx - 2, y, cz - 1, STONE);
  stamp(cx, 3, cz + 3, LIGHT);
}
cottage(-8, -4);
for (let z = -13; z < 1; z++)
  for (let x = 8; x <= 10; x++) {
    stamp(x, 0, z, PLANK);
    if (x !== 9 && (z === -12 || z === -1)) {
      stamp(x, 1, z, LOG);
      stamp(x, 2, z, LIGHT);
    }
  }
for (let x = 24; x <= 28; x++)
  for (let y = 0; y < 4; y++)
    if (y === 3 || x === 24 || x === 28) stamp(x, height(26, 4) + y, 4, SNOW);
function treeAt(x, z) {
  if (protectedCell(x, z) || cleared.has(x + "," + z) || height(x, z) < 0)
    return false;
  if (
    (Math.abs(x) < 4 && z > -13 && z < 15) ||
    (x >= -13 && x <= -3 && z >= -9 && z <= 6) ||
    (x > 2 && x < 18 && z >= -15 && z <= 7)
  )
    return false;
  if (x === -14 && z === 0) return true;
  return noise(x, z) > (x < -12 ? 0.95 : 0.98);
}
function field(x, z) {
  if (x < -1 && x >= -8 && Math.abs(z - Math.round((x + 2) * 0.65) - 3) <= 1)
    return PATH;
  if (Math.abs(x) <= 1 && z >= 2 && z <= 16 && (x === 0 || noise(x, z) > 0.14))
    return PATH;
  if (Math.hypot(x - 10, z + 7) < 8) return SAND;
  if (height(x, z) >= 10) return SNOW;
  return GRASS;
}
function recordEdit(x, y, z, type) {
  const id = x + "," + z;
  if (!changed.has(id)) changed.set(id, new Map());
  changed.get(id).set(y, type);
  const key = [x, y, z].join();
  edits.set(key, type);
  if (type === LIGHT) lamps.set(key, new T.Vector3(x + 0.5, y + 0.5, z + 0.5));
  else lamps.delete(key);
}
if (!state) {
  for (const [x, y, z, type] of read("alef.blocks.v1", [])) {
    const key = [x, y, z].join();
    edits.set(key, type);
    if (type === LIGHT)
      lamps.set(key, new T.Vector3(x + 0.5, y + 0.5, z + 0.5));
    else lamps.delete(key);
  }
}
for (const [id, type] of edits) {
  const [x, y, z] = id.split(",").map(Number);
  recordEdit(x, y, z, type);
}
// A column stores all cells, so mining a wall at eye level can leave a roof above it.
function column(x, z) {
  const id = x + "," + z;
  if (columns.has(id)) return columns.get(id);
  const data = new Int8Array(maxHeight - bottom + 1).fill(AIR),
    h = height(x, z);
  data.fill(STONE, 0, h - bottom);
  data.fill(DIRT, Math.max(0, h - bottom - 3), h - bottom);
  data[h - bottom - 1] = field(x, z);
  if (naturalHeight(x, z) < 0) data[-1 - bottom] = WATER;
  for (let a = x - 2; a <= x + 2; a++)
    for (let b = z - 2; b <= z + 2; b++) {
      if (!treeAt(a, b)) continue;
      const base = height(a, b),
        distance = Math.abs(a - x) + Math.abs(b - z),
        seed = noise(b + 3, a);
      const tall = 4 + Math.floor(seed * 3);
      if (distance === 0) data.fill(LOG, base - bottom, base + tall - bottom);
      for (let j = -1; j <= 2; j++) {
        const y = base + tall + j;
        if (
          distance > (j === 2 ? 1 : j === -1 ? 2 : 3) ||
          data[y - bottom] !== AIR
        )
          continue;
        if (distance === 3 && noise(x + y, z) < 0.35) continue;
        data[y - bottom] = LEAF;
      }
    }
  for (const [y, type] of structures.get(id) ?? []) data[y - bottom] = type;
  for (const [y, type] of changed.get(id) ?? []) data[y - bottom] = type;
  columns.set(id, data);
  return data;
}
function cell(x, y, z) {
  if (y < bottom) return STONE;
  if (y > maxHeight) return AIR;
  return column(x, z)[y - bottom];
}
function isSolid(type) {
  return type !== AIR && type !== WATER;
}
function surfaceY(x, z) {
  const data = column(x, z);
  for (let i = data.length - 1; i >= 0; i--)
    if (data[i] !== AIR) return i + bottom + 1;
  return bottom;
}
// Each visible face uses one square from the shared texture atlas.
// Shade each vertex once. A lamp can light faces across a chunk boundary.
const nearestLights = Array.from(
  { length: 12 },
  () => new T.Vector3(0, -100, 0),
);
let lightCenter = "";
function updateLights() {
  const id = [
    Math.floor(pos.x / 2),
    Math.floor(pos.y / 2),
    Math.floor(pos.z / 2),
  ].join();
  if (id === lightCenter) return;
  lightCenter = id;
  const nearby = [...lamps.values()].filter(
    (p) => pos.distanceToSquared(p) < 32 * 32,
  );
  nearby.sort((a, b) => pos.distanceToSquared(a) - pos.distanceToSquared(b));
  nearestLights.forEach((v, i) =>
    nearby[i] ? v.copy(nearby[i]) : v.set(0, -100, 0),
  );
}
const terrainMaterial = new T.ShaderMaterial({
  vertexColors: true,
  uniforms: {
    tiles: { value: mapFor(atlas.canvas) },
    sunlight: { value: new T.Color() },
    mist: { value: scene.fog.color },
    lamps: { value: nearestLights },
  },
  vertexShader: `
 uniform vec3 sunlight;
 uniform vec3 lamps[12];
 varying vec2 tileUV;
 varying vec3 tint;
 varying float depth;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   depth=-p.z;
   tileUV=uv;
   float glow=0.;
   for(int i=0;i<12;i++){
     vec3 gap=position-lamps[i];
     glow=max(glow,1.-smoothstep(0.,22.,dot(gap,gap)));
   }
   vec3 warm=vec3(1.,.63,.31)*glow;
   tint=color*(sunlight+warm*(vec3(1.15)-sunlight));
   gl_Position=projectionMatrix*p;
 }`,
  fragmentShader: `
 uniform sampler2D tiles;
 uniform vec3 mist;
 varying vec2 tileUV;
 varying vec3 tint;
 varying float depth;
 void main(){
   vec3 shade=texture2D(tiles,tileUV).rgb*tint;
   gl_FragColor=vec4(mix(shade,mist,smoothstep(24.,49.,depth)),1.);
   #include <colorspace_fragment>
 }`,
});
const faces = [
  { n: [1, 0, 0], corners: [5, 1, 3, 7], shade: 0.91 },
  { n: [-1, 0, 0], corners: [0, 4, 6, 2], shade: 0.66 },
  { n: [0, 1, 0], corners: [6, 7, 3, 2], shade: 1.12 },
  { n: [0, -1, 0], corners: [0, 1, 5, 4], shade: 0.53 },
  { n: [0, 0, 1], corners: [4, 5, 7, 6], shade: 0.8 },
  { n: [0, 0, -1], corners: [1, 0, 2, 3], shade: 0.65 },
];
function generate(cx, cz) {
  const vertices = [],
    uv = [],
    shades = [],
    indices = [];
  for (let x = cx * size; x < (cx + 1) * size; x++)
    for (let z = cz * size; z < (cz + 1) * size; z++) {
      const data = column(x, z);
      const neighbors = [
        column(x + 1, z),
        column(x - 1, z),
        data,
        data,
        column(x, z + 1),
        column(x, z - 1),
      ];
      const n = noise(x, z);
      let overhead = false;
      for (let i = data.length - 1; i >= 0; i--) {
        const type = data[i];
        if (type === AIR) continue;
        const y = i + bottom;
        for (let f = 0; f < 6; f++) {
          const { corners, shade, n: normal } = faces[f];
          const other = neighbors[f][i + normal[1]] ?? AIR;
          if (isSolid(other) || other === type || (f === 3 && i === 0))
            continue;
          const base = vertices.length / 3;
          const tex =
            type === GRASS && f === 3
              ? DIRT
              : faceType(type, Math.floor(f / 2));
          let value = shade * (0.9 + n * 0.15);
          if (type === LIGHT) value = 1.04;
          else if (overhead) value *= 0.62;
          else if (f === 2 && type !== LEAF) {
            if (isSolid(neighbors[0][i + 1]) || isSolid(neighbors[4][i + 1]))
              value *= 0.76;
            if (isSolid(column(x + 2, z + 1)[i + 4])) value *= 0.55;
            if (type === GRASS && isSolid(neighbors[0][i + 2])) value *= 0.75;
          }
          for (let j = 0; j < 4; j++) {
            const c = corners[j],
              dy = (c >> 1) & 1;
            vertices.push(
              x + (c & 1),
              y + dy * (type === WATER ? 0.76 : 1),
              z + (c >> 2),
            );
            uv.push(
              (tex + (j === 1 || j === 2 ? 0.998 : 0.002)) / 16,
              j >= 2 ? 0.998 : 0.002,
            );
            shades.push(
              value,
              value * (type === LEAF ? 0.98 : 1),
              value * (type === LEAF ? 0.91 : 1),
            );
          }
          indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
        overhead = true;
      }
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, terrainMaterial);
  mesh.userData = { cx, cz };
  scene.add(mesh);
  chunks.set(cx + "," + cz, mesh);
}
function drop(key) {
  const mesh = chunks.get(key);
  if (!mesh) return;
  scene.remove(mesh);
  mesh.geometry.dispose();
  chunks.delete(key);
}
function change(x, y, z, type) {
  lightCenter = "";
  recordEdit(x, y, z, type);
  column(x, z)[y - bottom] = type;
  const dirty = new Set();
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [-2, -1],
  ])
    dirty.add([Math.floor((x + a) / size), Math.floor((z + b) / size)].join());
  for (const key of dirty)
    if (chunks.has(key)) {
      drop(key);
      generate(...key.split(",").map(Number));
    }
}
let lastChunk;
function stream() {
  const cx = Math.floor(pos.x / size),
    cz = Math.floor(pos.z / size),
    id = cx + "," + cz;
  if (lastChunk === id) return;
  lastChunk = id;
  for (const [key, mesh] of chunks)
    if (
      Math.abs(mesh.userData.cx - cx) > 3 ||
      Math.abs(mesh.userData.cz - cz) > 3
    )
      drop(key);
  for (const key of columns.keys()) {
    const [x, z] = key.split(",").map(Number);
    if (
      Math.abs(x - (cx + 0.5) * size) > size * 4 ||
      Math.abs(z - (cz + 0.5) * size) > size * 4
    )
      columns.delete(key);
  }
  for (let x = cx - 3; x <= cx + 3; x++)
    for (let z = cz - 3; z <= cz + 3; z++)
      if (!chunks.has(x + "," + z)) generate(x, z);
}
