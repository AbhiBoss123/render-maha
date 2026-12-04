// Shot plan for "Mahabharata But Explained in 30 Seconds" — timed to voice.mp3 (42.11 s, 30 fps).
import { M, camFromKeys, idle, blinkAt, walk, q, clamp, lerp, ramp } from './motion.js';

export const FPS = 30, TOTAL = 1263, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 145, light: 'golden' },
  { id: 'kingdom', a: 146, b: 325, light: 'day' },
  { id: 'dice_rigged', a: 326, b: 475, light: 'day' },
  { id: 'exile', a: 476, b: 608, light: 'golden' },
  { id: 'five_villages', a: 609, b: 692, light: 'day' },
  { id: 'needle_refusal', a: 693, b: 815, light: 'golden' },
  { id: 'war_escalation', a: 816, b: 960, light: 'golden' },
  { id: 'gita_pause', a: 961, b: 1125, light: 'night' },
  { id: 'aftermath', a: 1126, b: 1262, light: 'ash' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// ---------- lights ----------
export const LIGHTS = {
  day: { az: 135, el: 48, sky: '#c8daf4', ground: '#8c8060', hemi: 1.15, sun: '#fff1dc', sunI: 2.4, fog: '#d4e2f4', fogNear: 60, fogFar: 850,
    skyTop: '#3f80d4', skyHor: '#c8def5', sat: 1.12, vig: 0.18, shadowExt: 16 },
  golden: { az: 12, el: 11, sky: '#a894c8', ground: '#6e4838', hemi: 1.05, sun: '#ffb064', sunI: 2.8, fog: '#f0b688', fogNear: 55, fogFar: 720,
    skyTop: '#6c68ae', skyHor: '#ffc07a', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.14, gain: '#fff0e0', vig: 0.24, shadowExt: 18 },
  night: { az: 200, el: 28, sky: '#364a8a', ground: '#1c2444', hemi: 0.95, sun: '#94b8ff', sunI: 1.9, fog: '#202c58', fogNear: 40, fogFar: 520,
    skyTop: '#0d1430', skyHor: '#2c3d78', sat: 1.18, gain: '#dce6ff', vig: 0.34, shadowExt: 14 },
  ash: { az: 30, el: 8, sky: '#6e6864', ground: '#3e3834', hemi: 0.85, sun: '#d49a74', sunI: 1.6, fog: '#78706a', fogNear: 25, fogFar: 380,
    skyTop: '#3e3b3c', skyHor: '#8c827a', sat: 0.78, gain: '#eadcd2', vig: 0.36, shadowExt: 14 },
};
export const lightFor = (S, f) => {
  if (S.id === 'gita_pause' && f < 1018) return { ...LIGHTS.golden, shadowExt: 16 };
  if (S.id === 'exile' && f >= 526) return { ...LIGHTS.golden, fogNear: 22, fogFar: 180, shadowExt: 16 };
  return { ...LIGHTS[S.light] };
};

// ---------- cameras ----------
const CAMS = {
  hook: [
    { f: 0, pos: [0.35, 7.12, 1.45], look: [0.0, 6.68, 0.0], fov: 32 },
    { f: 34, pos: [0.25, 7.05, 1.35], look: [0.0, 6.68, 0.0], fov: 31 },
    { f: 100, pos: [0.35, 8.15, 6.1], look: [0.0, 7.15, -0.4], fov: 42, ease: 'easeOut' },
    { f: 145, pos: [0.2, 8.1, 5.8], look: [0.0, 7.15, -0.4], fov: 40 },
  ],
  kingdom: [
    { f: 146, pos: [-1.8, 7.85, 5.5], look: [-1.8, 7.2, -0.4], fov: 42 },
    { f: 220, pos: [-1.6, 7.85, 5.3], look: [-1.6, 7.2, -0.4], fov: 40 },
    { f: 275, pos: [4.8, 7.85, 5.5], look: [4.8, 7.2, -0.4], fov: 42 },
    { f: 325, pos: [4.6, 7.8, 5.2], look: [4.6, 7.2, -0.4], fov: 40 },
  ],
  dice_rigged: [
    { f: 326, pos: [0.0, 7.9, 4.4], look: [0.0, 7.15, -0.3], fov: 40 },
    { f: 408, pos: [0.1, 7.85, 4.1], look: [0.0, 7.15, -0.3], fov: 38 },
    { f: 448, pos: [0.22, 7.15, 1.35], look: [0.2, 6.68, -0.06], fov: 30, ease: 'easeOut' },
    { f: 475, pos: [0.2, 7.12, 1.25], look: [0.2, 6.68, -0.06], fov: 28.5 },
  ],
  exile: [
    { f: 476, pos: [0.2, 7.65, 4.65], look: [0.0, 7.25, 1.35], fov: 36 },
    { f: 525, pos: [0.1, 7.6, 4.45], look: [0.0, 7.25, 1.35], fov: 34 },
    { f: 526, pos: [-1.2, 7.8, 5.3], look: [-1.2, 7.15, 0.0], fov: 42 },
    { f: 608, pos: [1.8, 7.9, 5.4], look: [1.8, 7.15, 0.0], fov: 40 },
  ],
  five_villages: [
    { f: 609, pos: [0.25, 7.45, 2.35], look: [0.0, 6.82, -0.1], fov: 38 },
    { f: 692, pos: [0.08, 7.18, 1.65], look: [0.0, 6.72, -0.05], fov: 35 },
  ],
  needle_refusal: [
    { f: 693, pos: [0.8, 7.55, 2.15], look: [0.95, 7.35, -0.55], fov: 34 },
    { f: 738, pos: [0.85, 7.52, 2.05], look: [0.95, 7.35, -0.55], fov: 33 },
    { f: 765, pos: [0.2, 7.35, 2.1], look: [0.0, 6.78, 0.0], fov: 38, roll: -3.5, ease: 'easeOut' },
    { f: 815, pos: [0.15, 7.3, 2.0], look: [0.0, 6.78, 0.0], fov: 36, roll: -4.0 },
  ],
  war_escalation: [
    { f: 816, pos: [0.5, 10.2, 14.5], look: [0.0, 7.2, 0.0], fov: 45 },
    { f: 960, pos: [0.0, 7.9, 6.8], look: [0.0, 7.2, -0.5], fov: 42, path: [[3.5, 9.2, 11.0], [-2.2, 8.4, 8.8]] },
  ],
  gita_pause: [
    { f: 961, pos: [0.85, 8.65, 4.5], look: [0.0, 8.05, 0.0], fov: 38 },
    { f: 1018, pos: [0.65, 8.5, 3.8], look: [0.05, 8.1, 0.0], fov: 36, roll: 2.0 },
    { f: 1125, pos: [0.35, 8.3, 3.05], look: [0.1, 8.12, 0.0], fov: 33, roll: 3.5 },
  ],
  aftermath: [
    { f: 1126, pos: [-2.1, 7.15, 4.4], look: [-0.2, 6.35, 0.5], fov: 38 },
    { f: 1210, pos: [0.45, 6.68, 1.38], look: [0.2, 6.15, 0.3], fov: 33, roll: -2.0 },
    { f: 1262, pos: [0.38, 6.62, 1.25], look: [0.2, 6.15, 0.3], fov: 31, roll: -2.5 },
  ],
};

const KICKS = [{ f: 95, a: 0.04 }, { f: 765, a: 0.055 }, { f: 925, a: 0.045 }, { f: 1141, a: 0.05 }];
export const camAt = (f) => {
  const S = shotAt(f), c = camFromKeys(CAMS[S.id], f, { kicks: KICKS });
  c.flash = f >= 526 && f < 532 ? (1 - (f - 526) / 6) * 0.9 : f >= 1018 && f < 1022 ? 0.55 * (1 - (f - 1018) / 4) : 0;
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook': return { focus: dist(C.pos, [0, 6.68, 0]), cinf: lerp(11, 2, M.smooth(ramp(f, 34, 95))) };
    case 'dice_rigged': return { focus: dist(C.pos, f > 415 ? [0.2, 6.68, -0.06] : [0, 7.1, -0.3]), cinf: f > 415 ? 12 : 6 };
    case 'exile': return { focus: dist(C.pos, f < 526 ? [0, 7.25, 0] : [lerp(-1.2, 1.8, ramp(f, 526, 608)), 7.1, 0]), cinf: f < 526 ? 10 : 5 };
    case 'five_villages': return { focus: dist(C.pos, [0, 6.72, 0]), cinf: 10 };
    case 'needle_refusal': return { focus: dist(C.pos, f < 740 ? [0.95, 7.35, -0.55] : [0, 6.75, 0]), cinf: 11 };
    case 'gita_pause': return { focus: dist(C.pos, [0.1, 8.12, 0]), cinf: 12 };
    case 'aftermath': return { focus: dist(C.pos, [0.2, 6.15, 0.3]), cinf: lerp(4, 11, M.smooth(ramp(f, 1140, 1210))) };
  }
  return { focus: 8, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  if (S.id === 'hook') return { zone: 'hall', dice: true, diceSpin: f < 22 ? (1 - M.easeOut(f / 22)) * 2.5 : 0, rigGlow: true };
  if (S.id === 'kingdom') return { zone: 'terrace' };
  if (S.id === 'dice_rigged') return { zone: 'hall', dice: true, diceSpin: f < 410 ? Math.sin(f * 0.15) * 0.4 : 0, rigGlow: f >= 415 };
  if (S.id === 'exile') return f < 526 ? { zone: 'hall' } : { zone: 'forest' };
  if (S.id === 'five_villages') return { zone: 'hall', huts: true };
  if (S.id === 'needle_refusal') {
    const slam = M.easeIn(ramp(f, 750, 765));
    return { zone: 'hall', huts: true, hutScatter: M.easeOut(ramp(f, 765, 790)), needle: f >= 746, needleY: lerp(2.2, 0, slam) };
  }
  if (S.id === 'war_escalation') return { zone: 'field' };
  if (S.id === 'gita_pause') return { zone: 'field', chariot: true };
  return { zone: 'field', ruins: true };
};

// ---------- actors (2D cards) ----------
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const A = (f, seed, o = {}) => { const id = idle(f, seed); return { seed, blink: blinkAt(f, seed), bob: q(id.bob, 3), tilt: q(id.tilt, 1), headTilt: q(id.headTilt, 1), ...o }; };

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe2c8' : S.light === 'night' ? '#d4e2ff' : S.light === 'ash' ? '#cfc4be' : '#ffffff';
  switch (S.id) {
    case 'hook': {
      out.push(R(T, 'shakuni', A(f, 7, { expr: 'grin', L: 'hip', R: 'point', facing: -1 }), [0.85, DECK, -1.35], { tint }));
      out.push(R(T, 'duryodhana', A(f, 8, { expr: 'squint', L: 'cross', R: 'cross', facing: -1 }), [-0.65, DECK, -1.45], { tint }));
      break;
    }
    case 'kingdom': {
      out.push(R(T, 'yudhishthira', A(f, 1, { expr: 'smile', L: 'hip', R: 'wave', wv: q(f * 0.15, 1) }), [-1.8, DECK, 0.2], { tint }));
      out.push(R(T, 'bhima', A(f, 2, { expr: 'grin', L: 'hip', R: 'hang' }), [-2.55, DECK, -0.35], { tint }));
      out.push(R(T, 'arjuna', A(f, 3, { expr: 'stern', L: 'hang', R: 'hip' }), [-1.05, DECK, -0.3], { tint }));
      out.push(R(T, 'pandava', A(f, 4, { expr: 'smile', L: 'hang', R: 'hang' }), [-3.1, DECK, -0.8], { tint }));
      out.push(R(T, 'pandava', A(f, 5, { expr: 'smile', L: 'hang', R: 'hang' }), [-0.45, DECK, -0.75], { tint }));
      // Kauravas on the right
      out.push(R(T, 'duryodhana', A(f, 8, { expr: 'squint', L: 'cross', R: 'cross', facing: -1 }), [4.5, DECK, 0.25], { tint }));
      out.push(R(T, 'shakuni', A(f, 7, { expr: 'grin', L: 'temple', R: 'hip', swirl: 0, facing: -1 }), [5.4, DECK, -0.25], { tint }));
      for (let i = 0; i < 6; i++) {
        out.push(R(T, 'kaurava', A(f, 20 + i, { expr: i % 2 ? 'squint' : 'grin', facing: -1 }), [3.4 + i * 0.62, DECK, -0.9 - (i % 3) * 0.55], { tint }));
      }
      break;
    }
    case 'dice_rigged': {
      out.push(R(T, 'yudhishthira', A(f, 1, { expr: f > 420 ? 'nervous' : 'neutral', L: 'reach', lift: 0.2, facing: 1 }), [-0.72, DECK, -0.55], { tint }));
      out.push(R(T, 'shakuni', A(f, 7, { expr: 'grin', L: 'point', R: 'hip', facing: -1 }), [0.68, DECK, -0.45], { tint }));
      out.push(R(T, 'duryodhana', A(f, 8, { expr: 'squint', L: 'cross', R: 'cross', facing: -1 }), [0.95, DECK, -1.15], { tint }));
      break;
    }
    case 'exile': {
      if (f < 526) {
        const drop = M.smooth(ramp(f, 485, 515));
        out.push(R(T, 'yudhishthira', A(f, 1, { expr: 'shock', L: 'cheek', R: 'cheek', nohelmet: drop > 0.02 }), [0, DECK, 1.35], { tint }));
        if (drop > 0.02) {
          const hc = T.headCenter(1);
          out.push({ key: 'crown', draw: (p) => T.crownCard(p), x: 0.08, y: DECK + (560 - hc) * 0.00225 - drop * 0.35 + 0.3, z: 1.4, order: 4, blob: false, shadow: true });
        }
      } else {
        const w = walk(f, 526, 0.9, 0.8);
        for (let i = 0; i < 5; i++) {
          out.push(R(T, 'hermit', A(f, 30 + i, { expr: 'stern', step: q((w.phase + i * 0.18) % 1, 2), facing: 1 }), [-2.2 + i * 0.85 + w.dist * 0.4, DECK, (i % 2) * 0.35 - 0.1], { tint }));
        }
      }
      break;
    }
    case 'five_villages': {
      out.push(R(T, 'yudhishthira', A(f, 1, { expr: 'nervous', L: 'reach', lift: 0.35, facing: 1 }), [-1.05, DECK, -0.85], { tint }));
      out.push(R(T, 'duryodhana', A(f, 8, { expr: 'stubborn', L: 'cross', R: 'cross', facing: -1 }), [1.05, DECK, -0.85], { tint }));
      break;
    }
    case 'needle_refusal': {
      const lb = q(Math.abs(Math.sin(f * 0.55)) * 0.025, 3), lt = q(5 * Math.sin(f * 0.55), 1);
      out.push(R(T, 'duryodhana', A(f, 8, { expr: f < 745 ? 'laugh' : 'stern', L: f < 745 ? 'belly' : 'up', R: 'hip', bob: f < 745 ? lb : 0, tilt: f < 745 ? lt : 0, facing: -1 }), [0.95, DECK, -0.75], { tint }));
      out.push(R(T, 'yudhishthira', A(f, 1, { expr: 'shock', L: 'cheek', R: 'hang', facing: 1 }), [-1.05, DECK, -0.85], { tint }));
      break;
    }
    case 'war_escalation': {
      const raise = f >= 905;
      for (let i = 0; i < 6; i++) {
        out.push(R(T, 'warrior', A(f, 50 + i, { expr: 'stern', L: raise ? 'up' : 'hang', R: 'spear', facing: 1 }), [-1.25 - (i % 3) * 0.55, DECK, -2.5 + i * 1.1], { tint }));
        out.push(R(T, 'warrior', A(f, 60 + i, { expr: 'stern', L: raise ? 'up' : 'hang', R: 'spear', facing: -1 }), [1.25 + (i % 3) * 0.55, DECK, -2.5 + i * 1.1], { tint }));
      }
      break;
    }
    case 'gita_pause': {
      const shiv = f < 1018 ? (f % 2 ? 0.015 : -0.015) : 0;
      out.push(R(T, 'arjuna', A(f, 3, { expr: f < 1018 ? 'shock' : 'neutral', L: 'hang', R: f < 1018 ? 'cheek' : 'hang', facing: 1 }), [-0.42 + shiv, DECK + 0.96, 0.08], { tint, blob: false, order: 3 }));
      out.push(R(T, 'krishna', A(f, 9, { expr: 'smile', L: 'up', R: 'hang', facing: -1 }), [0.46, DECK + 0.96, -0.08], { tint, blob: false, order: 3 }));
      break;
    }
    case 'aftermath': break;
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'hook' && f >= 95) {
    const k = q(ramp(f, 95, 145), 2);
    for (let i = 0; i < 4; i++) out.push(FX('ember' + k, (p) => T.fxDust(p, k, '#e87a3a'), [(i - 1.5) * 1.4, DECK + 1.2 + i * 0.3, -0.5], 2.2, { tint: '#ff944d' }));
  }
  if (S.id === 'exile' && f >= 526) {
    for (let i = 0; i < 8; i++) {
      const t = ((f - 526) * 0.018 + i / 8) % 1, cols = ['#d9822b', '#c4452c', '#e6b13a'];
      out.push(FX('leaf' + (i % 3), (p) => T.fxLeaf(p, cols[i % 3]), [-3 + t * 6, DECK + 2.8 - t * 2.5 + Math.sin(t * 9 + i) * 0.2, -1 + (i % 4) * 0.6], 0.14, { roll: q(t * 8 + i, 1) }));
    }
  }
  if (S.id === 'war_escalation' && f >= 910) {
    const k = q(ramp(f, 910, 960), 2);
    for (let i = 0; i < 4; i++) out.push(FX('dust' + k, (p) => T.fxDust(p, k, '#e8cda8'), [(i - 1.5) * 2.2, DECK + 0.6, -1 + (i % 2) * 2], 3.5));
  }
  if (S.id === 'gita_pause' && f >= 1018) {
    const t = q(((f - 1018) / 45) % 1, 2);
    out.push(FX('aura' + t, (p) => T.fxAura(p, t), [0.46, DECK + 1.35, -0.14], 1.6, { order: 2 }));
  }
  if (S.id === 'aftermath') {
    for (let i = 0; i < 4; i++) {
      const k = q(((f - 1126) / 70 + i * 0.25) % 1, 2);
      out.push(FX('ash' + k, (p) => T.fxDust(p, k, '#8a827e'), [-1.8 + i * 1.1, DECK + 0.4 + k * 0.6, 0.2 - (i % 2) * 0.5], 1.8));
    }
  }
  return out;
};
