import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 2, 2), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  tiles: texM(P.labTiles(21), 4, 2), chalk: new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.chalkboard(), 1, 1) }),
  sign10: new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.signBoard('10%', 'MYTH?', '#243248', '#ffd84d', '#587ca6'), 1, 1) }),
  sign100: new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.signBoard('100%', 'ACTIVE!', '#1a3832', '#66f0c8', '#3fb896'), 1, 1) }),
  signMovie: new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.signBoard('100%', 'UNLOCK!', '#381532', '#ffd84d', '#ff4d6d'), 1, 1) }),
  signEff: new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.signBoard('GENIUS', 'EFFICIENT', '#162836', '#66f0c8', '#38b89a'), 1, 1) }),
  stone: texM(P.stone(4), 1, 1), grass: texM(P.grass(6), 60, 60), dirt: texM(P.dirt(7), 6, 30),
  plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }), labWhite: toon({ color: '#eef3f8' }), teal: toon({ color: '#3b9aa0' }),
  brainPink: toon({ color: '#f28ca0' }), brainDark: toon({ color: '#d86680' }), bedBlue: toon({ color: '#4278b8' }), pillow: toon({ color: '#f7f4ec' }),
  gold: toon({ color: '#f4c842' }), darkWall: toon({ color: '#2b3242' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world ----------
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };

// Ground grass plane
const ground = add(new THREE.PlaneGeometry(1600, 1600), M.grass, 0, -0.02, 0, world, { cast: false });
ground.rotation.x = -Math.PI / 2;

// --- ZONE A: SCIENCE LAB (x: -10 .. +10, z: -4 .. +4) ---
add(tbox(20, 0.24, 9, 4), M.tiles, 0, -0.12, 0.5, world, { cast: false });
add(tbox(20, 4.6, 0.4, 2), M.plaster, 0, 2.3, -4.1, world); // lab back wall
// Lab signs (toggle between 10% and 100% active)
const labSign10 = add(box(2.6, 1.6, 0.14), M.sign10, -2.6, 2.8, -3.82, world);
const labSign100 = add(box(2.6, 1.6, 0.14), M.sign100, -2.6, 2.8, -3.82, world);
labSign100.visible = false;

// 3D Cartoon Brain on Pedestal (x = 0, z = -1.2)
add(new THREE.CylinderGeometry(0.65, 0.8, 1.15, 16), M.marble, 0, 0.575, -1.2, world);
add(tbox(1.5, 0.14, 1.5, 1), M.marbleTop, 0, 1.2, -1.2, world);
const brainG = new THREE.Group(); brainG.position.set(0, 1.82, -1.2); world.add(brainG);
const brainLobes = [[-0.22, 0.05, 0.0, 0.34], [0.22, 0.05, 0.0, 0.34], [-0.18, 0.14, -0.22, 0.26], [0.18, 0.14, -0.22, 0.26], [-0.18, 0.12, 0.22, 0.26], [0.18, 0.12, 0.22, 0.26], [0, -0.15, -0.18, 0.22]];
for (const [bx, by, bz, br] of brainLobes) add(new THREE.SphereGeometry(br, 14, 12), M.brainPink, bx, by, bz, brainG);
// 14 Neuron nodes around the brain
const neuronMats = [], neuronMeshes = [];
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2, y = ((i % 3) - 1) * 0.22, r = 0.44;
  const nm = new THREE.MeshBasicMaterial({ color: '#ffd84d' });
  const m = add(new THREE.SphereGeometry(0.075, 10, 8), nm, Math.cos(a) * r, y + 0.05, Math.sin(a) * r * 0.85, brainG, { cast: false });
  neuronMats.push(nm); neuronMeshes.push(m);
}
// Red alarm beacon above lab
const beaconMat = new THREE.MeshBasicMaterial({ color: '#3a1a1a' });
const beacon = add(new THREE.SphereGeometry(0.24, 12, 10), beaconMat, 0, 3.85, -3.7, world, { cast: false });

