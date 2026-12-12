// Bhangarh Fort props & Rajasthan desert architecture: sandstone gate, multi-tier palace, ASI board,
// sadhu's hut & dhuni, dry stone baori well, and hand-held props (lantern, scroll, book, water pot, flashlight).
import * as THREE from 'three';
import {
  aimSun, buildDesert, contactShadow, fitSun, fitText, flame, glow, lambert, merge, paintedTexture, PALETTE, place,
  puffCloud, rng, roundedBox,
} from 'cutout';

export const BHANGARH_COLORS = {
  sandstone: '#d99a5b',
  sandstoneDark: '#b2743f',
  sandstoneLight: '#ecc08a',
  archShadow: '#3f261c',
  iron: '#2b2d38',
  wood: '#6b3e26',
  thatch: '#d8a64e',
  asiBlue: '#1854a8',
  asiRed: '#cf242a',
  asiWhite: '#f8f8f4',
  sadhuOrange: '#eb6b1c',
  royalGold: '#e3a832',
  historianSuit: '#2e4a78',
  guideGreen: '#2d7d5a',
  visitorTeal: '#2094a8',
  villagerRed: '#c84232',
};

const shadowMesh = (geo, mat, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

function stoneTexture() {
  return paintedTexture('bhangarh-stone', 512, 512, (ctx, w, h) => {
    const r = rng(109);
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * rh, cols = 4, cw = w / cols, off = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off;
        const v = Math.round(212 + r() * 34);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, w, 3);
    }
  });
}

/** Desert world stripped of American town clutter (shack, water tower, cacti, mailbox) so Rajasthan ruins own the frame. */
export function buildRajasthanDesert(world, { night = false, sunset = false, clear = [], haze = 0.0055 } = {}) {
  const d = buildDesert(world, { night, sunset, clear, haze });
  for (const k of ['shack', 'pad', 'tower', 'fence', 'crates', 'barrels', 'cacti', 'poles', 'sign', 'mailbox']) {
    if (d.items[k]) d.items[k].visible = false;
  }
  return d;
}

export function setupOutdoorSun(d, camA, camB, { center = [0, -2], radius = 24, az = 0.65, el = 0.55 } = {}) {
  fitSun(d.sun, center, radius);
  aimSun(d.sun, camA.pos, camA.look, { az, el });
  void camB;
}

