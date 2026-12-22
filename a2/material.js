import * as T from './vendor/three.js'
import {
  parseCurtainTag,
  curtainUniforms,
  expandCurtainBounds,
  curtainVertexShader,
  curtainFragHelpers,
} from './curtains.js'
const vtx = `
attribute vec2 lux;
attribute vec3 day,bulb;
varying vec3 p,n,dayV,bulbV;
varying vec2 tuv,lightUv;
void main(){
 vec4 wp=modelMatrix*vec4(position,1.);
 p=wp.xyz;n=mat3(modelMatrix)*normal;
 tuv=uv;lightUv=lux;
 dayV=day*day*6.;bulbV=bulb*bulb*4.;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`
export const finish = `
uniform float dusk,baking;
uniform vec2 viewport;
vec4 finishColor(vec3 col){
 if(baking>.5)return vec4(min(vec3(18.),col),1.);
 vec2 st=gl_FragCoord.xy/viewport-.5;
 float vigor=1.-dot(st,st)*.41;
 vec3 c=max(vec3(.0),col*vigor*mix(1.34,1.31,dusk));
 // Gentle shoulder for the sky and sunlit linen.
 c=(c*(2.2*c+.10))/(c*(2.1*c+.77)+.165);
 c=pow(clamp(c,0.,1.),vec3(.45455));
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,.9);
 c+=.0042*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 return vec4(c,1.);
}`
const makeFrag = (isCurtain) => `
varying vec3 p,n,dayV,bulbV;
varying vec2 tuv,lightUv;
uniform sampler2D albedoMap,normalMap,armMap,light0,light1;
uniform samplerCube reflectionA,reflectionB;
uniform vec3 base;
uniform float metal,rough,power,bump,kind,asset,arm,cloth,vert,sheer;
uniform float lamps,drapeLiving,drapeBed;
${finish}
${isCurtain ? curtainFragHelpers : ''}
vec3 nmap(vec3 N,vec2 st){
 vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 duv1=dFdx(st),duv2=dFdy(st);
 vec3 r1=cross(dp2,N),r2=cross(N,dp1);
 vec3 a=r1*duv1.x+r2*duv2.x,b=r1*duv1.y+r2*duv2.y;
 float f=inversesqrt(max(1e-15,max(dot(a,a),dot(b,b))));
 vec3 tex=texture2D(normalMap,st).xyz*2.-1.;
 return normalize(N*tex.z+(a*tex.x+b*tex.y)*f*bump);
}
vec3 refl(vec3 dir,float r){
 bool bedroom=p.x>1.49;
 vec3 center=bedroom?vec3(3.18,1.37,.57):vec3(-1.6,1.40,.47);
 vec3 pos=clamp(p,vec3(bedroom?1.5:-4.99,.002,-3.1),vec3(bedroom?4.99:1.48,2.926,2.988));
 vec3 t=max((vec3(bedroom?1.49:-5.,0.,-3.12)-pos)/dir,(vec3(bedroom?5.:1.49,2.93,3.)-pos)/dir);
 vec3 corrected=pos+min(min(t.x,t.y),t.z)*dir-center;
 float lod=clamp(7.8+log2(max(.002,r*r*.64)),0.,8.);
 return bedroom?textureLod(reflectionB,corrected,lod).rgb:textureLod(reflectionA,corrected,lod).rgb;
}
float roomCurtainLight(vec3 pos,out float sunMask,out vec3 bounceScale){
 float doorProx=smoothstep(.80,1.25,pos.z)*(1.-smoothstep(2.45,2.90,pos.z))*(1.-smoothstep(2.25,2.65,pos.y));
 float bedW=mix(smoothstep(1.42,1.56,pos.x),smoothstep(.25,2.75,pos.x),doorProx);
 float tL=clamp(drapeLiving,0.,1.),tB=clamp(drapeBed,0.,1.);
 float rDrape=mix(tL,tB,bedW);
 float inside=smoothstep(-2.98,-2.72,pos.z);
 if(inside<=.001||(tL<=1e-4&&tB<=1e-4)){
  sunMask=1.;bounceScale=vec3(1.);return rDrape;
 }
 bool isBed=pos.x>1.49;
 float tRoom=isBed?tB:tL;
 float tSheer=clamp(tRoom*(1.35-.35*tRoom),0.,1.);
 float dzD=max(0.,pos.z+2.632);
 float hitX=pos.x+dzD*.63;
 float hitXs=pos.x+max(0.,pos.z+2.835)*.63;
 float xL0=isBed?1.98:-3.92,xR0=isBed?4.08:-.28,xC=isBed?2.92:-2.125;
 float sL0=isBed?2.24:-3.68,sR0=isBed?3.84:-.52;
 float blur=.075+.032*dzD;
 float edgeL=mix(xL0,xC+blur,tRoom),edgeR=mix(xR0,xC-blur,tRoom);
 float gapD=smoothstep(edgeL-blur,edgeL+blur,hitX)*(1.-smoothstep(edgeR-blur,edgeR+blur,hitX))*(1.-smoothstep(.88,1.,tRoom));
 float sunD=mix(1.,gapD,smoothstep(0.,.05,tRoom));
 float sBlur=.09+.035*dzD;
 float sEdgeL=mix(sL0,xC+sBlur,tSheer),sEdgeR=mix(sR0,xC-sBlur,tSheer);
 float gapS=smoothstep(sEdgeL-sBlur,sEdgeL+sBlur,hitXs)*(1.-smoothstep(sEdgeR-sBlur,sEdgeR+sBlur,hitXs))*(1.-smoothstep(.88,1.,tSheer));
 float sunS=mix(1.,mix(.50,1.,gapS),smoothstep(0.,.05,tSheer));
 sunMask=mix(1.,sunD*sunS,inside);
 float nearW=smoothstep(-2.4,.9,pos.z);
 float centerDist=abs(pos.x-xC)/max(.5,.5*(xR0-xL0));
 float localCov=clamp(tRoom*mix(.72+.56*smoothstep(0.,1.,centerDist),1.,tRoom),0.,1.);
 float effCov=clamp(mix(mix(localCov,rDrape,nearW),rDrape,doorProx)*inside,0.,1.);
 float dayPass=mix(1.,.15,effCov);
 float duskPass=mix(1.,.18,effCov);
 vec3 linenTint=mix(vec3(1.),vec3(1.10,.99,.84),effCov*(1.-dusk));
 bounceScale=linenTint*mix(dayPass,duskPass,dusk);
 return rDrape;
}
void main(){
 vec2 st=vec2(tuv.x,mix(1.-tuv.y,tuv.y,asset));
 vec4 tile=texture2D(albedoMap,st);
 if(tile.a<.43)discard;
 vec3 diffuse=tile.rgb*base;
 vec3 normal0=normalize(n);
 vec3 N=bump>0.?nmap(normal0,st):normal0;
 if(!gl_FrontFacing){N=-N;normal0=-normal0;}
 vec3 V=normalize(cameraPosition-p);
 float ndv=clamp(dot(N,V),.0,1.);
 vec3 daylight=dayV,elec=bulbV;float sun=0.;
 if(vert<.5){
  vec4 mapDay=texture2D(light0,lightUv);vec3 a=mapDay.rgb,b=texture2D(light1,lightUv).rgb;sun=(1.-mapDay.a)*1.545455;
  daylight=6.*a*a;elec=4.*b*b;
 }
 float sunMask;vec3 bounceScale;
 float rDrape=roomCurtainLight(p,sunMask,bounceScale);
 float lampOn=clamp(lamps,0.,1.);
 vec3 direct=vec3(3.82,3.31,2.63)*sun;
 vec3 bounced=max(daylight-direct,vec3(0.));
 float sunEff=sun*sunMask;
 vec3 light=mix(bounced*bounceScale*vec3(1.69,1.85,2.01)+direct*sunMask*1.04+elec*lampOn*.56,bounced*bounceScale*vec3(.058,.105,.198)+elec*lampOn*1.95,dusk);
 float darkRoom=dusk*(1.-lampOn)*rDrape*smoothstep(-2.98,-2.6,p.z);
 light+=vec3(.0035,.0055,.009)*darkRoom*(.6+.4*max(0.,normal0.y));
 vec3 aim=normalize(vec3(-.4,.65,-3.6)-p);
 float relief=clamp(1.+dot(N-normal0,aim)*1.22,.48,1.52);
 light*=relief;
 if(sheer>.5){
  light=light*.265+mix(vec3(.8,.77,.7),vec3(.114,.145,.218),dusk)*(.53+.71*abs(normal0.z));
 }
 ${isCurtain ? 'light=shadeCurtain(p,N,normal0,light,rDrape);' : ''}
 if(kind>.5){
  vec3 leafDay=vec3(.12,.16,.09)*mix(1.,.16,rDrape);
  vec3 leafDusk=vec3(.04)*mix(.15+.15*(1.-rDrape),1.,lampOn);
  light+=mix(leafDay,leafDusk,dusk);
 }
 vec3 prop=texture2D(armMap,st).rgb;
 float m=arm==1.?prop.b:metal;
 float r=arm==1.?prop.g:arm==2.?rough+(prop.r-.5)*.2:rough;
 if(arm==1.)light*=.44+.56*prop.r;
 vec3 rgb=diffuse*light*(1.-m);
 if(baking<.5&&power==0.){
  vec3 dir=reflect(-V,N);
  if(r<.58&&sunEff>.05&&dusk<.5) {
   float lobe=pow(max(0.,dot(dir,normalize(vec3(.63,.59,-1.)))),min(300.,2./max(.006,r*r*r*r)));
   rgb+=vec3(1.,.84,.63)*sunEff*lobe*(1.-r)*.49;
  }
  float fresnel=pow(1.-ndv,5.);
  vec3 f0=mix(vec3(.037),diffuse,m);
  vec3 F=f0+(max(vec3(1.-r),f0)-f0)*fresnel;
  float occ=clamp(sqrt(max(0.,dot(light,vec3(.52,.9,.43)))),.05,1.);
  vec3 spec=refl(dir,r);
  rgb+=spec*F*occ*(1.-.75*r*r);
  if(cloth>.5){
   rgb+=light*sqrt(diffuse)*(.24*pow(1.-ndv,3.));
   float weave=.5*sin(tuv.x*801.+.3*sin(tuv.y*401.))+.5*sin(tuv.y*823.);
   float cutoff=1.-smoothstep(.0015,.005,length(fwidth(tuv)));
   rgb*=1.+weave*.083*cutoff;
  }
 }
 if(power>0.){
  float isLed=step(3.,power);
  float falloff=.27+.73*smoothstep(.0,1.,ndv);
  float dimWarm=sqrt(max(lampOn,0.));
  vec3 opalTint=mix(vec3(1.,.72,.42),vec3(1.,1.05,1.29),dimWarm);
  vec3 ledTint=mix(vec3(1.,.78,.52),vec3(1.),dimWarm);
  vec3 onRgb=mix(rgb*.09+power*base*opalTint*falloff*mix(1.,1.55,dusk),base*power*ledTint,isLed);
  if(lampOn<.999){
   vec3 offAlbedo=mix(vec3(.84,.82,.78),vec3(.68,.67,.65),isLed);
   vec3 offRgb=offAlbedo*light;
   if(baking<.5&&isLed<.5){
    vec3 dir=reflect(-V,N);
    float om=1.-ndv,fr=om*om*om*om*om;
    vec3 F=vec3(.045)+vec3(.55)*fr;
    float occ=max(clamp(sqrt(max(0.,dot(light,vec3(.52,.9,.43)))),.05,1.),mix(.42,.12,max(dusk,rDrape)));
    offRgb+=refl(dir,.26)*F*occ*.85;
   }
   rgb=mix(offRgb,onRgb,lampOn);
  }else{
   rgb=onRgb;
  }
 }
 gl_FragColor=finishColor(rgb);
}`
const frag = makeFrag(false),
  fragCurtain = makeFrag(true)