// MRI Scanner Arch (x = 4.8, z = -1.1)
const mriG = new THREE.Group(); mriG.position.set(4.8, 0, -1.1); world.add(mriG);
add(tbox(2.4, 0.5, 2.2, 2), M.labWhite, 0, 0.25, 0, mriG);
const mriArch = add(new THREE.TorusGeometry(1.15, 0.28, 12, 28, Math.PI), M.labWhite, 0, 1.35, 0, mriG);
const scanRingMat = new THREE.MeshBasicMaterial({ color: '#44f0e8', transparent: true, opacity: 0.75 });
const scanRing = add(new THREE.TorusGeometry(0.95, 0.045, 8, 28), scanRingMat, 0, 1.35, 0, mriG, { cast: false });

// Energy Scale & Giant 20% Battery (x = -5.6, z = -1.1)
const scaleG = new THREE.Group(); scaleG.position.set(-5.6, 0, -1.1); world.add(scaleG);
add(tbox(1.8, 0.65, 1.2, 2), M.wood, 0, 0.325, 0, scaleG);
add(tbox(0.45, 0.35, 0.45, 1), M.iron, -0.55, 0.825, 0, scaleG); // tiny 2% weight
add(new THREE.CylinderGeometry(0.42, 0.42, 1.65, 16), M.darkWall, 0.45, 1.47, 0, scaleG); // battery shell
add(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), M.gold, 0.45, 2.36, 0, scaleG); // battery cap
const batFillMat = new THREE.MeshBasicMaterial({ color: '#52f288' });
const batFill = add(new THREE.CylinderGeometry(0.36, 0.36, 1.45, 14), batFillMat, 0.45, 1.45, 0, scaleG, { cast: false });

// --- ZONE B: COZY BEDROOM & STUDY (x: -26 .. -13, z: -4 .. +4) ---
add(tbox(13, 0.24, 9, 3), M.plank, -19.5, -0.12, 0.5, world, { cast: false });
add(tbox(13, 4.6, 0.4, 2), M.plaster2, -19.5, 2.3, -4.1, world);
// Bed (x = -22, z = -1.5)
add(tbox(2.4, 0.5, 3.2, 2), M.wood, -22, 0.25, -1.5, world);
add(tbox(2.2, 0.32, 3.0, 2), M.pillow, -22, 0.66, -1.5, world);
add(tbox(2.25, 0.36, 1.9, 2), M.bedBlue, -22, 0.68, -0.9, world);
// Nightstand + Lamp
add(tbox(0.8, 0.75, 0.8, 1), M.wood, -23.8, 0.375, -2.5, world);
add(new THREE.CylinderGeometry(0.08, 0.12, 0.35, 8), M.bronze, -23.8, 0.92, -2.5, world);
add(new THREE.ConeGeometry(0.28, 0.32, 12), M.gold, -23.8, 1.18, -2.5, world);
// Floating active sleep brain above bed
const sleepBrainG = new THREE.Group(); sleepBrainG.position.set(-22, 2.55, -1.5); world.add(sleepBrainG);
for (const [bx, by, bz, br] of brainLobes) add(new THREE.SphereGeometry(br * 0.75, 10, 8), M.brainPink, bx * 0.75, by * 0.75, bz * 0.75, sleepBrainG);
// Study Desk + Chalkboard (x = -16.5, z = -1.6)
add(tbox(2.6, 0.14, 1.4, 2), M.wood, -16.5, 0.95, -1.6, world);
for (const sx of [-1.1, 1.1]) for (const sz of [-0.55, 0.55]) add(tbox(0.12, 0.95, 0.12, 1), M.beamDark, -16.5 + sx, 0.475, -1.6 + sz, world);
add(tbox(0.55, 0.65, 0.42, 1), M.red, -15.6, 1.34, -1.6, world); // book stack
add(tbox(0.5, 0.28, 0.4, 1), M.bedBlue, -15.6, 1.8, -1.6, world);
add(box(3.2, 2.0, 0.14), M.chalk, -16.5, 2.5, -3.82, world); // chalkboard

// --- ZONE C: MOVIE STAGE & GENIUS DESK (x: +13 .. +28, z: -4 .. +4) ---
add(tbox(15, 0.24, 9, 3), M.stone, 20.5, -0.12, 0.5, world, { cast: false });
add(tbox(15, 4.6, 0.4, 2), M.darkWall, 20.5, 2.3, -4.1, world);
// Movie Stage (x = 17.5, z = -1.2)
add(new THREE.CylinderGeometry(2.0, 2.2, 0.35, 20), M.red, 17.5, 0.175, -1.2, world);
add(box(3.2, 2.0, 0.14), M.signMovie, 17.5, 2.7, -3.82, world);
const powerRingMat = new THREE.MeshBasicMaterial({ color: '#ffd84d', transparent: true, opacity: 0.85 });
const powerRing = add(new THREE.TorusGeometry(1.35, 0.08, 10, 32), powerRingMat, 17.5, 1.35, -1.2, world, { cast: false });
powerRing.rotation.x = Math.PI / 2;