/** Sandstone fort gateway with twin octagonal bastions, merlons, arch, and optional locked iron-barred doors. */
export function makeFortGate({ locked = false, scale = 1 } = {}) {
  const g = new THREE.Group();
  g.name = 'bhangarh-gate';
  const stoneTex = stoneTexture();
  const stoneMat = lambert(BHANGARH_COLORS.sandstone, { map: stoneTex });
  const darkMat = lambert(BHANGARH_COLORS.sandstoneDark, { map: stoneTex });
  const trimMat = lambert(BHANGARH_COLORS.sandstoneLight);
  const voidMat = lambert(BHANGARH_COLORS.archShadow);

  const wallParts = [
    place(roundedBox(2.3, 4.4, 1.5, 0.08), [-2.55, 2.2, 0]),
    place(roundedBox(2.3, 4.4, 1.5, 0.08), [2.55, 2.2, 0]),
    place(roundedBox(2.9, 1.5, 1.45, 0.08), [0, 3.65, 0]),
    place(new THREE.CylinderGeometry(1.15, 1.3, 4.8, 8), [-3.9, 2.4, 0.3]),
    place(new THREE.CylinderGeometry(1.15, 1.3, 4.8, 8), [3.9, 2.4, 0.3]),
    place(roundedBox(4.0, 3.4, 1.2, 0.06), [-6.6, 1.7, -0.4]),
    place(roundedBox(4.0, 3.4, 1.2, 0.06), [6.6, 1.7, -0.4]),
  ];
  // Crenellations along top parapet
  for (let x = -4.2; x <= 4.2; x += 0.84) {
    wallParts.push(place(roundedBox(0.52, 0.55, 0.45, 0.04), [x, 4.65, 0.48]));
  }
  g.add(shadowMesh(merge(wallParts), stoneMat));

  // Decorative arch & dark portal backing
  const trimParts = [
    place(roundedBox(8.2, 0.22, 1.65, 0.04), [0, 4.4, 0]),
    place(new THREE.CylinderGeometry(0.55, 0.65, 0.9, 6), [-3.9, 5.25, 0.3]),
    place(new THREE.CylinderGeometry(0.55, 0.65, 0.9, 6), [3.9, 5.25, 0.3]),
    place(new THREE.ConeGeometry(0.95, 0.95, 8), [-3.9, 5.95, 0.3]),
    place(new THREE.ConeGeometry(0.95, 0.95, 8), [3.9, 5.95, 0.3]),
  ];
  g.add(shadowMesh(merge(trimParts), trimMat));
  g.add(shadowMesh(place(new THREE.BoxGeometry(2.8, 2.95, 0.25), [0, 1.48, -0.35]), voidMat, false));
  g.add(shadowMesh(merge([
    place(new THREE.BoxGeometry(0.32, 2.95, 0.4), [-1.45, 1.48, 0.55]),
    place(new THREE.BoxGeometry(0.32, 2.95, 0.4), [1.45, 1.48, 0.55]),
    place(new THREE.BoxGeometry(3.2, 0.35, 0.45), [0, 2.95, 0.55]),
  ]), darkMat));

  if (locked) {
    const woodMat = lambert(BHANGARH_COLORS.wood);
    const ironMat = lambert(BHANGARH_COLORS.iron);
    g.add(shadowMesh(merge([
      place(roundedBox(1.28, 2.75, 0.14, 0.03), [-0.66, 1.38, 0.35]),
      place(roundedBox(1.28, 2.75, 0.14, 0.03), [0.66, 1.38, 0.35]),
    ]), woodMat));
    const bars = [
      place(new THREE.BoxGeometry(2.5, 0.12, 0.08), [0, 1.05, 0.48]),
      place(new THREE.BoxGeometry(2.5, 0.12, 0.08), [0, 2.05, 0.48]),
      place(roundedBox(0.24, 0.3, 0.12, 0.03), [0, 1.25, 0.56]),
    ];
    for (let bx = -1.0; bx <= 1.0; bx += 0.33) {
      bars.push(place(new THREE.CylinderGeometry(0.03, 0.03, 2.7, 6), [bx, 1.38, 0.44]));
    }
    g.add(shadowMesh(merge(bars), ironMat));
  }
  g.scale.setScalar(scale);
  return g;
}

/** Multi-tier Bhangarh royal palace with animatable upper tiers (for "Imaratein oonchi huin"). */
export function makePalace({ scale = 1, ruined = false } = {}) {
  const g = new THREE.Group();
  g.name = 'bhangarh-palace';
  const tex = stoneTexture();
  const mat = lambert(BHANGARH_COLORS.sandstone, { map: tex });
  const darkMat = lambert(BHANGARH_COLORS.sandstoneDark, { map: tex });
  const trimMat = lambert(BHANGARH_COLORS.sandstoneLight);

  const base = shadowMesh(merge([
    place(roundedBox(8.4, 2.6, 4.4, 0.1), [0, 1.3, 0]),
    place(roundedBox(2.2, 3.0, 2.2, 0.08), [-3.6, 1.5, 0.8]),
    place(roundedBox(2.2, 3.0, 2.2, 0.08), [3.6, 1.5, 0.8]),
  ]), mat);
  g.add(base);

  // Dark arched windows on ground tier
  const winArr = [];
  for (let wx = -2.2; wx <= 2.2; wx += 1.1) {
    winArr.push(place(new THREE.BoxGeometry(0.55, 1.25, 0.12), [wx, 1.35, 2.2]));
  }
  g.add(shadowMesh(merge(winArr), lambert(BHANGARH_COLORS.archShadow), false));

  // Upper rising tiers (grouped so Shot 9 can animate height cleanly)
  const upper = new THREE.Group();
  const t1 = [place(roundedBox(6.4, 2.4, 3.4, 0.08), [0, 3.8, -0.1])];
  for (let wx = -1.8; wx <= 1.8; wx += 1.2) {
    t1.push(place(roundedBox(0.7, 0.18, 0.35, 0.02), [wx, 3.0, 1.75]));
  }
  upper.add(shadowMesh(merge(t1), darkMat));

  const t2 = [
    place(roundedBox(4.2, 2.2, 2.6, 0.08), [0, 6.0, -0.2]),
    place(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 8), [-1.4, 7.6, 0.7]),
    place(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 8), [1.4, 7.6, 0.7]),
    place(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 8), [-1.4, 7.6, -0.9]),
    place(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 8), [1.4, 7.6, -0.9]),
  ];
  upper.add(shadowMesh(merge(t2), mat));

  const crown = [place(new THREE.SphereGeometry(1.15, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), [0, 8.1, -0.1])];
  if (!ruined) {
    crown.push(place(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), [-3.6, 3.1, 0.8]));
    crown.push(place(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), [3.6, 3.1, 0.8]));
  }
  upper.add(shadowMesh(merge(crown), trimMat));
  g.add(upper);
  g.userData.upper = upper;
  g.scale.setScalar(scale);
  return g;
}

