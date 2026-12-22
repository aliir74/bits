// Operable wardrobe. left drives closet0 + closet1 (low x), right drives closet2 + closet3 (high x).
import * as T from './vendor/three.js'
import { finish } from './material.js'
import {
  resetSeed,
  Batch,
  bakeLight,
  ledRange,
  place,
  slab,
  rounded,
  surface,
  pipe,
  turned,
  drum,
  superellipse,
  rand,
  jitter,
  tau,
} from './wardrobe-kit.js'
const { sin, cos, abs, pow, max, min, PI: pi, sqrt } = Math
const rad = Math.PI / 180
// The case and doors as modelled in bedroom.mjs.
const X0 = 2.648,
  X1 = 4.998,
  Y0 = 0.008,
  Y1 = 2.918,
  Z0 = 2.442,
  Z1 = 2.988,
  MID = 3.8255
/** side -1: hinge on the low-x edge. Both kinds swing into the room, towards -z. slide is the concealed hinge's throw. */
export const doorSpecs = [0, 1, 2, 3].map((i) => {
  const c = 2.945 + i * 0.587,
    side = i % 2 ? 1 : -1
  return {
    tag: 'closet' + i,
    pair: i < 2 ? 'left' : 'right',
    side,
    x0: c - 0.292,
    x1: c + 0.292,
    y0: 0.06,
    y1: 2.88,
    front: 2.386,
    back: 2.436,
    pivot: [c + side * 0.292, 2.386],
    slide: i ? 0.036 : 0.016,
    maxAngle: 86 * rad,
    handle: [c - side * 0.24 - 0.0085, c - side * 0.24 + 0.0085, 2.338, 2.386],
  }
})
/** Rigid pose of door i at open fraction f: world = R(yaw) * p + offset. */
export function doorPose(i, f) {
  const d = doorSpecs[i],
    a = d.maxAngle * max(0, min(1, f)),
    yaw = -d.side * a,
    [px, pz] = d.pivot,
    c = cos(yaw),
    s = sin(yaw)
  // The hinge eases the free edges past each other, then throws the leaf clear of its neighbour or the wall.
  const k = max(0, min(1, (a / rad - 10) / 30)),
    shift = d.slide * k * k * (3 - 2 * k) - 0.0009 * sin(pi * min(1, a / rad / 10))
  return { yaw, x: px - (px * c + pz * s) - d.side * shift, z: pz - (pz * c - px * s) }
}
/** Plan-view corners [x,z] of each door slab and handle, for collision. */
export function doorFootprints(left, right) {
  return doorSpecs.map((d, i) => {
    const { yaw, x, z } = doorPose(i, i < 2 ? left : right),
      c = cos(yaw),
      s = sin(yaw)
    const quad = (a, b, n, f) =>
      [
        [a, n],
        [b, n],
        [b, f],
        [a, f],
      ].map(([X, Z]) => [X * c + Z * s + x, Z * c - X * s + z])
    return { tag: d.tag, door: quad(d.x0, d.x1, d.front, d.back), handle: quad(...d.handle) }
  })
}
const vertexShader = `
attribute vec3 tint;
attribute vec4 surf,bake;
varying vec3 p,n,shade;
varying vec2 st;
varying vec4 look,lit;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 p=w.xyz;n=mat3(modelMatrix)*normal;
 st=uv;shade=tint*tint;look=surf;lit=bake;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragmentShader = `
varying vec3 p,n,shade;
varying vec2 st;
varying vec4 look,lit;
uniform sampler2D albedoMap,normalMap;
uniform samplerCube reflectionB;
uniform vec2 open;
uniform float lamps,drapeBed,bump,weave;
${finish}
vec3 nmap(vec3 N){
 vec2 q=vec2(st.x,1.-st.y);
 vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 duv1=dFdx(q),duv2=dFdy(q);
 vec3 r1=cross(dp2,N),r2=cross(N,dp1);
 vec3 a=r1*duv1.x+r2*duv2.x,b=r1*duv1.y+r2*duv2.y;
 float f=inversesqrt(max(1e-15,max(dot(a,a),dot(b,b))));
 vec3 t=texture2D(normalMap,q).xyz*2.-1.;
 return normalize(N*t.z+(a*t.x+b*t.y)*f*bump);
}
vec3 refl(vec3 dir,float r){
 vec3 pos=clamp(p,vec3(1.5,.002,-3.1),vec3(4.99,2.926,2.988));
 vec3 d=dir+vec3(1e-5);
 vec3 t=max((vec3(1.49,0.,-3.12)-pos)/d,(vec3(5.,2.93,3.)-pos)/d);
 vec3 c=pos+min(min(t.x,t.y),t.z)*d-vec3(3.18,1.37,.57);
 return textureLod(reflectionB,c,clamp(7.8+log2(max(.002,r*r*.64)),0.,8.)).rgb;
}
void main(){
 vec3 diffuse=texture2D(albedoMap,vec2(st.x,1.-st.y)).rgb*shade;
 float r=look.x,m=look.y;
 vec3 N0=normalize(n);
 float inner=1.;
 if(!gl_FrontFacing){N0=-N0;inner=.32;}
 vec3 N=bump>0.?nmap(N0):N0;
 vec3 V=normalize(cameraPosition-p);
 float ndv=clamp(dot(N,V),0.,1.);
 float f=lit.w<.5?open.x:open.y;
 float mouth=smoothstep(0.,.8,f),on=smoothstep(.05,.42,f);
 // Irradiance measured on the original door fronts, through the same day and dusk mix as the room.
 vec3 day=vec3(.078,.077,.077)*mix(vec3(1.69,1.85,2.01),vec3(.058,.105,.198),dusk)*mix(vec3(1.),mix(vec3(.165,.149,.126),vec3(.18),dusk),clamp(drapeBed,0.,1.));
 vec3 room=day+vec3(.290,.174,.094)*mix(.56,1.95,dusk)*clamp(lamps,0.,1.);
 vec3 strip=vec3(1.,.735,.455)*on*mix(1.02,.94,dusk);
 float led=lit.x*lit.x*${ledRange.toFixed(1)};
 vec3 light=room*mouth*(lit.y*1.12+.17*lit.z)+strip*(led*.55+.105*lit.z*lit.z)+vec3(.0025);
 vec3 aim=normalize(vec3(p.x,1.5,1.5)-p);
 light*=clamp(1.+dot(N-N0,aim)*1.35,.45,1.55)*inner;
 vec3 rgb=diffuse*light*(1.-m);
 if(baking<.5){
  vec3 dir=reflect(-V,N),f0=mix(vec3(.037),diffuse,m);
  vec3 F=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-ndv,5.);
  rgb+=refl(dir,r)*F*mouth*(.08+.92*lit.y)*inner*(1.-.75*r*r);
  // The two strips of this bay, as line highlights.
  float side=lit.w<.5?2.669:3.838,far=lit.w<.5?3.813:4.977;
  float sharp=min(420.,2./max(.004,r*r*r*r));
  for(int i=0;i<2;i++){
   vec3 c=vec3(i==0?side:far,0.,2.470);
   vec2 h=c.xz-p.xz;
   float t=dot(h,dir.xz)/max(.02,dot(dir.xz,dir.xz));
   c.y=clamp(p.y+dir.y*max(t,0.),.70,2.38);
   rgb+=strip*F*pow(max(0.,dot(dir,normalize(c-p))),sharp)*min(1.,led*1.6)*(1.-r)*2.1*inner;
  }
  if(look.w>.5){
   rgb+=light*sqrt(diffuse)*(.24*pow(1.-ndv,3.));
   float w=.5*sin(st.x*801.+.3*sin(st.y*401.))+.5*sin(st.y*823.);
   rgb*=1.+w*weave*(1.-smoothstep(.0015,.005,length(fwidth(st))));
  }
 }
 if(look.z>.5)rgb=mix(vec3(.05,.047,.04)*(room*mouth*2.+.02),vec3(4.4,3.55,2.35)*(.4+.6*ndv),on);
 gl_FragColor=finishColor(rgb);
}`
const oak = { scale: 1.42, rough: 0.42 },
  lining = 0xb59d88,
  frame = 0x8a6a55,
  dark = 0x5d4438
const bronze = { color: 0x6a5a48, rough: 0.31, metal: 0.76 },
  brass = { color: 0xc5a577, rough: 0.3, metal: 0.88 }
const wool = { rough: 0.86, cloth: 1, scale: 0.36 },
  flax = { rough: 0.86, cloth: 1, scale: 0.5 }

export function buildWardrobe(prelit) {
  resetSeed()
  const wood = new Batch(),
    plain = new Batch(),
    woven = new Batch(),
    linen = new Batch()
  const bays = [0, 1].map(() => ({ list: [], strips: [] }))
  let bay = 0
  const solid = (...b) => bays[bay].list.push(b)
  const board = (x0, x1, y0, y1, z0, z1, color = lining, o = {}) => {
    wood.add(slab(x0, x1, y0, y1, z0, z1, o), { ...oak, color, bay })
    if (!o.ghost) solid(x0, y0, z0, x1, y1, z1)
  }
  const put = (batch, s, style, x = 0, y = 0, z = 0, yaw = 0) =>
    batch.add(place(s, x, y, z, yaw), { bay, ...style })
  const L = [2.668, 3.816],
    R = [3.835, 4.978],
    back = 2.962,
    face = 2.452,
    floor = 0.112,
    roof = 2.898
  // Carcass. The baked shell still supplies the outer flank and its own light.
  for (bay of [0, 1]) {
    const [a, b] = bay ? R : L,
      left = bay ? MID : X0 + 0.0015,
      right = bay ? X1 - 0.0015 : MID
    board(left, a, Y0 + 0.002, Y1 - 0.002, Z0 + 0.002, back, lining, { skip: '-x+z' })
    board(b, right, Y0 + 0.002, Y1 - 0.002, Z0 + 0.002, back, lining, { skip: '+x+z' })
    board(a, b, floor, roof, back, Z1 - 0.003, lining, { skip: '-x+x-y+y+z' })
    board(a, b, roof, Y1 - 0.002, Z0 + 0.002, back, lining, { skip: '-x+x+y+z' })
    board(a, b, floor - 0.022, floor, face, back, lining, { skip: '-x+x+z' })
    board(a, b, Y0 + 0.002, floor - 0.022, face + 0.045, face + 0.06, dark, { skip: '-x+x+y-y+z' })
    // Upright strips set into the leading edge of each side, clear of the doors.
    for (const [x, d] of [
      [a, 1],
      [b, -1],
    ]) {
      const y0 = 0.7,
        y1 = 2.38,
        i = bay ? 1 : 0
      put(
        plain,
        slab(min(x, x + d * 0.0012), max(x, x + d * 0.0012), y0 - 0.006, y1 + 0.006, 2.463, 2.4775, {
          cell: 3,
        }),
        { ...bronze, bay: i },
      )
      put(plain, slab(min(x, x + d * 0.0024), max(x, x + d * 0.0024), y0, y1, 2.4665, 2.474, { cell: 3 }), {
        color: 0xfff0d8,
        rough: 0.5,
        glow: 1,
        bay: i,
      })
      bays[i].strips.push({
        from: [x + d * 0.004, y0, 2.4702],
        to: [x + d * 0.004, y1, 2.4702],
        face: [d, 0, 0],
        gain: 0.8,
      })
    }
    // A level strip under the top shelf, which stays in view when the doors stand open.
    put(plain, slab(a + 0.02, b - 0.02, 2.4088, 2.41, 2.489, 2.5035, { cell: 3 }), bronze)
    put(plain, slab(a + 0.026, b - 0.026, 2.4076, 2.409, 2.4925, 2.5, { cell: 3 }), {
      color: 0xfff0d8,
      rough: 0.5,
      glow: 1,
    })
    bays[bay].strips.push({
      from: [a + 0.03, 2.4055, 2.496],
      to: [b - 0.03, 2.4055, 2.496],
      face: [0, -1, 0],
      gain: 0.5,
    })
    // Concealed hinge plates.
    for (const y of [0.24, 0.98, 1.94, 2.7])
      for (const [x, d] of [
        [a, 1],
        [b, -1],
      ])
        put(
          plain,
          rounded(0.005, 0.052, 0.03, 0.002, 1),
          { color: 0x9d9a94, rough: 0.32, metal: 0.85 },
          x + d * 0.0025,
          y,
          2.505,
        )
  }
  const shelf = (a, b, y, z = face + 0.02) => {
    board(a, b, y, y + 0.022, z, back, lining, { skip: '-x+x+z' })
    put(plain, slab(a, b, y + 0.002, y + 0.02, z - 0.0025, z, { cell: 0.1, skip: '+z' }), bronze)
  }
  const rail = (a, b, y, z = 2.712) => {
    put(plain, drum(0.0115, b - a, 'x', 18), bronze, (a + b) / 2, y, z)
    for (const x of [a + 0.004, b - 0.004]) put(plain, drum(0.024, 0.008, 'x', 24), bronze, x, y, z)
  }
  function hanger(x, y, z, yaw, wide = 0.187, bar = false) {
    const tone = { color: 0x9b7658, rough: 0.42, scale: 0.5 }
    const wing = surface(
      6,
      12,
      0.05,
      0.42,
      (u, v) => {
        const k = v * 2 - 1,
          a = u * tau,
          end = 1 - 0.55 * pow(abs(k), 9)
        return [
          0.0055 * cos(a) * end,
          -0.078 * pow(abs(k), 1.55) + (0.011 - 0.003 * abs(k)) * sin(a) * end,
          k * wide,
        ]
      },
      { ring: true },
    )
    put(wood, wing, tone, x, y - 0.066, z, yaw)
    put(
      plain,
      pipe(
        [
          [0, -0.056, 0],
          [0, -0.03, 0],
          [0, -0.014, 0.004],
          [0, -0.0085, 0.0145],
          [0, 0.006, 0.0155],
          [0, 0.0148, 0.004],
          [0, 0.0135, -0.009],
          [0, 0.006, -0.014],
        ],
        0.0021,
        5,
        14,
      ),
      { ...brass, rough: 0.25 },
      x,
      y,
      z,
      yaw,
    )
    if (bar) put(wood, drum(0.006, wide * 1.7, 'z', 10), tone, x, y - 0.155, z, yaw)
  }
  // Cloth hung from a shoulder line. Folds deepen with the drop and run through both faces.
  function garment(x, rod, z, o) {
    const {
      len = 0.76,
      wide = 0.186,
      thick = 0.02,
      flare = 0.04,
      waist = 0,
      sleeve = 0.57,
      style,
      batch,
      collar = 0.034,
      cuff = false,
      buttons = 0,
      buttonColor = 0xe8dfcd,
      open = 0.052,
      yaw = jitter(0.085),
      bar = false,
    } = o
    const ph = rand() * tau,
      q = rand() * tau,
      top = -0.052
    hanger(x, rod, z, yaw, wide - 0.006, bar)
    const body = (u, v, puff = 0) => {
      const a = u * tau,
        [c, s] = superellipse(a, 0.78),
        neck = 0.24
      let w, y, t
      if (v < neck) {
        const k = v / neck
        w = open + (wide - open) * pow(k, 0.86)
        y = top - 0.01 - 0.08 * pow(k, 1.7)
        t = thick * (0.62 + 0.38 * k)
      } else {
        const k = (v - neck) / (1 - neck)
        w = wide * (1 + flare * k - waist * sin(pi * min(1, k * 1.7)))
        y = top - 0.09 - (len - 0.09) * k
        t = thick * (1 + 0.22 * k)
      }
      const k = max(0, (v - 0.2) / 0.8),
        Z = c * w,
        amp = 0.0012 + 0.0082 * pow(k, 0.8)
      let X =
        s * (t + puff) +
        amp * (sin(Z * 47 + ph + 1.8 * k) + 0.5 * sin(Z * 83 + q - 2 * k)) +
        0.006 * sin(k * 2.2 + ph) * k
      if (v >= neck) y += 0.005 * sin(Z * 24 + ph) * k * k - 0.004 * s * k
      return [X, y, Z + 0.006 * sin(k * 3 + q) * k]
    }
    put(batch, surface(28, 14, wide * 4.2, len, body, { ring: true }), style, x, rod, z, yaw)
    solid(x - thick * 0.55, rod - len + 0.05, z - wide * 0.92, x + thick * 0.55, rod - 0.12, z + wide * 0.92)
    if (sleeve)
      for (const d of [-1, 1]) {
        const b = jitter(0.006),
          k0 = rand() * tau,
          lift = 0.0
        const arm = (u, v) => {
          const a = u * tau,
            e = pow(max(0, 1 - pow(1 - min(1, v / 0.1), 2)), 0.5),
            rx = (thick * 0.98 - 0.004 * v) * (0.5 + 0.5 * e),
            rz = (0.043 - 0.011 * v) * (0.28 + 0.72 * e)
          const zc = d * (wide - 0.03 + 0.02 * sin(min(1, v * 1.4) * pi * 0.5) - 0.004 * v),
            crease =
              0.0026 * sin(v * 31 + k0 + 2 * cos(a)) * sin(pi * min(1, v * 1.2)) +
              0.0018 * sin(v * 57 + q + a)
          return [
            cos(a) * (rx + crease) + b * v + 0.004 * sin(v * 4 + k0),
            top - 0.062 - sleeve * v + lift + 0.004 * d * sin(a),
            zc + sin(a) * (rz + crease),
          ]
        }
        put(batch, surface(10, 13, 0.2, sleeve, arm, { ring: true }), style, x, rod, z, yaw)
        if (cuff)
          put(
            batch,
            surface(
              10,
              2,
              0.2,
              0.055,
              (u, v) => {
                const [X, Y, Z] = arm(u, 0.905 + 0.1 * v),
                  [cx, , cz] = arm(0, 0.95),
                  [ex, , ez] = arm(0.5, 0.95),
                  mx = (cx + ex) / 2,
                  mz = (cz + ez) / 2
                return [mx + (X - mx) * 1.1, Y, mz + (Z - mz) * 1.07]
              },
              { ring: true },
            ),
            style,
            x,
            rod,
            z,
            yaw,
          )
      }
    if (collar) {
      put(
        batch,
        surface(
          16,
          4,
          0.26,
          0.07,
          (u, v) => {
            const a = u * tau,
              f = sin(pi * v),
              r = 1 + 0.16 * v
            return [
              cos(a) * (thick * 0.72 + 0.004) * r,
              top -
                0.012 +
                collar * (v < 0.45 ? v / 0.45 : 1 - ((v - 0.45) / 0.55) * (0.82 + 0.25 * max(0, -sin(a)))) +
                0.002 * f,
              sin(a) * (open * 1.02) * r,
            ]
          },
          { ring: true },
        ),
        style,
        x,
        rod,
        z,
        yaw,
      )
    }
    if (buttons) {
      const dir = rand() < 0.5 ? 1 : -1
      for (const s of [1, -1]) {
        const strip = (u, v) => {
          const w = 0.27 + v * 0.71,
            k = s > 0 ? 0.25 : 0.75
          const e = body(k + (u - 0.5) * 0.024, w, 0.0014)
          return e
        }
        put(batch, surface(1, 14, 0.026, len * 0.8, strip, { flip: s > 0 }), style, x, rod, z, yaw)
        if (s === dir)
          for (let i = 0; i < buttons; i++) {
            const e = body(0.25 * (s > 0 ? 1 : 3), 0.3 + (0.62 * i) / (buttons - 1), 0.003)
            put(
              plain,
              drum(0.0052, 0.0026, 'x', 8),
              { color: buttonColor, rough: 0.3 },
              x + e[0] * cos(yaw) + e[2] * sin(yaw),
              rod + e[1],
              z + e[2] * cos(yaw) - e[0] * sin(yaw),
            )
          }
      }
    }
  }
  function trousers(x, rod, z, style, len = 0.6) {
    const yaw = jitter(0.06),
      ph = rand() * tau
    hanger(x, rod, z, yaw, 0.18, true)
    put(
      woven,
      surface(
        12,
        18,
        0.5,
        len * 2,
        (u, v) => {
          // One length of cloth passes over the bar and falls on both sides.
          const s = v * 2 - 1,
            a = u * tau,
            k = abs(s),
            drop = pow(max(0, k - 0.035) / 0.965, 1),
            w = (0.098 + 0.012 * drop) * (1 - 0.0 * k)
          const cx = (k < 0.035 ? s / 0.035 : Math.sign(s)) * (0.0095 + 0.004 * drop),
            [c, q] = superellipse(a, 0.45)
          return [
            cx + q * (0.0042 + 0.001 * sin(w * c * 60 + ph)) + 0.003 * sin(c * 3 + ph) * drop,
            -0.147 +
              (k < 0.035 ? sqrt(1 - pow(s / 0.035, 2)) * 0.004 : 0) -
              drop * (len - (s > 0 ? 0.02 : 0)),
            c * w + 0.004 * sin(drop * 5 + ph),
          ]
        },
        { ring: true },
      ),
      { ...wool, ...style },
      x,
      rod,
      z,
      yaw,
    )
    solid(x - 0.012, rod - 0.147 - len + 0.03, z - 0.09, x + 0.012, rod - 0.15, z + 0.09)
  }
  function folded(x, y, z, w, d, colors, style, h = 0.036) {
    // z is the front edge of the pile
    for (const color of colors) {
      const H = h * (0.88 + 0.26 * rand()),
        W = w * (0.96 + 0.05 * rand()),
        D = d * (0.96 + 0.05 * rand()),
        sx = x + jitter(0.007),
        sz = z + rand() * 0.007,
        yaw = jitter(0.018)
      for (let l = 0; l < 2; l++) {
        const r = H / 4,
          ph = rand() * tau,
          y0 = y + r * (1 + 2 * l),
          inset = l ? 0 : 0.0035
        const s = surface(
          18,
          9,
          2 * D,
          W,
          (u, v) => {
            // Rows gather at the cut ends, which close with a soft square edge.
            const row = Math.round(v * 9),
              a = u * tau,
              [c, q] = superellipse(a, 0.52),
              e = [-0.985, -1, -0.98, -0.62, -0.2, 0.2, 0.62, 0.98, 1, 0.985][row],
              end = [0, 0.7, 1, 1, 1, 1, 1, 1, 0.7, 0][row]
            const Z = c * (D / 2 - inset),
              X = e * (W / 2 - inset - 0.006 * pow(abs(c), 8))
            const sag =
              0.0022 * sin(X * 13 + ph) * cos(Z * 9 + ph) + (q > 0 ? 0.002 * (1 - e * e) * (1 - c * c) : 0)
            return [X, y0 - y + q * r * end * 0.99 + (q > 0 ? sag * end : 0), Z]
          },
          { ring: true },
        )
        ;(style === flax ? linen : woven).add(place(s, sx, y, sz + D / 2, yaw), {
          ...style,
          color,
          bay,
          scale: style.scale,
        })
      }
      y += H
    }
    return y
  }
  const pile = (x, y, z, w, d, colors, style, h) => {
    const top = folded(x, y, z, w, d, colors, style, h)
    solid(x - w * 0.47, y, z + 0.008, x + w * 0.47, top - 0.004, z + d * 0.97)
    return top
  }
  function crate(x, y, z, w, h, d, color, batch = linen, style = flax) {
    // z is the front face
    const c = z + d / 2
    put(batch, rounded(w, h - 0.004, d, 0.005), { ...style, color }, x, y + (h - 0.004) / 2, c)
    put(batch, rounded(w + 0.007, h * 0.27, d + 0.007, 0.005), { ...style, color }, x, y + h - h * 0.135, c)
    put(plain, rounded(0.062, 0.032, 0.003, 0.001, 1), { ...brass, rough: 0.36 }, x, y + h * 0.38, z - 0.001)
    put(
      plain,
      rounded(0.052, 0.022, 0.003, 0.0008, 1),
      { color: 0xeee5d2, rough: 0.8 },
      x,
      y + h * 0.38,
      z - 0.0019,
    )
    solid(x - w / 2 + 0.002, y, z + 0.002, x + w / 2 - 0.002, y + h - 0.002, z + d - 0.002)
  }
  function shoe(x, y, z, yaw, color, s = 1, suede = 0.5) {
    const L = 0.285 * s,
      W = 0.047 * s,
      round = (k, n) => pow(max(0, 1 - pow(1 - min(1, k), n)), 1 / n)
    const foot = (k) => {
      // k 0 toe, 1 heel: half width and the inward sweep of the last
      const w =
        W *
        round(k / 0.2, 2.1) *
        round((1 - k) / 0.13, 2.3) *
        (1 - 0.2 * pow(sin(pi * max(0, min(1, (k - 0.3) / 0.62))), 2) - 0.1 * max(0, (k - 0.8) / 0.2))
      return [w, 0.007 * sin(k * pi) * s]
    }
    const m = yaw < 0 ? -1 : 1,
      rows = (v) => 0.5 - 0.5 * cos(pi * v)
    // sole and stacked heel
    put(
      plain,
      surface(
        16,
        14,
        0.12,
        L,
        (u, v) => {
          const k = rows(v),
            [w, b] = foot(k),
            a = u * tau,
            [c, q] = superellipse(a, 0.35)
          return [
            m * b + c * (w + (v === 0 || v === 1 ? 0.001 : 0.003)),
            0.008 + q * 0.0055 + 0.004 * pow(1 - k, 6),
            (k - 0.5) * (L + 0.007),
          ]
        },
        { ring: true },
      ),
      { color: 0x2b211b, rough: 0.5 },
      x,
      y + 0.004,
      z,
      yaw,
    )
    put(
      plain,
      surface(
        16,
        1,
        0.12,
        0.016,
        (u, v) => {
          const [c, q] = superellipse(u * tau, 0.7)
          return [c * W * 0.8, 0.012 * v + 0.0005, q * 0.032 * s]
        },
        { ring: true },
      ),
      { color: 0x2b211b, rough: 0.5 },
      x + sin(yaw) * L * 0.37,
      y,
      z + cos(yaw) * L * 0.37,
      yaw,
    )
    const rise = (k) =>
      s *
      (0.027 +
        0.027 * pow(max(0, min(1, (k - 0.08) / 0.4)), 1.4) -
        0.011 * sin(pi * max(0, min(1, (k - 0.46) / 0.44))))
    put(
      plain,
      surface(
        18,
        16,
        0.2,
        L,
        (u, v) => {
          const k = rows(v),
            [w, b] = foot(k),
            a = u * tau,
            [c, q] = superellipse(a, 0.72),
            h = rise(k) * round(k / 0.16, 2.4) * round((1 - k) / 0.035, 2)
          return [m * b + c * w * (q > 0 ? 1 - 0.2 * q * q : 1), 0.013 + max(0, q) * h, (k - 0.5) * L]
        },
        { ring: true },
      ),
      { color, rough: suede },
      x,
      y + 0.004,
      z,
      yaw,
    )
    // lining, seen through the opening, with a raised topline and a penny strap
    const at = (k, dx, lift) => [m * foot(k)[1] + dx, 0.0175 + rise(k) + lift, (k - 0.5) * L]
    put(
      plain,
      surface(
        18,
        4,
        0.1,
        0.1,
        (u, v) => {
          const a = u * tau,
            k = 0.715 + 0.2 * sin(a) * v
          return at(k, cos(a) * W * 0.56 * v, 0.0014 - 0.0008 * v)
        },
        { ring: true },
      ),
      { color: 0x4a3626, rough: 0.8 },
      x,
      y,
      z,
      yaw,
    )
    const ring = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * tau
      return at(0.715 + 0.207 * sin(a), cos(a) * W * 0.59, 0.0006)
    })
    put(plain, pipe(ring, 0.0028 * s, 5, 24), { color, rough: suede }, x, y, z, yaw)
    put(
      plain,
      surface(
        12,
        3,
        0.1,
        0.02,
        (u, v) => {
          const k = 0.385 + 0.075 * v,
            a = pi * (0.06 + 0.88 * u),
            w = foot(k)[0]
          return [
            m * foot(k)[1] + cos(a) * w * 0.99 * (1 - 0.2 * pow(sin(a), 2)),
            0.017 + pow(sin(a), 0.72) * rise(k) + 0.0022,
            (k - 0.5) * L,
          ]
        },
        { flip: false },
      ),
      { color, rough: suede * 0.8 },
      x,
      y + 0.002,
      z,
      yaw,
    )
    solid(x - 0.036, y, z - 0.12, x + 0.036, y + 0.05, z + 0.12)
  }
  const pair = (x, y, z, color, s, suede) => {
    shoe(x - 0.054, y, z, 0.05 + jitter(0.02), color, s, suede)
    shoe(x + 0.054, y, z, -0.05 + jitter(0.02), color, s, suede)
  }

  /* Low-x bay: long hanging over a drawer chest. */
  bay = 0
  const rod = 2.292,
    chest = 0.628
  shelf(L[0], L[1], 2.41)
  rail(L[0], L[1], rod)
  board(L[0], L[1], chest - 0.024, chest, 2.486, back, lining, { skip: '-x+x+z' })
  solid(L[0], floor, 2.5, L[1], chest - 0.024, back)
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 2; c++) {
      const h = (chest - 0.024 - floor - 0.009) / 2,
        w = (L[1] - L[0] - 0.009) / 2,
        x = L[0] + 0.003 + c * (w + 0.003),
        y = floor + 0.003 + r * (h + 0.003)
      board(x, x + w, y, y + h, 2.493, 2.511, 0xcab6a4, { skip: '+z', ghost: true })
      put(plain, rounded(0.19, 0.0085, 0.017, 0.003), bronze, x + w / 2, y + h - 0.032, 2.486)
    }
  put(plain, slab(L[0], L[1], floor, chest - 0.024, 2.511, 2.514, { cell: 0.3, skip: '+z-x+x-y+y' }), {
    color: 0x15110e,
    rough: 0.9,
  })
  const coat = (color, batch, s, o = {}) => ({ batch, style: { ...s, color }, ...o })
  const rack = [
    coat(0x3f3e39, woven, wool, {
      len: 1.13,
      thick: 0.027,
      sleeve: 0.63,
      flare: 0.09,
      collar: 0.046,
      buttons: 4,
      buttonColor: 0x231d18,
    }),
    coat(0xa98b67, woven, wool, {
      len: 1.1,
      thick: 0.027,
      sleeve: 0.62,
      flare: 0.08,
      collar: 0.046,
      buttons: 4,
      buttonColor: 0x3a2a1c,
    }),
    coat(0x6f6b57, woven, wool, {
      len: 0.8,
      thick: 0.024,
      sleeve: 0.6,
      waist: 0.05,
      buttons: 2,
      buttonColor: 0x2b231a,
    }),
    coat(0x33383d, woven, wool, {
      len: 0.79,
      thick: 0.024,
      sleeve: 0.6,
      waist: 0.05,
      buttons: 2,
      buttonColor: 0x191817,
    }),
    coat(0xd9cdb8, linen, flax, {
      len: 0.79,
      thick: 0.022,
      sleeve: 0.6,
      waist: 0.04,
      buttons: 2,
      buttonColor: 0x6d5236,
    }),
    coat(0xefe9dc, linen, flax, {
      len: 1.26,
      wide: 0.166,
      thick: 0.017,
      sleeve: 0,
      flare: 0.2,
      waist: 0.13,
      collar: 0,
      open: 0.075,
    }),
    coat(0x8d4a34, linen, flax, {
      len: 1.24,
      wide: 0.166,
      thick: 0.017,
      sleeve: 0,
      flare: 0.2,
      waist: 0.13,
      collar: 0,
      open: 0.075,
    }),
    coat(0xb8aa94, linen, flax, {
      len: 1.19,
      wide: 0.168,
      thick: 0.017,
      sleeve: 0.42,
      flare: 0.18,
      waist: 0.12,
      collar: 0.012,
    }),
    coat(0x5f6350, linen, flax, {
      len: 1.21,
      wide: 0.166,
      thick: 0.017,
      sleeve: 0,
      flare: 0.2,
      waist: 0.12,
      collar: 0,
      open: 0.075,
    }),
    coat(0xf3efe6, linen, flax, { len: 0.78, thick: 0.016, cuff: true, buttons: 7 }),
    coat(0xcfc3ae, linen, flax, { len: 0.77, thick: 0.016, cuff: true, buttons: 7 }),
    coat(0x8f9797, linen, flax, { len: 0.78, thick: 0.016, cuff: true, buttons: 7 }),
  ]
  let x = L[0] + 0.108
  const spare = (L[1] - L[0] - 0.216 - rack.reduce((s, g) => s + 2 * g.thick + 0.014, 0)) / rack.length
  rack.forEach((g, i) => {
    x += g.thick + 0.007
    garment(x, rod, 2.714, g)
    x += g.thick + 0.007 + spare * (0.75 + 0.5 * rand())
  })
  // On the chest: a weekend bag, a tray with small things, a pair of loafers.
  const bagX = 2.965,
    bagZ = 2.73
  put(
    plain,
    surface(
      40,
      20,
      1.1,
      0.34,
      (u, v) => {
        // Rows run up the sides, turn over a soft shoulder and meet at the zip.
        const a = u * tau,
          [c, q] = superellipse(a, 0.42),
          k = min(1, v / 0.72),
          t = max(0, (v - 0.72) / 0.28),
          foot = 1 - 0.07 * pow(1 - min(1, k / 0.16), 2),
          sag = 0.005 * sin(c * 6 + q * 2 + 1) * sin(pi * k)
        return [
          c * (0.198 * foot - 0.006 * k - 0.012 * t * t) + 0.003 * sin(k * 8 + c * 4) * k,
          0.184 * k + 0.034 * sin((t * pi) / 2) - 0.007 * (1 - c * c) * k,
          q * ((0.104 * foot - 0.016 * k * k + sag) * cos(((t * pi) / 2) * 0.985)),
        ]
      },
      { ring: true },
    ),
    { color: 0x7a4e33, rough: 0.47 },
    bagX,
    chest + 0.004,
    bagZ,
  )
  put(
    plain,
    pipe(
      [
        [-0.172, 0.219, 0],
        [0, 0.2125, 0],
        [0.172, 0.219, 0],
      ],
      0.0026,
      6,
      16,
    ),
    brass,
    bagX,
    chest + 0.003,
    bagZ,
  )
  for (const d of [-1, 1]) {
    put(
      plain,
      pipe(
        [
          [-0.085, 0.1, d * 0.108],
          [-0.083, 0.17, d * 0.101],
          [-0.07, 0.245, d * 0.08],
          [-0.035, 0.292, d * 0.06],
          [0.035, 0.292, d * 0.06],
          [0.07, 0.245, d * 0.08],
          [0.083, 0.17, d * 0.101],
          [0.085, 0.1, d * 0.108],
        ],
        0.0062,
        8,
        44,
      ),
      { color: 0x4c2f20, rough: 0.44 },
      bagX,
      chest + 0.004,
      bagZ,
    )
    for (const s of [-1, 1])
      put(plain, drum(0.0085, 0.004, 'z', 14), brass, bagX + s * 0.085, chest + 0.108, bagZ + d * 0.111)
  }
  solid(bagX - 0.19, chest, bagZ - 0.095, bagX + 0.19, chest + 0.19, bagZ + 0.095)
  const trayX = 3.345
  put(wood, rounded(0.27, 0.012, 0.2, 0.004), { ...oak, color: dark, scale: 0.8 }, trayX, chest + 0.006, 2.66)
  for (const [w, d, dx, dz] of [
    [0.27, 0.008, 0, -0.096],
    [0.27, 0.008, 0, 0.096],
    [0.008, 0.2, -0.131, 0],
    [0.008, 0.2, 0.131, 0],
  ])
    put(
      wood,
      rounded(w, 0.026, d, 0.0025),
      { ...oak, color: dark, scale: 0.8 },
      trayX + dx,
      chest + 0.013,
      2.66 + dz,
    )
  folded(trayX - 0.062, chest + 0.012, 2.6, 0.105, 0.115, [0xf0eadf, 0x8d4a34], flax, 0.016)
  // Wristwatch laid open, beside a scent bottle
  put(
    plain,
    pipe(
      [
        [-0.012, 0.02, -0.052],
        [0, 0.026, -0.032],
        [0, 0.029, 0],
        [0, 0.026, 0.032],
        [0.012, 0.02, 0.052],
      ],
      0.0062,
      6,
      20,
    ),
    { color: 0x3b2a20, rough: 0.55 },
    trayX + 0.045,
    chest,
    2.655,
    0.5,
  )
  put(plain, drum(0.0185, 0.0085, 'y', 28), { ...brass, rough: 0.22 }, trayX + 0.045, chest + 0.0355, 2.655)
  put(
    plain,
    drum(0.0155, 0.001, 'y', 28),
    { color: 0xeee7d8, rough: 0.25 },
    trayX + 0.045,
    chest + 0.0402,
    2.655,
  )
  put(
    plain,
    rounded(0.044, 0.066, 0.026, 0.005, 3),
    { color: 0x8b5c2f, rough: 0.13 },
    trayX + 0.094,
    chest + 0.045,
    2.715,
  )
  put(
    plain,
    drum(0.0105, 0.022, 'y', 18),
    { color: 0x1f1b18, rough: 0.25 },
    trayX + 0.094,
    chest + 0.089,
    2.715,
  )
  solid(trayX - 0.13, chest, 2.565, trayX + 0.13, chest + 0.02, 2.755)
  pair(3.625, chest, 2.672, 0x5a3523, 1, 0.36)
  // Above the rail
  crate(2.885, 2.432, 2.495, 0.36, 0.21, 0.33, 0xcdbfa8)
  crate(2.892, 2.642, 2.51, 0.325, 0.15, 0.3, 0x8b8370)
  put(
    woven,
    turned(
      [
        [0.0005, 0.118],
        [0.045, 0.121],
        [0.074, 0.115],
        [0.086, 0.1],
        [0.091, 0.065],
        [0.0975, 0.018],
        [0.104, 0.008],
        [0.135, 0.0045],
        [0.168, 0.011],
        [0.172, 0.0145],
        [0.168, 0.0135],
        [0.135, 0.0075],
        [0.102, 0.0095],
      ],
      44,
    ),
    { ...wool, color: 0x6f5f4d },
    3.31,
    2.432,
    2.66,
  )
  put(
    plain,
    turned(
      [
        [0.0932, 0.044],
        [0.0948, 0.043],
        [0.0988, 0.017],
        [0.0982, 0.015],
      ],
      44,
    ),
    { color: 0x2a221c, rough: 0.6 },
    3.31,
    2.432,
    2.66,
  )
  solid(3.22, 2.432, 2.57, 3.4, 2.55, 2.75)
  pile(3.635, 2.432, 2.52, 0.3, 0.34, [0xe9e1d2, 0xd8ccb6, 0x77735c], wool, 0.062)

  /* High-x bay: shelves beside a double hanging section. */
  bay = 1
  const div = [4.394, 4.412],
    A = [R[0], div[0]],
    B = [div[1], R[1]]
  board(div[0], div[1], floor, 2.41, 2.478, back, lining, { skip: '-y+y+z' })
  shelf(R[0], R[1], 2.41)
  const c = (A[0] + A[1]) / 2
  const levels = [0.5, 0.86, 1.19, 1.52, 1.85]
  levels.forEach((y) => shelf(...A, y, 2.486))
  // Lower basket drawers in woven leather tones
  for (const dx of [-0.137, 0.137]) {
    put(
      woven,
      rounded(0.255, 0.245, 0.36, 0.018, 3),
      { color: 0x9b7a55, rough: 0.8, cloth: 1, scale: 0.19 },
      c + dx,
      floor + 0.1235,
      2.7,
    )
    put(
      plain,
      rounded(0.255, 0.014, 0.36, 0.006),
      { color: 0x5d3a26, rough: 0.5 },
      c + dx,
      floor + 0.246,
      2.7,
    )
    put(
      plain,
      pipe(
        [
          [-0.038, 0.018, 0.002],
          [-0.03, -0.008, -0.014],
          [0.03, -0.008, -0.014],
          [0.038, 0.018, 0.002],
        ],
        0.0048,
        7,
        20,
      ),
      { color: 0x4c2f20, rough: 0.46 },
      c + dx,
      floor + 0.183,
      2.518,
    )
    solid(c + dx - 0.125, floor, 2.525, c + dx + 0.125, floor + 0.245, 2.875)
  }
  crate(c - 0.137, 0.522, 2.51, 0.25, 0.2, 0.36, 0xd6cab5)
  crate(c + 0.137, 0.522, 2.51, 0.25, 0.2, 0.36, 0xd6cab5)
  pile(c - 0.135, 0.882, 2.515, 0.235, 0.33, [0x45453f, 0x5a5a51, 0x77735c, 0x8c8872], wool, 0.052)
  pile(c + 0.135, 0.882, 2.515, 0.235, 0.33, [0xa48a6b, 0xc0a988, 0xd9c9ae], wool, 0.058)
  pile(c - 0.135, 1.212, 2.515, 0.235, 0.33, [0xf3efe6, 0xf3efe6, 0xe6ddcd, 0xe6ddcd, 0xd8ccb6], flax, 0.038)
  pile(c + 0.135, 1.212, 2.515, 0.235, 0.33, [0x8d4a34, 0xd8ccb6, 0xefe9dc, 0xefe9dc], flax, 0.042)
  pile(c - 0.125, 1.542, 2.515, 0.26, 0.34, [0xf4f0e8, 0xf4f0e8, 0xefe9dc], flax, 0.066)
  // A small ceramic and two books give the eye-level shelf a pause.
  put(
    plain,
    turned(
      [
        [0.0005, 0],
        [0.03, 0.001],
        [0.05, 0.018],
        [0.059, 0.05],
        [0.054, 0.085],
        [0.034, 0.112],
        [0.021, 0.124],
        [0.0195, 0.146],
        [0.024, 0.154],
        [0.021, 0.154],
        [0.016, 0.143],
        [0.0005, 0.12],
      ],
      40,
    ),
    { color: 0xd8cfbf, rough: 0.62 },
    c + 0.165,
    1.542,
    2.66,
  )
  solid(c + 0.125, 1.542, 2.62, c + 0.205, 1.64, 2.7)
  crate(c - 0.137, 1.872, 2.51, 0.25, 0.22, 0.36, 0x8b8370)
  crate(c + 0.137, 1.872, 2.51, 0.25, 0.22, 0.36, 0x8b8370)
  rail(...B, rod)
  rail(...B, 1.262)
  board(B[0], B[1], 1.352, 1.374, 2.486, back, lining, { skip: '-x+x+z' })
  put(plain, slab(B[0], B[1], 1.354, 1.372, 2.4835, 2.486, { cell: 0.1, skip: '+z' }), bronze)
  const shirts = [0xf4f1ea, 0xf4f1ea, 0xdcd2bf, 0x9aa3a5, 0x5b6257, 0xc7b59a, 0x373a3d]
  const step = (B[1] - B[0] - 0.17) / (shirts.length - 1)
  shirts.forEach((color, i) =>
    garment(
      B[0] + 0.085 + i * step + jitter(0.004),
      rod,
      2.714,
      coat(color, linen, flax, {
        len: 0.755 + 0.02 * rand(),
        thick: 0.0165,
        cuff: true,
        buttons: 7,
        buttonColor: i > 3 ? 0x4a4038 : 0xe8dfcd,
      }),
    ),
  )
  ;[0x3b3b37, 0x6a6656, 0xb9a98d, 0xd8ccb6, 0x4a3c33, 0x2f3439, 0x8d836f].forEach((color, i) =>
    trousers(B[0] + 0.085 + i * step + jitter(0.004), 1.262, 2.712, { color }, 0.57 + 0.02 * rand()),
  )
  // Shoes stand on a raised, slotted base.
  board(B[0], B[1], 0.25, 0.268, 2.5, back, lining, { skip: '-x+x+z' })
  put(plain, slab(B[0], B[1], 0.252, 0.266, 2.4975, 2.5, { cell: 0.1, skip: '+z' }), bronze)
  pair(B[0] + 0.147, 0.268, 2.67, 0x3a2a22, 1, 0.33)
  pair(B[1] - 0.147, 0.268, 2.67, 0x8a7154, 1, 0.78)
  pair(B[0] + 0.147, floor, 2.67, 0x1e1c1b, 1, 0.27)
  pair(B[1] - 0.147, floor, 2.67, 0xd9d0c0, 1, 0.55)
  crate(4.055, 2.432, 2.495, 0.38, 0.24, 0.35, 0xcdbfa8)
  crate(4.47, 2.432, 2.495, 0.38, 0.24, 0.35, 0xcdbfa8)
  pile(4.815, 2.432, 2.53, 0.26, 0.34, [0x5b6257, 0xb1a393, 0xe9e1d2], wool, 0.064)
  const boxed = bays.map((b) => ({ boxes: new Float64Array(b.list.flat()), strips: b.strips }))
  // The public archive carries light samples for this exact geometry.
  // Offline builds can regenerate them using the same deterministic model.
  let offset = 0
  return [
    ['wood', wood],
    ['plain', plain],
    ['woven', woven],
    ['linen', linen],
  ].map(([kind, batch]) => {
    const length = (batch.pos.length / 3) * 4
    const light = prelit ? prelit.subarray(offset, offset + length) : bakeLight(batch, boxed, Z0, 56)
    offset += length
    if (light.length !== length) throw new Error('Wardrobe lighting data is incomplete.')
    return { kind, geometry: batch.geometry(light) }
  })
}
/** Back and edges of a door, which the original bake left unlit against the case. */
function liner(d) {
  const b = new Batch(),
    bay = d.pair === 'left' ? 0 : 1,
    hinge = d.pivot[0]
  b.add(slab(d.x0, d.x1, d.y0, d.y1, d.front + 0.0022, d.back + 0.001, { cell: 0.09, skip: '-z' }), {
    ...oak,
    color: lining,
    bay,
  })
  const plate = (s, x, y, z, o) =>
    b.add(place(s, x, y, z), { bay, color: 0x9d9a94, rough: 0.32, metal: 0.85, ...o })
  for (const y of [0.24, 0.98, 1.94, 2.7]) {
    plate(drum(0.0175, 0.0022, 'z', 24), hinge - d.side * 0.034, y, d.back + 0.0018, {})
    plate(rounded(0.012, 0.05, 0.0022, 0.0008, 1), hinge - d.side * 0.034, y, d.back + 0.0019, {})
  }
  const light = []
  for (let i = 0; i < b.pos.length; i += 3) {
    const t = min(1, abs(b.pos[i] - hinge) / 0.584),
      y = b.pos[i + 1],
      n = b.nor[i + 2]
    const ends = min(1, 0.45 + min(y - 0.0, 2.95 - y) * 0.9)
    // Strip light grazes the hinge side; the free side sees more of the room.
    const led = (n > 0.5 ? 0.3 : 0.05) * pow(1 - t, 1.3) + 0.075,
      span = max(0, min(1, (y - 0.35) / 0.6)) * max(0, min(1, (2.8 - y) / 0.5))
    light.push(sqrt((led * (0.35 + 0.65 * span)) / ledRange), (0.34 + 0.42 * t) * ends, 0.55 + 0.3 * t, bay)
  }
  return b.geometry(light)
}
/** Same attributes and light, only the triangles that pass keep(centroid z, mean normal z). */
function trimmed(source, keep) {
  const g = new T.BufferGeometry(),
    { position: p, normal: n } = source.attributes,
    src = source.index
  for (const [k, a] of Object.entries(source.attributes)) g.setAttribute(k, a)
  const start = source.drawRange.start,
    total = src ? src.count : p.count,
    end = min(total, start + source.drawRange.count),
    out = []
  for (let i = start; i + 2 < end; i += 3) {
    const t = [0, 1, 2].map((k) => (src ? src.getX(i + k) : i + k))
    if (keep(t.reduce((s, j) => s + p.getZ(j), 0) / 3, t.reduce((s, j) => s + n.getZ(j), 0) / 3))
      out.push(...t)
  }
  g.setIndex(new T.BufferAttribute(Uint32Array.from(out), 1))
  g.boundingSphere = source.boundingSphere?.clone() ?? null
  return g
}
export function createWardrobe({ scene, common = {}, tex = {}, config }) {
  const root = new T.Group()
  root.name = 'wardrobe'
  root.visible = false
  const open = { value: new T.Vector2() },
    own = (k, v) => common[k] ?? { value: v }
  const base = {
    dusk: own('dusk', 0),
    baking: own('baking', 0),
    viewport: own('viewport', new T.Vector2(1, 1)),
    lamps: own('lamps', 1),
    drapeBed: own('drapeBed', 0),
    reflectionB: own('reflectionB', null),
    open,
  }
  const surfaceMaterial = (map, normal, bump, weave = 0) =>
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      uniforms: {
        ...base,
        albedoMap: { value: tex[map] || tex.white },
        normalMap: { value: tex[normal] || tex.white },
        bump: { value: tex[normal] ? bump : 0 },
        weave: { value: weave },
      },
    })
  const materials = {
    wood: surfaceMaterial('oak_veneer_01', 'oak_veneer_01N', 0.27),
    plain: surfaceMaterial('white', '', 0),
    woven: surfaceMaterial('poly_wool_herringbone', 'poly_wool_herringboneN', 0.62, 0.083),
    linen: surfaceMaterial('rough_linen', 'rough_linenN', 0.56, 0.083),
  }
  for (const { kind, geometry } of buildWardrobe(config?.wardrobeLight)) {
    const m = new T.Mesh(geometry, materials[kind])
    m.name = 'wardrobe-' + kind
    root.add(m)
  }
  // Warm spill on the boards in front of each open pair.
  const spill = new T.Mesh(
    new T.PlaneGeometry(X1 - X0, 1.13).rotateX(-pi / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: base,
      vertexShader: `varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 p;uniform vec2 open;uniform float baking,dusk;
  float pool(float a,float b,float f){return smoothstep(.05,.42,f)*smoothstep(a,a+.24,p.x)*(1.-smoothstep(b-.24,b,p.x));}
  void main(){
   if(baking>.5)discard;
   float d=2.44-p.z,a=pool(2.65,3.80,open.x)+pool(3.85,4.98,open.y);
   a*=exp(-2.1*d)*smoothstep(0.,.10,d)*(1.-smoothstep(.62,1.13,d));
   gl_FragColor=vec4(vec3(.92,.58,.30)*a*mix(.15,.115,dusk),1.);
  }`,
    }),
  )
  spill.position.set((X0 + X1) / 2, 0.0035, 2.44 - 0.565)
  spill.renderOrder = 1
  spill.name = 'wardrobe-spill'
  root.add(spill)
  scene.add(root)
  // Tagged baked meshes: transforms and draw indexes change, shared vertex data never does.
  const tagged = {}
  scene.traverse((o) => {
    const t = o.isMesh && o.userData.tag
    if (t) (tagged[t] ??= []).push(o)
  })
  const missing = ['closetCase', ...doorSpecs.map((d) => d.tag)].filter((t) => !tagged[t])
  if (missing.length) console.warn('Wardrobe: missing tagged meshes ' + missing.join(', '))
  const swap = (mesh, keep) => ({ mesh, closed: mesh.geometry, open: trimmed(mesh.geometry, keep) })
  const shell = (tagged.closetCase || []).map((m) => swap(m, (z, n) => !(n < -0.5 && z < Z0 + 0.02)))
  const doors = doorSpecs.map((d, i) => {
    const skin = new T.Mesh(liner(d), materials.wood)
    skin.name = 'wardrobe-liner' + i
    skin.visible = false
    scene.add(skin)
    const parts = (tagged[d.tag] || []).map((mesh) => {
      const g = mesh.geometry,
        { start, count } = g.drawRange,
        p = g.attributes.position,
        end = min(g.index?.count ?? p.count, start + count)
      let lo = 1e9,
        hi = -1e9
      for (let k = start; k < end; k++) {
        const x = p.getX(g.index ? g.index.getX(k) : k)
        lo = min(lo, x)
        hi = max(hi, x)
      }
      const panel = hi - lo > 0.3,
        u = mesh.material.uniforms?.base
      return {
        ...(panel ? swap(mesh, (z, n) => n < -0.3) : { mesh, closed: g, open: g }),
        tone: u?.value?.isColor ? { u, color: u.value.clone() } : null,
      }
    })
    return { skin, parts }
  })
  // Two doors sharing one material must not fight over its tint.
  const users = new Map()
  for (const d of doors)
    for (const q of d.parts) if (q.tone) users.set(q.tone.u, (users.get(q.tone.u) || 0) + 1)
  for (const d of doors) for (const q of d.parts) if (q.tone && users.get(q.tone.u) > 1) q.tone = null
  const turnedAway = [0.12, 0.42, 0.42, 0.42],
    clamp = (v) => max(0, min(1, +v || 0))
  function update(left, right) {
    left = clamp(left)
    right = clamp(right)
    open.value.set(left, right)
    const any = left > 0 || right > 0
    root.visible = any
    for (const s of shell) s.mesh.geometry = any ? s.open : s.closed
    doors.forEach(({ skin, parts }, i) => {
      const f = i < 2 ? left : right,
        pose = doorPose(i, f),
        shown = f > 0
      // The other pair stays closed: its lining is hidden, but its baked faces must stay whole.
      skin.visible = shown
      for (const q of [{ mesh: skin }, ...parts]) {
        q.mesh.position.set(pose.x, 0, pose.z)
        q.mesh.rotation.set(0, pose.yaw, 0)
        q.mesh.updateMatrix()
        if (q.closed) q.mesh.geometry = shown ? q.open : q.closed
        // A face that turns to the wall or to its twin loses the light it was baked with.
        if (q.tone)
          q.tone.u.value
            .copy(q.mesh.userData.finishColor || q.tone.color)
            .multiplyScalar(1 - turnedAway[i] * sin(doorSpecs[i].maxAngle * f) ** 2)
      }
    })
  }
  update(0, 0)
  return {
    update,
    root,
    doors: doorSpecs,
    pose: doorPose,
    footprints: doorFootprints,
    pairs: { left: ['closet0', 'closet1'], right: ['closet2', 'closet3'] },
  }
}