export function createRoom(config, tex, geometry) {
  const scene = new T.Scene()
  const uniform = (value) => ({ value })
  const common = {
    dusk: uniform(0),
    lamps: uniform(1),
    drapeLiving: uniform(0),
    drapeBed: uniform(0),
    baking: uniform(1),
    viewport: uniform(new T.Vector2(1, 1)),
    reflectionA: uniform(null),
    reflectionB: uniform(null),
    light0: uniform(tex.light0),
    light1: uniform(tex.light1),
  }
  const world = new T.Mesh(
    new T.SphereGeometry(48, 64, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...common, image: uniform(tex.sky) },
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;uniform sampler2D image;
 ${finish}
 void main(){
  vec3 dir=normalize(v-vec3(0.,3.,0.));
  vec2 uv=vec2(atan(dir.x,-dir.z)*.272+.515,.517-asin(dir.y)*.337);
  vec3 forest=texture2D(image,uv).rgb;
  vec3 sky=mix(forest*1.89+vec3(.062,.081,.096),forest*vec3(.104,.174,.29)+vec3(.014,.027,.044),dusk);
  gl_FragColor=finishColor(sky);
 }`,
    }),
  )
  scene.add(world)
  for (let group of config.meta) {
    const m = config.materials[group.mat]
    const curtain = parseCurtainTag(group.tag)
    let g = new T.BufferGeometry()
    g.setIndex(geometry.index)
    for (let [k, a] of Object.entries(geometry.attributes)) g.setAttribute(k, a)
    g.setDrawRange(group.index, group.count)
    const low = new T.Vector3(1e5, 1e5, 1e5),
      high = new T.Vector3(-1e5, -1e5, -1e5),
      v = new T.Vector3()
    for (let i = group.base; i < group.base + group.size; i++) {
      v.fromBufferAttribute(g.attributes.position, i)
      low.min(v)
      high.max(v)
    }
    const extraUniforms = curtain ? curtainUniforms(curtain, g.attributes.uv, group.base, group.size) : {}
    if (curtain) expandCurtainBounds(low, high, curtain)
    g.boundingSphere = new T.Box3(low, high).getBoundingSphere(new T.Sphere())
    const material = new T.ShaderMaterial({
      vertexShader: curtain ? curtainVertexShader : vtx,
      fragmentShader: curtain ? fragCurtain : frag,
      side: T.DoubleSide,
      uniforms: {
        ...common,
        ...extraUniforms,
        base: uniform(new T.Color(m.color)),
        metal: uniform(m.metal),
        rough: uniform(m.rough),
        power: uniform(m.glow || 0),
        bump: uniform(m.normal ? m.strength : 0),
        kind: uniform(+!!m.leaf),
        asset: uniform(+!!m.asset),
        arm: uniform(m.arm ? 1 : m.roughMap ? 2 : 0),
        cloth: uniform(+!!m.cloth),
        vert: uniform(+group.vert),
        sheer: uniform(+!!m.sheer),
        albedoMap: uniform(tex[m.map] || tex.white),
        normalMap: uniform(tex[m.normal] || tex.white),
        armMap: uniform(tex[m.arm || m.roughMap] || tex.white),
      },
    })
    g.boundingBox = new T.Box3(low, high)
    let mesh = new T.Mesh(g, material)
    mesh.userData.tag = group.tag == null ? '' : String(group.tag)
    scene.add(mesh)
  }
  // Thin glass reflects the room at grazing angles, with a stronger image at dusk.
  const glazing = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: common,
    vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;
  uniform samplerCube reflectionA,reflectionB;
  uniform float lamps;
  ${finish}
  void main(){
   if(baking>.5)discard;
   vec3 D=normalize(p-cameraPosition);D.z=-D.z;
   bool bed=p.x>1.49;
   vec3 center=bed?vec3(3.18,1.37,.57):vec3(-1.6,1.40,.47);
   vec3 hit=max((vec3(bed?1.49:-5.,0.,-3.2)-p)/D,(vec3(bed?5.:1.49,2.93,3.)-p)/D);
   vec3 dir=p+D*min(min(hit.x,hit.y),hit.z)-center;
   vec3 c=bed?textureLod(reflectionB,dir,1.23).rgb:textureLod(reflectionA,dir,1.23).rgb;
   float fresnel=.045+.72*pow(1.-max(0.,D.z),4.5);
   vec3 image=finishColor(c).rgb;
   float duskBoost=mix(.045,.126,clamp(lamps,0.,1.));
   gl_FragColor=vec4(image*vec3(.92,1.,.99),min(.65,fresnel+mix(.018,duskBoost,dusk)));
  }`,
  })
  for (let [x, w, n] of [
    [-2.125, 4.55, 3],
    [2.92, 3.04, 2],
  ])
    for (let k = 0; k < n; k++) {
      const sheet = new T.Mesh(new T.PlaneGeometry(w / n - 0.094, 2.47), glazing)
      sheet.position.set(x - w * 0.5 + ((k + 0.5) * w) / n, 1.381, -3.04 + 0.045 * (k % 2))
      scene.add(sheet)
    }
  // A restrained lens glow around visible diffusers.
  for (let [x, y, z, radius, strength] of [
    [4.362, 1.244, 1.042, 0.49, 0.18],
    [4.362, 0.911, -1.834, 0.51, 0.16],
    [-0.857, 2.009, -1.684, 0.34, 0.059],
    [-0.857, 2.009, -0.704, 0.34, 0.059],
    [-3.94, 1.45, 1.7, 0.49, 0.053],
  ]) {
    const glow = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        ...common,
        radius: uniform(radius),
        brightness: uniform(strength),
        zone: uniform(x > 1.49 ? 1 : 0),
      },
      vertexShader: `varying vec2 point;uniform float radius;void main(){
    point=position.xy;
    vec4 o=modelViewMatrix*vec4(0.,0.,0.,1.);
    o.xy+=point*radius;
    o.z+=radius*.33;
    gl_Position=projectionMatrix*o;
   }`,
      fragmentShader: `varying vec2 point;uniform float brightness,baking,dusk,lamps,drapeLiving,drapeBed,zone;void main(){
    float lampOn=clamp(lamps,0.,1.);
    if(lampOn<=.001||baking>.5)discard;
    float rDrape=clamp(mix(drapeLiving,drapeBed,zone),0.,1.);
    float a=max(0.,1.-length(point));
    gl_FragColor=vec4(1.,.72,.42,a*a*a*brightness*mix(.6,1.8,max(dusk,rDrape*.65))*lampOn*(1.-baking));
   }`,
    })
    let disk = new T.Mesh(new T.PlaneGeometry(2, 2), glow)
    disk.position.set(x, y, z)
    disk.renderOrder = 3
    scene.add(disk)
  }
  let targets = []
  function probe(r) {
    common.baking.value = 1
    common.reflectionA.value = common.reflectionB.value = null
    let i = 0
    for (let [x, y, z] of [
      [-1.6, 1.4, 0.47],
      [3.18, 1.37, 0.57],
    ]) {
      let target = (targets[i] ??= new T.WebGLCubeRenderTarget(256, {
        type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
        generateMipmaps: true,
        minFilter: T.LinearMipMapLinearFilter,
      }))
      let cube = new T.CubeCamera(0.035, 65, target)
      cube.position.set(x, y, z)
      cube.update(r, scene)
      i++
    }
    common.reflectionA.value = targets[0].texture
    common.reflectionB.value = targets[1].texture
    common.baking.value = 0
  }
  return { scene, common, probe }
}
