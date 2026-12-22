import * as T from './vendor/three.js'

// Curtain geometry metadata matching shell.mjs window edges in order:
// [[-4.56, 1, .57], [.31, -1, .54], [1.65, 1, .33], [4.69, -1, .55]]
// Window centers from shell.mjs: living = -2.125, bedroom = 2.92.
const EDGES = [
  { x0: -4.56, side: 1, w: 0.57, center: -2.125, zone: 0, anchorShift: 0.0 },
  { x0: 0.31, side: -1, w: 0.54, center: -2.125, zone: 0, anchorShift: 0.0 },
  { x0: 1.65, side: 1, w: 0.33, center: 2.92, zone: 1, anchorShift: -0.045 },
  { x0: 4.69, side: -1, w: 0.55, center: 2.92, zone: 1, anchorShift: 0.0 },
]

const TAG_RE = /^(drape|sheer)([0-3])$/

export function parseCurtainTag(tag) {
  if (typeof tag !== 'string') return null
  const match = TAG_RE.exec(tag)
  if (!match) return null
  const isSheer = match[1] === 'sheer'
  const idx = Number(match[2])
  const e = EDGES[idx]
  const w0 = isSheer ? e.w + 0.23 : e.w
  const z0 = isSheer ? -2.835 : -2.632
  // Slight master-carrier overlap past the window center eliminates any center seam gap.
  const overlap = isSheer ? 0.035 : e.zone === 0 ? 0.045 : 0.04
  const xAnchorClosed = e.x0 + e.anchorShift
  const xTarget = e.center + e.side * overlap
  const wClosed = Math.abs(xTarget - xAnchorClosed)
  return {
    idx,
    isSheer,
    zone: e.zone,
    x0: e.x0,
    side: e.side,
    w0,
    z0,
    wClosed,
    anchorShift: e.anchorShift,
    xTarget,
  }
}

export function curtainUniforms(info, uvAttr, base, size) {
  let uMin = 1e9,
    uMax = -1e9,
    vMin = 1e9,
    vMax = -1e9
  const end = base + size
  for (let i = base; i < end; i++) {
    const u = uvAttr.getX(i),
      v = uvAttr.getY(i)
    if (u < uMin) uMin = u
    if (u > uMax) uMax = u
    if (v < vMin) vMin = v
    if (v > vMax) vMax = v
  }
  const uInv = 1 / Math.max(1e-5, uMax - uMin)
  const vInv = 1 / Math.max(1e-5, vMax - vMin)
  return {
    cGeom: { value: new T.Vector4(info.x0, info.side, info.w0, info.z0) },
    cTarget: { value: new T.Vector4(info.wClosed, info.anchorShift, info.isSheer ? 1 : 0, info.zone) },
    cUv: { value: new T.Vector4(uMin, uInv, vMin, vInv) },
  }
}

export function expandCurtainBounds(low, high, info) {
  const xA = info.x0 + info.anchorShift
  const xB = info.xTarget
  low.x = Math.min(low.x, xA - 0.06, xB - 0.06)
  high.x = Math.max(high.x, xA + 0.06, xB + 0.06)
  low.z = Math.min(low.z, info.z0 - 0.1)
  high.z = Math.max(high.z, info.z0 + 0.1)
}