// Genius Desk (x = 24.5, z = -1.2)
add(tbox(2.4, 0.14, 1.3, 2), M.beamDark, 24.5, 0.95, -1.2, world);
for (const sx of [-1.0, 1.0]) for (const sz of [-0.5, 0.5]) add(tbox(0.12, 0.95, 0.12, 1), M.iron, 24.5 + sx, 0.475, -1.2 + sz, world);
add(box(2.8, 1.75, 0.14), M.signEff, 24.5, 2.6, -3.82, world);
const effSphere = add(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshBasicMaterial({ color: '#66f0c8' }), 25.2, 1.38, -1.2, world, { cast: false });

// --- SURROUNDING CAMPUS & HILLS ---
const TEMPLE = new THREE.Vector3(62, 0, -40);
const houses = [];
const house = (x, z, w, d, h, rot, mat = M.plaster) => {
  const g = new THREE.Group(); g.position.set(x, DECK, z); g.rotation.y = rot; world.add(g);
  add(tbox(w, h, d, 2), mat, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.5, 1.8, 4), M.roof, 0, h + 0.9, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  add(box(0.9, 1.8, 0.1), M.door, 0, 0.9, d / 2 + 0.03, g, { cast: false });
  for (const s of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, s * w * 0.3, h * 0.62, d / 2 + 0.03, g, { cast: false });
  houses.push(g); return g;
};
const rh = P.rng(12);
[[-36, -16], [-44, 12], [-54, -22], [36, -18], [45, 14]].forEach(([x, z], i) =>
  house(x, z, 4 + rh() * 3, 4 + rh() * 2.5, 3.2 + rh() * 2.4, rh() * 0.6 - 0.3, i % 2 ? M.plaster : M.plaster2));