/** Realistic ASI Signboard mounted on two side iron posts so no post crosses the readable text. */
export function makeASIBoard({ highlightRule = false, scale = 1 } = {}) {
  const g = new THREE.Group();
  g.name = 'asi-board';
  const key = `asi-board-v2-${highlightRule ? 'rule' : 'std'}`;
  const tex = paintedTexture(key, 640, 520, (ctx, cw, ch) => {
    ctx.fillStyle = BHANGARH_COLORS.asiBlue;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = BHANGARH_COLORS.asiWhite;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, cw - 28, ch - 28);

    // Top ASI header bar
    ctx.fillStyle = BHANGARH_COLORS.asiWhite;
    ctx.fillRect(32, 32, cw - 64, 76);
    ctx.fillStyle = BHANGARH_COLORS.asiBlue;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(ctx, 'A.S.I. NOTICE', cw / 2, 70, cw - 90, 50);

    // Subhead
    ctx.fillStyle = '#ffe58f';
    fitText(ctx, 'BHANGARH FORT', cw / 2, 148, cw - 80, 42);

    // Red rule box
    ctx.fillStyle = highlightRule ? '#e5252b' : BHANGARH_COLORS.asiRed;
    ctx.fillRect(42, 188, cw - 84, 210);
    if (highlightRule) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 10;
      ctx.strokeRect(42, 188, cw - 84, 210);
    }
    ctx.fillStyle = BHANGARH_COLORS.asiWhite;
    fitText(ctx, 'ENTRY STRICTLY PROHIBITED', cw / 2, 234, cw - 110, 34);
    fitText(ctx, 'AFTER SUNSET', cw / 2, 294, cw - 110, 48);
    fitText(ctx, '& BEFORE SUNRISE', cw / 2, 354, cw - 110, 44);

    // Footer
    ctx.fillStyle = BHANGARH_COLORS.asiWhite;
    fitText(ctx, highlightRule ? 'OFFICIAL SAFETY RULE' : 'BY ORDER - GOVT OF INDIA', cw / 2, 448, cw - 90, 30);
  }, { repeat: false });

  const postMat = lambert(BHANGARH_COLORS.iron);
  g.add(shadowMesh(merge([
    place(new THREE.CylinderGeometry(0.055, 0.065, 2.55, 8), [-0.82, 1.28, -0.05]),
    place(new THREE.CylinderGeometry(0.055, 0.065, 2.55, 8), [0.82, 1.28, -0.05]),
    place(roundedBox(1.82, 1.42, 0.08, 0.04), [0, 1.85, -0.02]),
  ]), postMat));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.3), lambert('#ffffff', { map: tex, side: THREE.DoubleSide }));
  face.position.set(0, 1.85, 0.03);
  g.add(face);
  const sh = contactShadow(1.9, 0.6, { strength: 0.45 });
  g.add(sh);
  g.scale.setScalar(scale);
  return g;
}