export const curtainVertexShader = `
attribute vec2 lux;
attribute vec3 day,bulb;
uniform float drapeLiving,drapeBed;
uniform vec4 cGeom,cTarget,cUv;
varying vec3 p,n,dayV,bulbV;
varying vec2 tuv,lightUv;
varying float vCurtainT,vFoldNorm;
void main(){
 float rawT=clamp(mix(drapeLiving,drapeBed,cTarget.w),0.,1.);
 float isSheer=cTarget.z;
 float t=isSheer>.5?clamp(rawT*(1.35-.35*rawT),0.,1.):rawT;
 vec3 pos=position;
 vec3 nrm=normal;
 float foldNorm=0.;
 if(t>1e-4){
  float u=clamp((uv.x-cUv.x)*cUv.y,0.,1.);
  float v=clamp((uv.y-cUv.z)*cUv.w,0.,1.);
  float x0=cGeom.x;
  float side=cGeom.y;
  float w0=cGeom.z;
  float z0=cGeom.w;
  float wClosed=cTarget.x;
  float anchorShift=cTarget.y;

  float flare0=w0*.14*(1.-v);
  float xMean0=x0+side*u*(w0+flare0);
  float dX0=pos.x-xMean0;
  float dZ0=pos.z-z0;

  // Progressive unfolding along the ceiling track: leading pleats open first.
  float sinT=sin(3.14159265*t);
  float alpha=.28*sinT+.08*t;
  float uEff=u*(1.-alpha+alpha*u);
  float duEff=1.-alpha+2.*alpha*u;

  float wNow=mix(w0,wClosed,t);
  float flare1=.016*(1.-v)*sin(3.14159265*u);
  float omv=1.-v;
  // Top gliders pull slightly ahead of the heavy lower hem during travel.
  float pullLag=-.052*sinT*omv*omv*u;
  float xAnchor=x0+anchorShift*t;
  float xMean=xAnchor+side*(uEff*wNow+mix(u*flare0,flare1,t)+pullLag);

  // Relax horizontal pleat wobble as folds spread, keeping the meeting hem crisp.
  float leadMask=smoothstep(.84,1.,u)*t;
  float dXScale=mix(1.,.52,t)*(1.-.55*leadMask);
  pos.x=xMean+dX0*dXScale;

  // Unfold pleat Z depth, add master-carrier Z stagger to prevent overlap Z-fighting, and subtle motion billow.
  float zBaseScale=mix(1.,isSheer>.5?.46:.62,t)*(1.+.08*t*omv);
  float zScale=zBaseScale*(1.-.32*leadMask);
  float zStagger=side*(isSheer>.5?.013:.019)*leadMask;
  float billow=.015*sinT*sin(3.14159265*v)*sin(3.14159265*u);
  pos.z=z0+dZ0*zScale+zStagger+billow;

  // Gentle floor hem tension lift while pinning the ceiling track header.
  float omv2=omv*omv;
  pos.y=pos.y+.004*t*omv2*omv2;

  // Inverse-transpose Jacobian normal update for local (Jx, 1, Jz) stretch and vertical sweep shear.
  float dXdu0=max(.05,w0+flare0);
  float dXdu1=max(.05,duEff*wNow+mix(flare0,.016*omv*3.14159265*cos(3.14159265*u),t)-.052*sinT*omv*omv);
  float Jx=clamp(dXdu1/dXdu0,.4,8.);
  float Jz=max(.25,zScale);
  float dXdv0=-side*u*w0*.14;
  float dXdv1=side*(mix(-u*w0*.14,-.016*sin(3.14159265*u),t)+.104*sinT*omv*u);
  float shearY=(dXdv1-dXdv0)/2.804;
  nrm=normalize(vec3(nrm.x/Jx,nrm.y-(nrm.x/Jx)*shearY,nrm.z/Jz));

  foldNorm=clamp((pos.z-z0-zStagger)/max(.012,.058*zScale),-1.,1.);
 }
 vec4 wp=modelMatrix*vec4(pos,1.);
 p=wp.xyz;
 n=mat3(modelMatrix)*nrm;
 tuv=uv;lightUv=lux;
 dayV=day*day*6.;bulbV=bulb*bulb*4.;
 vCurtainT=t;
 vFoldNorm=foldNorm;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`

