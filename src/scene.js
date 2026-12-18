import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// Ashima 3D simplex noise
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const blobVertex = /* glsl */ `
uniform float uTime;
uniform float uDistort;
uniform float uFreq;
uniform vec3 uMouse;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
${NOISE}
float field(vec3 p){
  float n = snoise(p * uFreq + vec3(0.0, uTime * 0.22, uTime * 0.12));
  n += 0.35 * snoise(p * uFreq * 2.6 - vec3(uTime * 0.35));
  // local bulge toward the mouse
  float m = 1.0 - smoothstep(0.0, 1.4, distance(normalize(p), uMouse));
  return n * uDistort + m * 0.28;
}
vec3 displace(vec3 p){ return normalize(p) * (1.0 + field(p)); }
void main(){
  vec3 n = normalize(position);
  vec3 t = normalize(abs(n.y) > 0.99 ? cross(n, vec3(1.0,0.0,0.0)) : cross(n, vec3(0.0,1.0,0.0)));
  vec3 b = cross(n, t);
  float e = 0.006;
  vec3 p0 = displace(n);
  vec3 p1 = displace(n + t * e);
  vec3 p2 = displace(n + b * e);
  vec3 cr = cross(p1 - p0, p2 - p0);
  vec3 dn = dot(cr, cr) > 1e-12 ? normalize(cr) : n;
  if (dot(dn, n) < 0.0) dn = -dn;
  vNoise = field(n);
  vec4 mv = modelViewMatrix * vec4(p0, 1.0);
  vNormal = normalize(normalMatrix * dn);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const blobFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uRim;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
void main(){
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  float ndv = max(dot(n, v), 0.0);
  float fres = pow(1.0 - ndv, 2.6);
  vec3 base = mix(uColorA, uColorB, smoothstep(-0.25, 0.35, vNoise));
  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 1.1 + vNoise * 1.6 + uTime * 0.04));
  base = mix(base, irid * vec3(0.8, 0.55, 1.0), 0.32);
  vec3 L1 = normalize(vec3(0.6, 0.9, 0.7));
  vec3 L2 = normalize(vec3(-0.8, -0.3, 0.4));
  float diff = max(dot(n, L1), 0.0) * 0.7 + max(dot(n, L2), 0.0) * 0.25 + 0.18;
  float spec = pow(max(dot(reflect(-L1, n), v), 0.0), 48.0);
  vec3 col = base * diff + spec * 0.7 + uRim * fres * 1.25;
  gl_FragColor = vec4(clamp(col, 0.0, 4.0), 1.0);
}`;

const pointsVertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
attribute float aScale;
attribute vec3 aColor;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec3 p = position;
  float a = atan(p.z, p.x);
  float r = length(p.xz);
  a += uTime * (0.6 / (r + 1.5));
  p.x = cos(a) * r;
  p.z = sin(a) * r;
  p.y += sin(uTime * 0.6 + r * 1.3) * 0.08;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * aScale * uPixelRatio * (1.0 / -mv.z);
  vColor = aColor;
  vAlpha = 1.0 - smoothstep(4.0, 18.0, -mv.z);
}`;

const pointsFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = max(length(gl_PointCoord - 0.5), 0.02);
  float s = min(0.05 / d - 0.1, 2.0);
  if (s <= 0.0) discard;
  gl_FragColor = vec4(vColor * s * vAlpha * 0.7, 1.0);
}`;

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uShift: { value: 0.0015 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uShift; varying vec2 vUv;
    void main(){
      vec2 dir = vUv - 0.5;
      float d = length(dir);
      vec2 off = dir * uShift * (1.0 + d * 4.0);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      col *= 1.0 - smoothstep(0.25, 1.0, d * 1.25);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// Colour moods the scene drifts through while scrolling (one per section).
const MOODS = [
  { a: '#2a0a5e', b: '#b44dff', rim: '#7af0ff' },
  { a: '#0a1f5e', b: '#4d8bff', rim: '#ff6ad5' },
  { a: '#3d0a4a', b: '#ff4dc4', rim: '#9d7bff' },
  { a: '#062e3a', b: '#2de2e6', rim: '#b44dff' },
  { a: '#2a0a5e', b: '#b44dff', rim: '#ffffff' },
];

export function createScene(canvas) {
  const isMobile = matchMedia('(max-width: 768px)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const pr = Math.min(window.devicePixelRatio, isMobile ? 1.5 : 1.75);
  renderer.setPixelRatio(pr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor('#05030a');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#05030a', 0.06);
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7);

  // --- Blob -------------------------------------------------------------
  const blobUniforms = {
    uTime: { value: 0 },
    uDistort: { value: 0.32 },
    uFreq: { value: 1.25 },
    uMouse: { value: new THREE.Vector3(0, 0, 1) },
    uColorA: { value: new THREE.Color(MOODS[0].a) },
    uColorB: { value: new THREE.Color(MOODS[0].b) },
    uRim: { value: new THREE.Color(MOODS[0].rim) },
  };
  const blob = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, isMobile ? 48 : 96),
    new THREE.ShaderMaterial({ vertexShader: blobVertex, fragmentShader: blobFragment, uniforms: blobUniforms })
  );
  const blobGroup = new THREE.Group();
  blobGroup.add(blob);
  scene.add(blobGroup);

  // Wireframe cage + orbit rings
  const cage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.75, 1),
    new THREE.MeshBasicMaterial({ color: '#b44dff', wireframe: true, transparent: true, opacity: 0.12 })
  );
  blobGroup.add(cage);

  const ringMat = new THREE.MeshBasicMaterial({ color: '#c98bff', transparent: true, opacity: 0.85 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.006, 8, 200), ringMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.004, 8, 200), ringMat.clone());
  ring2.material.color.set('#7af0ff');
  ring1.rotation.set(1.2, 0.3, 0);
  ring2.rotation.set(-0.9, 0.6, 0.4);
  blobGroup.add(ring1, ring2);

  // Small satellites riding the rings
  const satGeo = new THREE.SphereGeometry(0.045, 16, 16);
  const sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: '#7af0ff' }));
  ring1.add(sat1);
  ring2.add(sat2);

  // --- Galaxy particles -------------------------------------------------
  const count = isMobile ? 3500 : 9000;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const scl = new Float32Array(count);
  const c1 = new THREE.Color('#b44dff');
  const c2 = new THREE.Color('#2de2e6');
  const c3 = new THREE.Color('#ff6ad5');
  const branches = 4;
  for (let i = 0; i < count; i++) {
    const r = 1.6 + Math.pow(Math.random(), 1.6) * 11;
    const branch = ((i % branches) / branches) * Math.PI * 2;
    const spin = r * 0.45;
    const rnd = () => Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.9 * (r * 0.25 + 0.3);
    pos[i * 3] = Math.cos(branch + spin) * r + rnd();
    pos[i * 3 + 1] = rnd() * 0.6;
    pos[i * 3 + 2] = Math.sin(branch + spin) * r + rnd();
    const mix = c1.clone().lerp(Math.random() < 0.5 ? c2 : c3, Math.min(r / 11, 1) * Math.random());
    col[i * 3] = mix.r;
    col[i * 3 + 1] = mix.g;
    col[i * 3 + 2] = mix.b;
    scl[i] = 0.4 + Math.random() * 1.2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  pGeo.setAttribute('aScale', new THREE.BufferAttribute(scl, 1));
  const pUniforms = { uTime: { value: 0 }, uSize: { value: 70 }, uPixelRatio: { value: pr } };
  const galaxy = new THREE.Points(
    pGeo,
    new THREE.ShaderMaterial({
      vertexShader: pointsVertex,
      fragmentShader: pointsFragment,
      uniforms: pUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  galaxy.rotation.x = 0.45;
  scene.add(galaxy);

  // Far star dust
  const dustCount = isMobile ? 600 : 1500;
  const dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dust[i * 3] = (Math.random() - 0.5) * 40;
    dust[i * 3 + 1] = (Math.random() - 0.5) * 40;
    dust[i * 3 + 2] = -Math.random() * 25 - 4;
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const stars = new THREE.Points(
    dGeo,
    new THREE.PointsMaterial({ color: '#d9c8ff', size: 0.04, transparent: true, opacity: 0.6, depthWrite: false })
  );
  scene.add(stars);

  // --- Post-processing --------------------------------------------------
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pr);
  composer.addPass(new RenderPass(scene, camera));
  const finalPass = new ShaderPass(FinalShader);
  composer.addPass(finalPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.5, 0.5, 0.55);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // --- Interaction state -----------------------------------------------
  const mouse = new THREE.Vector2();
  const mouseSmooth = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const hitSphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  const tmp = new THREE.Vector3();
  let progress = 0;
  let velocity = 0;
  let velSmooth = 0;
  let intro = 0; // 0 → 1 once the loader finishes
  const anchor = { x: 1.6, y: 0, s: 1 };

  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.setSize(w, h);
  }
  window.addEventListener('resize', resize);

  const colA = new THREE.Color();
  const colB = new THREE.Color();
  const colR = new THREE.Color();
  function moodAt(p) {
    const f = p * (MOODS.length - 1);
    const i = Math.min(Math.floor(f), MOODS.length - 2);
    const t = f - i;
    colA.set(MOODS[i].a).lerp(new THREE.Color(MOODS[i + 1].a), t);
    colB.set(MOODS[i].b).lerp(new THREE.Color(MOODS[i + 1].b), t);
    colR.set(MOODS[i].rim).lerp(new THREE.Color(MOODS[i + 1].rim), t);
  }

  const clock = new THREE.Timer();
  function render() {
    clock.update();
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsed() * (reduced ? 0.3 : 1);

    mouseSmooth.lerp(mouse, 0.06);
    velSmooth += (velocity - velSmooth) * 0.08;
    const v = Math.min(Math.abs(velSmooth), 80) / 80;

    blobUniforms.uTime.value = t;
    pUniforms.uTime.value = t * 0.35;

    // Mouse → point on the blob surface
    raycaster.setFromCamera(mouse, camera);
    hitSphere.center.copy(blobGroup.position);
    if (raycaster.ray.intersectSphere(hitSphere, tmp)) {
      blob.worldToLocal(tmp);
      blobUniforms.uMouse.value.lerp(tmp.normalize(), 0.1);
    } else {
      blobUniforms.uMouse.value.lerp(tmp.set(0, 0, -3), 0.05);
    }

    // Scroll choreography: glide toward the anchor of the active section
    const p = progress;
    const ax = isMobile ? 0 : anchor.x;
    const ay = (isMobile ? 0.6 : anchor.y) + Math.sin(t * 0.6) * 0.08;
    blobGroup.position.x += (ax - blobGroup.position.x) * 0.045;
    blobGroup.position.y += (ay - blobGroup.position.y) * 0.045;
    const targetScale = (isMobile ? 0.75 : 1) * anchor.s * intro;
    const s = blobGroup.scale.x + (targetScale - blobGroup.scale.x) * 0.06;
    blobGroup.scale.setScalar(Math.max(s, 0.0001));
    blobGroup.rotation.z += (anchor.x * -0.08 - blobGroup.rotation.z) * 0.04;

    blob.rotation.y += dt * 0.15 + v * 0.05;
    blob.rotation.x = mouseSmooth.y * 0.3;
    cage.rotation.y -= dt * 0.08;
    cage.rotation.x += dt * 0.05;
    ring1.rotation.z += dt * 0.25;
    ring2.rotation.z -= dt * 0.18;
    sat1.position.set(Math.cos(t * 0.9) * 2.25, Math.sin(t * 0.9) * 2.25, 0);
    sat2.position.set(Math.cos(-t * 0.7 + 2) * 2.6, Math.sin(-t * 0.7 + 2) * 2.6, 0);

    blobUniforms.uDistort.value = 0.2 + v * 0.16 + Math.sin(t * 0.5) * 0.04;
    blobUniforms.uFreq.value = 0.95 + p * 0.8;

    moodAt(p);
    blobUniforms.uColorA.value.lerp(colA, 0.05);
    blobUniforms.uColorB.value.lerp(colB, 0.05);
    blobUniforms.uRim.value.lerp(colR, 0.05);
    ringMat.color.lerp(colB, 0.03);
    cage.material.color.lerp(colB, 0.03);

    galaxy.rotation.y = p * Math.PI * 1.2;
    galaxy.rotation.x = 0.45 + p * 0.6;
    stars.position.y = p * 6;

    camera.position.x += (mouseSmooth.x * 0.45 - camera.position.x) * 0.05;
    camera.position.y += (mouseSmooth.y * 0.3 - camera.position.y) * 0.05;
    camera.position.z = 7 + (1 - intro) * 6 - Math.sin(p * Math.PI) * 1.2;
    camera.lookAt(0, 0, 0);

    finalPass.uniforms.uShift.value = 0.001 + v * 0.0035;
    bloom.strength = 0.5 + v * 0.3;

    composer.render();
  }
  renderer.setAnimationLoop(render);

  return {
    setProgress: (p) => (progress = p),
    setVelocity: (v) => (velocity = v),
    setIntro: (v) => (intro = v),
    setAnchor: (a) => Object.assign(anchor, a),
    get intro() {
      return intro;
    },
  };
}