/** Sadhu's hillside stone-and-thatch kutiya + sacred fire pit (dhuni). */
export function makeSadhuHut({ withFire = true } = {}) {
  const g = new THREE.Group();
  g.name = 'sadhu-hut';
  const stoneMat = lambert(BHANGARH_COLORS.sandstoneDark, { map: stoneTexture() });
  const thatchMat = lambert(BHANGARH_COLORS.thatch);
  const woodMat = lambert(BHANGARH_COLORS.wood);
  const flagMat = lambert(BHANGARH_COLORS.sadhuOrange);

  g.add(shadowMesh(merge([
    place(new THREE.CylinderGeometry(1.55, 1.65, 0.25, 12), [0, 0.12, 0]),
    place(new THREE.CylinderGeometry(1.15, 1.25, 1.45, 10), [0, 0.95, 0]),
  ]), stoneMat));
  g.add(shadowMesh(place(new THREE.ConeGeometry(1.65, 1.25, 12), [0, 2.25, 0]), thatchMat));
  g.add(shadowMesh(place(new THREE.BoxGeometry(0.75, 1.15, 0.25), [0, 0.78, 1.12]), lambert(BHANGARH_COLORS.archShadow), false));
  // Saffron flag pole
  g.add(shadowMesh(place(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), [0.9, 2.2, 0.5]), woodMat));
  g.add(shadowMesh(place(new THREE.BoxGeometry(0.55, 0.34, 0.04), [1.18, 2.8, 0.5]), flagMat));

  if (withFire) {
    const pit = shadowMesh(place(new THREE.TorusGeometry(0.32, 0.08, 6, 12), [0, 0.08, 2.0], [Math.PI / 2, 0, 0]), stoneMat);
    g.add(pit);
    const fl = flame({ len: 0.75, r: 0.22, on: () => 1, seed: 11 });
    fl.position.set(0, 0.1, 2.0);
    g.add(fl);
    const fireLight = new THREE.PointLight('#ff9a3c', 10, 6, 1.8);
    fireLight.position.set(0, 0.6, 2.0);
    g.add(fireLight);
  }
  g.add(contactShadow(3.2, 3.2, { strength: 0.5 }));
  return g;
}

/** Dried ancient stone well (baori) for Shot 11 ("paani ki kami..."). */
export function makeDryWell() {
  const g = new THREE.Group();
  g.name = 'dry-well';
  const stoneMat = lambert(BHANGARH_COLORS.sandstoneDark, { map: stoneTexture() });
  const woodMat = lambert(BHANGARH_COLORS.wood);
  const dryMat = lambert('#5a4232');

  g.add(shadowMesh(merge([
    place(new THREE.CylinderGeometry(1.25, 1.38, 0.75, 14, 1, true), [0, 0.38, 0]),
    place(new THREE.TorusGeometry(1.24, 0.16, 8, 16), [0, 0.75, 0], [Math.PI / 2, 0, 0]),
  ]), stoneMat));
  g.add(new THREE.Mesh(place(new THREE.CylinderGeometry(1.18, 1.18, 0.08, 14), [0, 0.06, 0]), dryMat));
  // Wooden pulley frame with hanging empty rope
  g.add(shadowMesh(merge([
    place(new THREE.BoxGeometry(0.12, 1.75, 0.12), [-1.1, 1.55, 0]),
    place(new THREE.BoxGeometry(0.12, 1.75, 0.12), [1.1, 1.55, 0]),
    place(new THREE.BoxGeometry(2.45, 0.14, 0.14), [0, 2.38, 0]),
    place(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), [0, 2.38, 0], [0, 0, Math.PI / 2]),
    place(new THREE.CylinderGeometry(0.02, 0.02, 1.55, 6), [0, 1.6, 0]),
  ]), woodMat));
  g.add(contactShadow(2.8, 2.8, { strength: 0.5 }));
  return g;
}

/** Ruined stone pillars & fallen blocks for haunted courtyard and post-drought desertion. */
export function makeRuinsCluster(seed = 41, count = 6) {
  const g = new THREE.Group();
  g.name = 'ruins-cluster';
  const R = rng(seed);
  const stoneMat = lambert(BHANGARH_COLORS.sandstone, { map: stoneTexture() });
  const parts = [];
  for (let i = 0; i < count; i++) {
    const x = (R() - 0.5) * 9, z = -1.5 - R() * 6, h = 1.4 + R() * 2.2;
    parts.push(place(roundedBox(0.55, h, 0.55, 0.05), [x, h / 2, z], [(R() - 0.5) * 0.08, R() * 0.4, (R() - 0.5) * 0.1]));
    if (R() > 0.45) {
      parts.push(place(roundedBox(1.1, 0.35, 0.48, 0.04), [x + 0.5, 0.18, z + 0.4], [0, R() * 1.4, 0.06]));
    }
  }
  g.add(shadowMesh(merge(parts), stoneMat));
  return g;
}