export const curtainFragHelpers = `
uniform vec4 cTarget;
varying float vCurtainT,vFoldNorm;
float curtainLamp(vec3 pos,vec3 N,vec3 lp,float pwr,float spot){
 vec3 d=lp-pos;
 float d2=dot(d,d);
 vec3 L=d*inversesqrt(max(d2,1e-4));
 float ndl=clamp((dot(N,L)+.30)/1.30,0.,1.);
 float cone=spot>0.?(L.y>0.?pow(L.y,spot):0.):1.;
 return pwr*ndl*cone/(d2+.32);
}
vec3 shadeCurtain(vec3 pos,vec3 N,vec3 normal0,vec3 bakedLight,float roomDrape){
 float blend=smoothstep(0.,.34,vCurtainT);
 if(blend<=1e-4)return bakedLight;
 float zone=cTarget.w;
 float isSheer=cTarget.z;
 float foldAO=.56+.44*(.5+.5*vFoldNorm);
 float pocketAO=.62+.38*(1.-smoothstep(2.62,2.86,pos.y));
 float hemAO=.84+.16*smoothstep(0.,.22,pos.y);
 float clothAO=foldAO*pocketAO*hemAO;

 // Window glass backing mask (fades over solid piers, header, and subtly behind vertical mullions).
 float winX,mullion,sunX;
 if(zone<.5){
  winX=smoothstep(-4.46,-4.34,pos.x)*(1.-smoothstep(.09,.21,pos.x));
  float m1=(pos.x+2.88)/.075,m2=(pos.x+1.37)/.075;
  mullion=1.-.14*(exp(-m1*m1)+exp(-m2*m2));
  sunX=(1.-smoothstep(-.85,.15,pos.x));
 }else{
  winX=smoothstep(1.55,1.66,pos.x)*(1.-smoothstep(4.38,4.50,pos.x));
  float m1=(pos.x-2.92)/.075;
  mullion=1.-.14*exp(-m1*m1);
  sunX=(1.-smoothstep(3.65,4.45,pos.x));
 }
 float winY=smoothstep(.06,.18,pos.y)*(1.-smoothstep(2.54,2.74,pos.y));
 float winMask=winX*winY*mullion;
 float sunBack=winMask*(1.-smoothstep(1.05,1.75,pos.y))*sunX;

 // Continuous analytic interior lamp lighting across the curtain (no center seam jump).
 float elecAmt=0.;
 if(zone<.5){
  elecAmt+=curtainLamp(pos,N,vec3(-3.83,2.89,-1.03),.85,2.4);
  elecAmt+=curtainLamp(pos,N,vec3(-.857,1.998,-1.684),.42,.9);
  elecAmt+=curtainLamp(pos,N,vec3(-3.94,1.442,1.705),.45,0.);
  elecAmt+=.055;
 }else{
  elecAmt+=curtainLamp(pos,N,vec3(4.362,.932,-1.834),.36,0.);
  elecAmt+=curtainLamp(pos,N,vec3(3.50,2.89,-1.76),.85,2.4);
  elecAmt+=curtainLamp(pos,N,vec3(4.362,1.222,1.042),.42,0.);
  elecAmt+=.065;
 }
 vec3 dynElec=vec3(1.,.669,.394)*elecAmt*clothAO*clamp(lamps,0.,1.)*mix(.56,1.95,dusk);

 float thin=.42+.58*abs(normal0.z);
 vec3 dynLight;
 if(isSheer>.5){
  vec3 roomBounce=mix(vec3(.24,.26,.28)*mix(1.,.35,roomDrape),vec3(.010,.016,.026),dusk)*clothAO;
  vec3 trans=mix(vec3(.8,.77,.7),vec3(.114,.145,.218),dusk)*(.53+.71*abs(normal0.z))*(.34+.66*winMask);
  trans+=vec3(.34,.27,.16)*sunBack*(1.-dusk)*thin;
  dynLight=(roomBounce+dynElec)*.265+trans;
 }else{
  vec3 skyTrans=vec3(.44,.40,.35)*winMask*thin;
  vec3 sunTrans=vec3(.64,.47,.28)*sunBack*thin;
  vec3 dayBounce=vec3(.28,.30,.31)*mix(1.,.30,roomDrape)*clothAO;
  vec3 dynDay=skyTrans+sunTrans+dayBounce;
  vec3 dynDusk=vec3(.014,.024,.044)*winMask*thin+vec3(.008,.013,.022)*clothAO;
  dynLight=mix(dynDay,dynDusk,dusk)+dynElec;
  // Subtle linen grain relief on closed drapes.
  vec3 aim=normalize(vec3(zone<.5?-2.125:2.92,1.35,-3.6)-pos);
  dynLight*=clamp(1.+dot(N-normal0,aim)*.75,.68,1.32);
 }
 return mix(bakedLight,dynLight,blend);
}`
