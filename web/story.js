// Shot plan for "Brain Sirf 10% Use Hota Hai? (Jhooth!)" — timed to voice.mp3 (47.39 s, 30 fps).
import { M, clamp, lerp, lerp3, ramp, camFromKeys, idle, blinkAt, walk, q } from './motion.js';

export const FPS = 30, TOTAL = 1422, DECK = 0;

export const SHOTS = [
  { id: 'hook',    a: 0,    b: 103,  light: 'day' },
  { id: 'lie1',    a: 104,  b: 156,  light: 'day' },
  { id: 'scan',    a: 157,  b: 298,  light: 'day' },
  { id: 'energy',  a: 299,  b: 458,  light: 'day' },
  { id: 'sleep',   a: 459,  b: 542,  light: 'night' },
  { id: 'math',    a: 543,  b: 695,  light: 'day' },
  { id: 'over100', a: 696,  b: 820,  light: 'golden' },
  { id: 'seizure', a: 821,  b: 930,  light: 'sting' },
  { id: 'movie',   a: 931,  b: 1080, light: 'golden' },
  { id: 'genius',  a: 1081, b: 1220, light: 'day' },
  { id: 'outro',   a: 1221, b: 1421, light: 'day' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// ---------- lights ----------
export const LIGHTS = {
  day: {
    az: 135, el: 48, sky: '#c8dcf6', ground: '#8a8c72', hemi: 1.18, sun: '#fff4e0', sunI: 2.35,
    fog: '#cde0f4', fogNear: 75, fogFar: 850, skyTop: '#3e82d6', skyHor: '#c8def4',
    sat: 1.12, vig: 0.18, shadowExt: 22,
  },
  night: {
    az: 210, el: 22, sky: '#4d669c', ground: '#2a3048', hemi: 0.92, sun: '#a8c4ff', sunI: 1.25,
    fog: '#2c3c60', fogNear: 50, fogFar: 650, skyTop: '#141e3c', skyHor: '#3a4e7a',
    sat: 1.05, gain: '#dce6ff', vig: 0.28, shadowExt: 18,
  },
  golden: {
    az: 20, el: 14, sky: '#b894c8', ground: '#6a4e42', hemi: 1.02, sun: '#ffba72', sunI: 2.75,
    fog: '#efb88e', fogNear: 65, fogFar: 750, skyTop: '#6e6ab0', skyHor: '#ffc484',
    sunDisc: '#fff0c8', sunSize: 0.003, sat: 1.15, gain: '#fff0de', vig: 0.24, shadowExt: 22,
  },
  sting: {
    az: 45, el: 30, sky: '#b05a68', ground: '#4a2832', hemi: 0.95, sun: '#ff8a80', sunI: 2.4,
    fog: '#9a5864', fogNear: 55, fogFar: 700, skyTop: '#4a2038', skyHor: '#c46874',
    sat: 1.18, gain: '#ffe2e2', vig: 0.30, shadowExt: 18,
  },
};
export const lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  if (S.id === 'outro') L.shadowExt = 30;
  return L;
};

// ---------- cameras ----------
const CAMS = {
  hook: [
    { f: 0,   pos: [-0.6, 1.75, 4.8],  look: [-0.6, 1.55, -0.8], fov: 38 },
    { f: 50,  pos: [-1.1, 1.95, 5.8],  look: [-0.9, 1.65, -1.4], fov: 41 },
    { f: 103, pos: [-1.3, 2.0,  6.2],  look: [-1.0, 1.68, -1.4], fov: 40 },
  ],
  lie1: [
    { f: 104, pos: [0.2, 1.65, 5.6],   look: [0.15, 1.48, -0.4], fov: 39 },
    { f: 156, pos: [0.15, 1.62, 5.2],  look: [0.15, 1.48, -0.4], fov: 37 },
  ],
  scan: [
    { f: 157, pos: [3.4, 1.95, 6.2],   look: [3.6, 1.45, -1.0], fov: 41 },
    { f: 228, pos: [2.6, 2.05, 6.4],   look: [2.5, 1.55, -1.1], fov: 40, path: [[3.0, 2.1, 6.6]] },
    { f: 298, pos: [0.1, 2.05, 3.6],   look: [0.0, 1.75, -1.2], fov: 36 },
  ],
  energy: [
    { f: 299, pos: [-5.6, 1.8, 4.2],   look: [-5.6, 1.35, -1.1], fov: 38 },
    { f: 376, pos: [-5.2, 1.85, 5.4],  look: [-5.3, 1.45, -1.0], fov: 40 },
    { f: 458, pos: [-4.9, 1.9, 4.6],   look: [-5.1, 1.55, -1.1], fov: 37 },
  ],
  sleep: [
    { f: 459, pos: [-20.5, 2.3, 4.2],  look: [-22.0, 1.45, -1.5], fov: 38 },
    { f: 542, pos: [-21.4, 2.5, 3.4],  look: [-22.0, 1.95, -1.5], fov: 35 },
  ],
  math: [
    { f: 543, pos: [-16.2, 1.85, 3.6], look: [-16.4, 1.55, -1.6], fov: 36 },
    { f: 620, pos: [-16.6, 2.1, 5.2],  look: [-16.5, 1.75, -2.0], fov: 40 },
    { f: 695, pos: [-16.5, 2.2, 4.8],  look: [-16.5, 1.85, -2.2], fov: 38 },
  ],
  over100: [
    { f: 696, pos: [-0.2, 1.8, 4.4],   look: [0.0, 1.65, -1.0], fov: 37, roll: 0 },
    { f: 820, pos: [0.1,  1.85, 3.3],  look: [0.0, 1.75, -1.2], fov: 33, roll: 3.5 },
  ],
  seizure: [
    { f: 821, pos: [0.8, 1.45, 4.8],   look: [0.2, 1.55, -0.6], fov: 38, roll: -4 },
    { f: 930, pos: [-0.4, 1.55, 4.2],  look: [0.1, 1.60, -0.8], fov: 35, roll: 4.5 },
  ],
  movie: [
    { f: 931,  pos: [17.5, 1.35, 5.2], look: [17.5, 1.75, -1.2], fov: 40, roll: -2.5 },
    { f: 1048, pos: [17.5, 1.65, 3.8], look: [17.5, 1.85, -1.2], fov: 35, roll: 0 },
    { f: 1080, pos: [17.6, 1.75, 4.5], look: [17.5, 1.65, -1.2], fov: 38, roll: 0 },
  ],
  genius: [
    { f: 1081, pos: [21.5, 1.85, 5.2], look: [23.8, 1.55, -1.2], fov: 38 },
    { f: 1155, pos: [24.4, 1.8, 4.4],  look: [24.6, 1.55, -1.2], fov: 36 },
    { f: 1220, pos: [24.5, 1.75, 3.7], look: [24.6, 1.55, -1.2], fov: 34 },
  ],
  outro: [
    { f: 1221, pos: [0.0, 1.75, 3.4],  look: [0.0, 1.55, -0.3], fov: 34 },
    { f: 1297, pos: [0.2, 1.8, 4.2],   look: [0.0, 1.55, -0.5], fov: 36, roll: -2 },
    { f: 1345, pos: [0.0, 2.1, 6.8],   look: [0.0, 1.6,  -1.0], fov: 42, roll: 0 },
    { f: 1421, pos: [0.0, 2.15, 7.2],  look: [0.0, 1.6,  -1.0], fov: 41, roll: 0 },
  ],
};

const KICKS = [
  { f: 107, a: 0.06 },  // Jhooth hai!
  { f: 378, a: 0.04 },  // 20% energy!
  { f: 827, a: 0.07 },  // Seizure!
  { f: 874, a: 0.05 },  // Control khona!
  { f: 1052, a: 0.06 }, // Woh jhooth hai!
  { f: 1297, a: 0.045 }, // Tumhara excuse kya hai?
  { f: 1337, a: 0.04 }, // Follow karo!
];

export const camAt = (f) => {
  const S = shotAt(f);
  const c = camFromKeys(CAMS[S.id], f, { kicks: KICKS });
  // White flashes for location/time jumps
  c.flash = (f >= 459 && f < 465) ? (1 - (f - 459) / 6) * 0.85
          : (f >= 543 && f < 549) ? (1 - (f - 543) / 6) * 0.85
          : (f >= 931 && f < 937) ? (1 - (f - 931) / 6) * 0.85
          : 0;
  // Center shadow camera on active zone
  if (S.id === 'sleep') c.shadowAt = [-22, 1, -1.5];
  else if (S.id === 'math') c.shadowAt = [-16.5, 1, -1.6];
  else if (S.id === 'movie') c.shadowAt = [17.5, 1, -1.2];
  else if (S.id === 'genius') c.shadowAt = [24.5, 1, -1.2];
  else if (S.id === 'energy') c.shadowAt = [-5.5, 1, -1.0];
  else c.shadowAt = [0, 1, -1.0];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook':    return { focus: dist(C.pos, [-0.5, 1.5, -0.5]), cinf: lerp(10, 4, M.smooth(ramp(f, 15, 70))) };
    case 'lie1':    return { focus: dist(C.pos, [0.3, 1.5, -0.4]), cinf: 10 };
    case 'scan':    return { focus: dist(C.pos, [2.0, 1.6, -1.1]), cinf: 6 };
    case 'energy':  return { focus: dist(C.pos, [-5.4, 1.4, -0.8]), cinf: 7 };
    case 'sleep':   return { focus: dist(C.pos, [-22.0, 1.5, -1.5]), cinf: 9 };
    case 'math':    return { focus: dist(C.pos, [-16.5, 1.5, -1.2]), cinf: 9 };
    case 'over100': return { focus: dist(C.pos, [0.0, 1.7, -1.1]), cinf: 11 };
    case 'seizure': return { focus: dist(C.pos, [0.2, 1.5, -0.6]), cinf: 8 };
    case 'movie':   return { focus: dist(C.pos, [17.5, 1.6, -1.2]), cinf: 9 };
    case 'genius':  return { focus: dist(C.pos, [24.5, 1.5, -1.2]), cinf: 10 };
    case 'outro':   return { focus: dist(C.pos, [0.0, 1.5, -0.5]), cinf: lerp(10, 0, M.smooth(ramp(f, 1310, 1360))) };
  }
  return { focus: 6, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  return {
    brainPct: S.id === 'hook' ? 0.14 : (S.id === 'scan' ? lerp(0.14, 1.0, M.smooth(ramp(f, 165, 245))) : 1.0),
    show100: f >= 236,
    scan: S.id === 'scan',
    bat: S.id === 'energy' ? lerp(0.12, 0.96, M.smooth(ramp(f, 360, 420))) : 0.85,
    brainShake: S.id === 'over100' || S.id === 'seizure',
    alarm: S.id === 'seizure',
    ring: S.id === 'movie' ? (f < 1052 ? 1.0 + 0.15 * Math.sin(f * 0.4) : Math.max(0, 1 - (f - 1052) / 5) * 1.4) : 0,
  };
};

// ---------- actors (2D cards) ----------
const R = (T, who, o, pos, extra = {}) => ({
  key: who + JSON.stringify(o),
  draw: (p) => T.romanFront(p, who, o),
  x: pos[0], y: pos[1], z: pos[2], ...extra,
});

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe4cc' : S.light === 'night' ? '#b8c8f0' : S.light === 'sting' ? '#ffd0d0' : '#ffffff';
  const idH = idle(f, 3), idS = idle(f, 7), idG = idle(f, 11), idM = idle(f, 19);

  switch (S.id) {
    case 'hook': {
      const talkBob = q(0.012 * Math.abs(Math.sin(f * 0.32)), 3);
      out.push(R(T, 'hero', {
        seed: 3, expr: f > 60 ? 'grin' : 'smile', L: 'temple', R: f > 55 ? 'hip' : 'hang',
        swirl: q((f * 0.2) % 6.28, 1), bob: q(idH.bob + talkBob, 3), tilt: q(idH.tilt, 1),
        headTilt: q(idH.headTilt + 4 * Math.sin(f * 0.18), 1), blink: blinkAt(f, 3), look: 0.3,
      }, [-1.05, 0, -0.35], { tint }));
      break;
    }
    case 'lie1': {
      const jump = f >= 106 && f < 118 ? Math.sin((f - 106) / 12 * Math.PI) * 0.18 : 0;
      const slide = M.back(ramp(f, 104, 118));
      out.push(R(T, 'hero', {
        seed: 3, expr: 'shock', L: 'up', R: 'up', facing: 1,
        bob: q(idH.bob, 3), tilt: q(-6 + idH.tilt, 1), blink: 0, look: 0.6,
      }, [-0.65, jump, -0.45], { tint }));
      out.push(R(T, 'scientist', {
        seed: 7, expr: 'stern', L: 'point', R: 'hip', facing: -1,
        bob: q(idS.bob, 3), tilt: q(4 + idS.tilt, 1), blink: blinkAt(f, 7), look: -0.5,
      }, [lerp(2.2, 0.95, slide), 0, -0.25], { tint }));
      break;
    }
    case 'scan': {
      const w = walk(f, 157, 0.7, 0.8);
      const hx = lerp(4.8, 2.2, M.smooth(ramp(f, 160, 235)));
      out.push(R(T, 'hero', {
        seed: 3, expr: f > 235 ? 'smile' : 'neutral', L: 'hang', R: 'hang',
        step: f < 235 ? q(w.phase, 2) : 0, bob: q(idH.bob, 3), blink: blinkAt(f, 3), look: -0.3,
      }, [hx, 0, -0.3], { tint }));
      out.push(R(T, 'scientist', {
        seed: 7, expr: 'grin', L: 'reach', R: 'point', lift: 0.4, facing: -1,
        bob: q(idS.bob, 3), tilt: q(idS.tilt, 1), blink: blinkAt(f, 7), look: -0.4,
      }, [3.65, 0, -0.55], { tint }));
      break;
    }
    case 'energy': {
      const shock = f >= 378;
      out.push(R(T, 'hero', {
        seed: 3, expr: shock ? 'shock' : 'neutral', L: shock ? 'cheek' : 'belly', R: shock ? 'point' : 'hang',
        facing: -1, bob: q(idH.bob, 3), tilt: q(idH.tilt, 1), blink: shock ? 0 : blinkAt(f, 3), look: -0.5,
      }, [-4.25, 0, -0.35], { tint }));
      break;
    }
    case 'sleep': {
      // Hero sleeping on the bed (rotated sideways)
      out.push(R(T, 'hero', {
        seed: 3, expr: 'snore', blink: 1, L: 'belly', R: 'belly',
        bob: q(0.015 * Math.sin(f * 0.16), 3),
      }, [-22.0, 0.85, -1.1], { tint, roll: Math.PI / 2 - 0.12, blob: false }));
      break;
    }
    case 'math': {
      const relieved = f >= 623;
      out.push(R(T, 'hero', {
        seed: 3, expr: relieved ? 'smile' : 'stubborn',
        L: relieved ? 'thumb' : 'temple', R: relieved ? 'hip' : 'temple',
        swirl: relieved ? 0 : q((f * 0.35) % 6.28, 1),
        bob: q(idH.bob, 3), tilt: q(idH.tilt, 1), headTilt: q(relieved ? 0 : 4 * Math.sin(f * 0.3), 1),
        blink: blinkAt(f, 3),
      }, [-16.5, 0, -0.4], { tint }));
      break;
    }
    case 'over100': {
      const sh = 5 * Math.sin(f * 0.7);
      out.push(R(T, 'hero', {
        seed: 3, expr: 'nervous', L: 'cheek', R: 'cheek',
        bob: q(idH.bob, 3), headTilt: q(sh, 1), blink: blinkAt(f, 3), look: 0.2,
      }, [-0.95, 0, -0.35], { tint }));
      break;
    }
    case 'seizure': {
      const wob = 9 * Math.sin(f * 0.85);
      out.push(R(T, 'hero', {
        seed: 3, expr: 'shock', L: 'temple', R: 'up', swirl: q((f * 0.55) % 6.28, 1),
        tilt: q(wob, 1), headTilt: q(-wob * 0.7, 1), bob: q(0.02 * Math.abs(Math.sin(f * 0.8)), 3),
      }, [-0.45, 0, -0.35], { tint }));
      out.push(R(T, 'scientist', {
        seed: 7, expr: 'shock', L: 'up', R: 'up', facing: -1,
        bob: q(idS.bob, 3), tilt: q(-3 + idS.tilt, 1),
      }, [1.15, 0, -0.5], { tint }));
      break;
    }
    case 'movie': {
      const pop = f >= 1052;
      out.push(R(T, 'movieHero', {
        seed: 19, expr: pop ? 'nervous' : 'grin',
        L: pop ? 'hang' : 'up', R: pop ? 'hang' : 'point',
        bob: q(idM.bob + (pop ? 0 : 0.02 * Math.sin(f * 0.25)), 3),
        tilt: q(pop ? 4 : -4 + idM.tilt, 1), blink: pop ? blinkAt(f, 19) : 0,
      }, [17.5, 0.35, -1.2], { tint }));
      break;
    }
    case 'genius': {
      out.push(R(T, 'genius', {
        seed: 11, expr: 'smile', L: 'thumb', R: 'hip',
        bob: q(idG.bob, 3), tilt: q(idG.tilt, 1), headTilt: q(idG.headTilt, 1), blink: blinkAt(f, 11),
      }, [24.3, 0, -0.35], { tint }));
      break;
    }
    case 'outro': {
      const wave = q(Math.sin(f * 0.45), 1);
      out.push(R(T, 'hero', {
        seed: 3, expr: f > 1330 ? 'grin' : 'smile',
        L: f > 1295 ? 'point' : 'hip', R: f > 1335 ? 'thumb' : 'hang',
        bob: q(idH.bob + 0.015 * Math.abs(Math.sin(f * 0.3)), 3),
        tilt: q(idH.tilt, 1), blink: blinkAt(f, 3),
      }, [0.0, 0, -0.2], { tint, order: 3 }));
      out.push(R(T, 'scientist', {
        seed: 7, expr: 'grin', L: 'wave', R: 'hip', wv: wave, facing: 1,
        bob: q(idS.bob, 3), tilt: q(idS.tilt, 1), blink: blinkAt(f, 7),
      }, [-1.65, 0, -0.55], { tint }));
      out.push(R(T, 'genius', {
        seed: 11, expr: 'smile', L: 'hip', R: 'wave', wv: -wave, facing: -1,
        bob: q(idG.bob, 3), tilt: q(idG.tilt, 1), blink: blinkAt(f, 11),
      }, [1.65, 0, -0.55], { tint }));
      break;
    }
  }
  return out;
};