// ---------------------------------------------------------------- Hand-held props (origin at grip)
export function makeLantern() {
  const g = new THREE.Group();
  const metal = lambert(BHANGARH_COLORS.iron);
  const bulb = glow(new THREE.MeshLambertMaterial({ color: '#fff3c4', emissive: '#ff9d2e', emissiveIntensity: 2.4 }), 0.9);
  g.add(shadowMesh(merge([
    place(new THREE.TorusGeometry(0.06, 0.014, 6, 12), [0, 0, 0]),
    place(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 8), [0, -0.1, 0]),
    place(new THREE.CylinderGeometry(0.11, 0.09, 0.05, 8), [0, -0.34, 0]),
    place(new THREE.BoxGeometry(0.02, 0.24, 0.02), [-0.09, -0.22, 0]),
    place(new THREE.BoxGeometry(0.02, 0.24, 0.02), [0.09, -0.22, 0]),
  ]), metal));
  g.add(new THREE.Mesh(place(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 10), [0, -0.22, 0]), bulb));
  const pt = new THREE.PointLight('#ffaa44', 5, 5, 1.8);
  pt.position.set(0, -0.22, 0.12);
  g.add(pt);
  return g;
}

export function makeFlashlight() {
  const g = new THREE.Group();
  g.add(shadowMesh(merge([
    place(new THREE.CylinderGeometry(0.035, 0.03, 0.22, 10), [0, 0.03, 0], [0, 0, -0.25]),
    place(new THREE.CylinderGeometry(0.06, 0.035, 0.07, 10), [-0.035, 0.16, 0], [0, 0, -0.25]),
  ]), lambert(BHANGARH_COLORS.iron)));
  const lens = glow(new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#fff4b8', emissiveIntensity: 2.5 }), 1);
  g.add(new THREE.Mesh(place(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10), [-0.044, 0.195, 0], [0, 0, -0.25]), lens));
  return g;
}

export function makeScroll() {
  const g = new THREE.Group();
  const paper = lambert('#f7e8c4');
  const wood = lambert(BHANGARH_COLORS.wood);
  g.add(shadowMesh(place(new THREE.BoxGeometry(0.32, 0.24, 0.02), [0, 0, 0]), paper));
  g.add(shadowMesh(merge([
    place(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), [0, 0.12, 0], [0, 0, Math.PI / 2]),
    place(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), [0, -0.12, 0], [0, 0, Math.PI / 2]),
  ]), wood));
  g.userData.grips = [[-0.17, 0], [0.17, 0]];
  return g;
}

export function makeWaterPot() {
  const g = new THREE.Group();
  const clay = lambert('#b85935');
  const rim = lambert('#8f3f21');
  g.add(shadowMesh(merge([
    place(new THREE.SphereGeometry(0.16, 14, 10), [0, -0.04, 0]),
    place(new THREE.CylinderGeometry(0.08, 0.1, 0.07, 12), [0, 0.11, 0]),
  ]), clay));
  g.add(shadowMesh(place(new THREE.TorusGeometry(0.085, 0.02, 6, 12), [0, 0.15, 0], [Math.PI / 2, 0, 0]), rim));
  g.userData.grips = [[-0.15, -0.04], [0.15, -0.04]];
  return g;
}

export function makeHistoryBook() {
  const g = new THREE.Group();
  g.add(shadowMesh(place(roundedBox(0.28, 0.34, 0.055, 0.015), [0, 0, 0]), lambert('#8c2626')));
  g.add(shadowMesh(place(new THREE.BoxGeometry(0.24, 0.3, 0.04), [0.01, 0, 0.01]), lambert('#f7eed6')));
  return g;
}

export { puffCloud };