// trees
const cypress = (x, z, h = 7, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); add(new THREE.CylinderGeometry(0.15, 0.2, 1, 6), M.trunk, 0, 0.5, 0, g); const c = add(new THREE.SphereGeometry(1, 10, 10), M.cypress, 0, 0.9 + h / 2, 0, g); c.scale.set(0.95, h / 2, 0.95); return g; };
const pine = (x, z, h = 6, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); const t = add(new THREE.CylinderGeometry(0.2, 0.3, h, 6), M.trunk, 0, h / 2, 0, g); t.rotation.z = 0.08; const c = add(new THREE.SphereGeometry(1, 12, 8), M.pine, 0.3, h + 0.3, 0, g); c.scale.set(3.2, 1.1, 3.2); return g; };
const rt = P.rng(44);
for (let i = 0; i < 34; i++) { const x = -(24 + rt() * 70), z = (rt() - 0.5) * 120; if (Math.abs(z) < 5 && x > -60) continue; (i % 3 ? cypress : pine)(x, z, 5 + rt() * 4); }
for (let i = 0; i < 30; i++) { const x = 24 + rt() * 70, z = (rt() - 0.5) * 140; if (Math.abs(z) < 5 && x < 60) continue; if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 22) continue; (i % 3 ? cypress : pine)(x, z, 5 + rt() * 4); }
for (let i = 0; i < 8; i++) { const a = rt() * 6.28; cypress(TEMPLE.x + Math.cos(a) * 16, TEMPLE.z + Math.sin(a) * 14, 6 + rt() * 3, 13); }
for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; if (s < 0) { rt(); rt(); rt(); continue; } add(new THREE.SphereGeometry(0.9 + rt() * 0.8, 10, 8), M.bush, s * (21.5 + rt() * 12), DECK + 0.3, (rt() - 0.5) * 60, world).scale.y = 0.7; }
// rolling hills + mountains (far)
for (let i = 0; i < 16; i++) { const a = rt() * Math.PI * 2, d = 160 + rt() * 160; const h = add(new THREE.SphereGeometry(40 + rt() * 40, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -12, Math.sin(a) * d, world, { cast: false }); h.scale.y = 0.5 + rt() * 0.3; }
for (let i = 0; i < 14; i++) { const a = rt() * Math.PI * 2, d = 520 + rt() * 200, hh = 120 + rt() * 120, r_ = 110 + rt() * 70; const g = new THREE.Group(); g.position.set(Math.cos(a) * d, -5, Math.sin(a) * d); world.add(g); add(new THREE.ConeGeometry(r_, hh, 7), M.mount, 0, hh / 2, 0, g, { cast: false }); add(new THREE.ConeGeometry(r_ * 0.3, hh * 0.3, 7), M.snow, 0, hh * 0.86, 0, g, { cast: false }); }

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- helmet prop (3D) ----------
const helmet = new THREE.Group(); scene.add(helmet); helmet.visible = false;
{
  const inGeo = new THREE.SphereGeometry(0.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const uv = inGeo.attributes.uv, pos = inGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 - pos.getX(i) / 2.1, 0.5 - pos.getZ(i) / 2.1);
  add(inGeo, M.helmIn, 0, 0, 0, helmet);
  add(new THREE.SphereGeometry(1.0, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.helmOut, 0, 0, 0, helmet);
  const band = add(new THREE.TorusGeometry(1.0, 0.07, 8, 48), toon({ color: '#a88a4a' }), 0, 0.02, 0, helmet); band.rotation.x = Math.PI / 2;
  const crest = add(new THREE.CylinderGeometry(1.3, 1.3, 0.22, 32, 1, false, 0, Math.PI), toon({ color: '#8d4b3f' }), 0, 0.95, 0, helmet);
  crest.rotation.z = Math.PI / 2; crest.rotation.y = Math.PI / 2; crest.scale.set(1, 1, 0.6);
}

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  // 3D Brain gentle bob + rotation + neuron activation
  brainG.position.y = 1.82 + Math.sin(f * 0.08) * 0.06 + (S.brainShake ? Math.sin(f * 1.7) * 0.05 : 0);
  brainG.rotation.y = f * 0.015;
  const activeCount = S.brainPct >= 1 ? 14 : Math.max(1, Math.round(14 * S.brainPct));
  neuronMats.forEach((m, i) => {
    const on = i < activeCount;
    const pulse = 0.5 + 0.5 * Math.sin(f * (S.brainShake ? 0.9 : 0.22) + i * 1.1);
    m.color.set(S.brainShake ? (pulse > 0.5 ? '#ff3b30' : '#ffe04d') : (on ? '#ffd84d' : '#4a3d45'));
    neuronMeshes[i].scale.setScalar(on ? (0.9 + pulse * 0.45) : 0.55);
  });
  labSign10.visible = !S.show100;
  labSign100.visible = !!S.show100;
  // MRI scan ring sweep
  scanRing.position.z = Math.sin(f * 0.14) * 0.7;
  scanRingMat.opacity = S.scan ? 0.85 : 0.15;
  // Battery level
  const bf = Math.max(0.08, Math.min(1, S.bat ?? 0.2));
  batFill.scale.y = bf; batFill.position.y = 0.75 + 0.72 * bf;
  batFillMat.color.set(bf > 0.7 ? '#52f288' : '#ffd84d');
  // Sleep brain pulse
  sleepBrainG.rotation.y = f * 0.03;
  sleepBrainG.scale.setScalar(1 + 0.06 * Math.sin(f * 0.2));
  // Seizure alarm beacon
  beaconMat.color.set(S.alarm && ((f >> 2) % 2) ? '#ff2a2a' : '#3a1a1a');
  // Movie power ring
  powerRing.visible = (S.ring ?? 0) > 0.01;
  powerRing.scale.setScalar(S.ring ?? 1);
  powerRing.position.y = 1.35 + Math.sin(f * 0.25) * 0.12;
  powerRingMat.opacity = Math.min(0.9, S.ring ?? 0);
  // Genius sphere
  effSphere.position.y = 1.38 + Math.sin(f * 0.1) * 0.05;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const helmetState = (h) => {
  helmet.visible = !!h; if (!h) return;
  helmet.position.set(h.x, h.y, h.z); helmet.rotation.set(h.rx || 0, h.ry || 0, h.rz || 0); helmet.scale.setScalar(h.s || 0.17);
};

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  helmetState(W_.helmet);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