// ---------- particle / effect cards ----------
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'lie1' && f >= 106 && f < 138) {
    out.push({ key: 'cross', draw: (p) => T.fxCross(p), x: -0.1, y: 1.5, z: 0.25, s: 0.65, blob: false, shadow: false, order: 6 });
  }
  if (S.id === 'sleep') {
    const t = q(((f - 459) % 45) / 45, 2);
    out.push({ key: 'z' + t, draw: (p) => T.fxZ(p, t), x: -21.7, y: 1.4, z: -0.6, s: 0.55, blob: false, shadow: false, order: 5 });
  }
  if ((S.id === 'over100' || S.id === 'seizure') && (f % 6 < 4)) {
    const a = (f * 0.7) % 6.28;
    out.push({ key: 'bolt' + (f % 3), draw: (p) => T.fxBolt(p, S.id === 'seizure' ? '#ff4d4d' : '#ffd84d'), x: Math.cos(a) * 0.8, y: 1.85 + Math.sin(a * 2) * 0.3, z: -0.7, s: 0.45, blob: false, shadow: false, order: 5 });
  }
  if (S.id === 'movie' && f >= 1052 && f < 1072) {
    const k = q((f - 1052) / 20, 2);
    out.push({ key: 'pop' + k, draw: (p) => T.fxDust(p, k, '#ffd84d'), x: 17.5, y: 1.1, z: -0.8, s: 0.95, blob: false, shadow: false, order: 5 });
  }
  if (S.id === 'outro' && f >= 1337) {
    for (let i = 0; i < 4; i++) {
      const k = ((f - 1337 + i * 11) % 40) / 40;
      const sx = -1.2 + i * 0.8 + Math.sin(k * 6 + i) * 0.25;
      out.push({ key: 'sp' + i, draw: (p) => T.fxSpark(p, ['#ffd84d', '#52f288', '#44d0ff', '#ff5c8a'][i]), x: sx, y: 2.3 - k * 1.4, z: -0.3, s: 0.25, blob: false, shadow: false, order: 5 });
    }
  }
  return out;
};
