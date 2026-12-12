// Bhangarh Fort (41.6 s, 13 shots): sunset warning -> locked night gate -> wide fort -> ASI board ->
// night curse -> sadhu's condition -> rising palace shadow -> historian's study -> drought exodus -> ASI rule -> wink payoff.
import {
  aimSun, animateFx, buildRoom, Card, film, fitSun, frameShot, keyedCamera, lambert, onWords, PALETTE, puffCloud,
  wordAt, World,
} from 'cutout';
import * as THREE from 'three';
import {
  BHANGARH_COLORS, buildRajasthanDesert, makeASIBoard, makeDryWell, makeFlashlight, makeFortGate, makeHistoryBook,
  makeLantern, makePalace, makeRuinsCluster, makeSadhuHut, makeScroll, makeWaterPot,
} from './props.js';
import WORDS from './words.js';

const CAST = {
  guide: { id: 'guide', body: BHANGARH_COLORS.guideGreen, pattern: ['buttons', 'collar'], hat: 'cap', hatColor: PALETTE.hatYellow, turn: 0.35 },
  guard: { id: 'guard', body: '#37486e', pattern: ['belt', 'collar'], hat: 'cap', hatColor: '#25314d', turn: -0.35 },
  tourist: { id: 'tourist', body: BHANGARH_COLORS.visitorTeal, pattern: ['stripes'], hair: 'tuft', turn: 0.35 },
  villager: { id: 'villager', body: BHANGARH_COLORS.villagerRed, pattern: ['vest'], hair: 'curls', turn: 0.3 },
  sadhu: { id: 'sadhu', body: BHANGARH_COLORS.sadhuOrange, pattern: ['belt'], hair: 'curls', turn: 0.35 },
  builder: { id: 'builder', body: BHANGARH_COLORS.royalGold, pattern: ['vest', 'belt'], hat: 'cap', hatColor: '#b83227', turn: -0.35 },
  historian: { id: 'historian', body: BHANGARH_COLORS.historianSuit, pattern: ['pinstripe', 'tie'], tie: PALETTE.tieRed, hair: 'part', turn: 0.35 },
};

function card(w, id, pos, { pose = 'stand', expr = 'neutral', marks = {}, name } = {}) {
  return w.addCard(new Card(CAST[id], { pose, expr, marks, name: name || id })).at(...pos);
}

const at = (i) => (shot) => wordAt(WORDS, shot, i);

/** Settled first frame (tm >= 0.45), one eased move, and slow drift. */
function camera(w, A, B, { tm = 0.65, dur = 1.1, drift = [0.04, 0, -0.04], wobble = 0.14, seed = 0, sun = { az: 0.6, el: 0.55 } } = {}) {
  if (w.siteSun && sun) aimSun(w.siteSun, A.pos, A.look, sun);
  const nudge = (k, s) => ({ ...k, pos: k.pos.map((v, i) => v + drift[i] * s), look: k.look.map((v, i) => v + drift[i] * s) });
  w.cameraFn = keyedCamera(
    B ? [{ t: 0, ...A }, { t: tm, ...nudge(A, tm), ease: 'linear' }, { t: tm + dur, ...B }] : [{ t: 0, ...A }],
    { drift, wobble, seed },
  );
}

function desert(center, r, opts = {}) {
  const w = new World();
  const d = buildRajasthanDesert(w, opts);
  fitSun(d.sun, center, r);
  w.siteSun = d.sun;
  return { w, d };
}

const SHOTS = onWords(WORDS, [
  // 1. Bharat mein ek jagah hai, jahan sarkar khud kehti hai,
  {
    word: 0,
    build(s) {
      const { w } = desert([0, -4], 20, { sunset: true, clear: [[0, 0, 2.2]] });
      const gate = makeFortGate({ locked: false, scale: 1.05 });
      gate.position.set(0.3, 0, -7.2);
      w.scene.add(gate);

      const g = card(w, 'guide', [-0.45, 0, 0.2], { pose: 'hold', expr: 'surprised' });
      g.hold(makeLantern());
      g.swaps([{ t: at(6)(s), pose: 'point', expr: 'shout' }]);

      const A = frameShot([g], { size: 'medium', yaw: -0.25, x: 0.44 });
      const B = frameShot([g], { size: 'medium', yaw: 0.15, x: 0.48, fov: 56 });
      camera(w, A, B, { tm: 0.65, dur: 1.3, drift: [0.03, 0, -0.04], seed: 1, sun: { az: 2.3, el: 0.4 } });
      return w;
    },
  },

  // 2. suraj dhalne ke baad andar mat aana.
  {
    word: 10,
    build(s) {
      const { w } = desert([0, -2], 16, { night: true, clear: [[0, 0, 2.5]] });
      const gate = makeFortGate({ locked: true, scale: 1.0 });
      gate.position.set(0, 0, -4.8);
      w.scene.add(gate);

      const gd = card(w, 'guard', [0.38, 0, -0.4], { pose: 'raise', expr: 'angry' });
      const tr = card(w, 'tourist', [-0.42, 0, 0.2], { pose: 'stand', expr: 'surprised' });
      tr.hold(makeFlashlight(), { hand: 'stand', side: 'L' });
      gd.swaps([{ t: at(14)(s), pose: 'point', expr: 'angry' }]);
      tr.swaps([{ t: at(15)(s), pose: 'stunned', expr: 'stunned' }]);

      const A = frameShot([gd, tr], { size: 'medium', angle: 'low', yaw: 0.22, x: 0.5 });
      const B = frameShot([gd, tr], { size: 'medium', angle: 'low', yaw: -0.18, x: 0.5, fov: 58 });
      camera(w, A, B, { tm: 0.6, dur: 1.2, drift: [-0.04, 0, -0.03], seed: 2, sun: { az: 2.4, el: 0.5 } });
      return w;
    },
  },

  // 3. Rajasthan ka Bhangarh Fort. (wide establishing)
  {
    word: 17,
    size: 'wide',
    build(s) {
      const { w } = desert([0, -10], 34, { clear: [[0, 0, 2.4]] });
      const gate = makeFortGate({ locked: false, scale: 1.15 });
      gate.position.set(0, 0, -9.5);
      w.scene.add(gate);
      const palace = makePalace({ scale: 1.25 });
      palace.position.set(1.5, 0, -21);
      w.scene.add(palace);

      const tr = card(w, 'tourist', [-0.75, 0, -3.2], { pose: 'walk', expr: 'surprised' });
      tr.hold(makeScroll());
      tr.swaps([{ t: at(19)(s), pose: 'point', expr: 'happy' }]);

      const A = frameShot([tr, [0.2, 0, -14]], { size: 'wide', angle: 'low', yaw: -0.2, x: 0.46, fov: 70 });
      const B = frameShot([tr, [0.2, 0, -14]], { size: 'wide', angle: 'low', yaw: 0.12, x: 0.48, fov: 62 });
      camera(w, A, B, { tm: 0.5, dur: 1.4, drift: [0.05, 0.01, -0.06], seed: 3, sun: { az: 1.8, el: 0.6 } });
      return w;
    },
  },

  // 4. ASI ke board par saaf likha hai,
  {
    word: 21,
    build(s) {
      const { w } = desert([0, -2], 14, { clear: [[0, 0, 2.4]] });
      const gate = makeFortGate({ locked: false, scale: 0.95 });
      gate.position.set(-2.5, 0, -9.5);
      w.scene.add(gate);

      const board = makeASIBoard({ highlightRule: false, scale: 1.05 });
      board.position.set(-0.65, 0, -0.3);
      board.rotation.y = 0.16;
      w.scene.add(board);

      const gd = card(w, 'guard', [0.65, 0, 0.15], { pose: 'point', expr: 'neutral' });
      gd.swaps([{ t: at(25)(s), pose: 'hips', expr: 'smug' }]);

      const A = frameShot([gd, [-0.65, 0, -0.3]], { size: 'medium', yaw: 0.12, x: 0.52 });
      const B = frameShot([gd, [-0.65, 0, -0.3]], { size: 'medium', yaw: -0.06, x: 0.52, fov: 52 });
      camera(w, A, B, { tm: 0.55, dur: 1.1, drift: [0, 0, -0.04], seed: 4, sun: { az: 2.55, el: 0.55 } });
      return w;
    },
  },

  // 5. sunrise se pehle aur sunset ke baad entry mana hai.
  {
    word: 28,
    build(s) {
      const { w } = desert([0, -2], 16, { sunset: true, clear: [[0, 0, 2.5]] });
      const gate = makeFortGate({ locked: true, scale: 0.95 });
      gate.position.set(0.4, 0, -5.8);
      w.scene.add(gate);

      const board = makeASIBoard({ highlightRule: true, scale: 0.95 });
      board.position.set(-0.95, 0, -1.7);
      board.rotation.y = 0.22;
      w.scene.add(board);

      const tr = card(w, 'tourist', [-0.25, 0, 0.25], { pose: 'hold', expr: 'surprised' });
      tr.hold(makeFlashlight());
      const gd = card(w, 'guard', [0.5, 0, -0.05], { pose: 'point', expr: 'angry' });
      tr.swaps([{ t: at(35)(s), pose: 'shrug', expr: 'stunned' }]);

      const A = frameShot([tr, gd, [-1.1, 0, -1.7]], { size: 'medium', angle: 'high', yaw: -0.18, x: 0.5 });
      const B = frameShot([tr, gd, [-1.1, 0, -1.7]], { size: 'medium', angle: 'high', yaw: 0.14, x: 0.5, fov: 58 });
      camera(w, A, B, { tm: 0.65, dur: 1.4, drift: [0.03, 0, -0.04], seed: 5, sun: { az: 2.5, el: 0.45 } });
      return w;
    },
  },

  // 6. Log kehte hain, yahan shraap hai.
  {
    word: 38,
    build(s) {
      const { w } = desert([0, -3], 16, { night: true, clear: [[0, 0, 2.2]] });
      const ruins = makeRuinsCluster(61, 8);
      ruins.position.set(0, 0, -1.2);
      w.scene.add(ruins);
      const mist = puffCloud({ at: [0, 0.15, -5.2], r: 3.2, h: 0.8, n: 24, size: 0.75, color: '#4c5f9e', shade: '#1f2854', keys: [[0, 0.65], [2.5, 0.9]], seed: 6 });
      w.scene.add(mist);
      animateFx(w);

      const v = card(w, 'villager', [0, 0, 0.2], { pose: 'stand', expr: 'surprised' });
      v.hold(makeLantern(), { hand: 'stand', side: 'L' });
      v.motion.rock = 0.04;
      v.swaps([{ t: at(42)(s), pose: 'stunned', expr: 'stunned' }]);

      const A = frameShot([v], { size: 'close', angle: 'low', yaw: -0.18, x: 0.5 });
      const B = frameShot([v], { size: 'close', angle: 'low', yaw: 0.12, x: 0.5, fov: 50 });
      camera(w, A, B, { tm: 0.55, dur: 1.2, drift: [0.02, 0, -0.05], seed: 6, sun: { az: 2.2, el: 0.45 } });
      return w;
    },
  },

  // 7. Kahani hai ki ek sadhu ne shart rakhi thi,
  {
    word: 44,
    build(s) {
      const { w } = desert([0, -2], 16, { clear: [[0, 0, 2.6]] });
      const hut = makeSadhuHut({ withFire: true });
      hut.position.set(-1.6, 0, -3.1);
      w.scene.add(hut);
      animateFx(w);

      const sa = card(w, 'sadhu', [-0.4, 0, 0.1], { pose: 'raise', expr: 'angry' });
      const bu = card(w, 'builder', [0.42, 0, -0.1], { pose: 'hold', expr: 'neutral' });
      bu.hold(makeScroll());
      sa.swaps([{ t: at(50)(s), pose: 'point', expr: 'angry' }]);
      bu.swaps([{ t: at(50)(s), pose: 'hold', expr: 'surprised' }]);

      const A = frameShot([sa, bu], { size: 'medium', yaw: 0.25, x: 0.5 });
      const B = frameShot([sa, bu], { size: 'medium', yaw: -0.12, x: 0.5, fov: 56 });
      camera(w, A, B, { tm: 0.55, dur: 1.1, drift: [-0.03, 0, -0.04], seed: 7, sun: { az: 1.2, el: 0.55 } });
      return w;
    },
  },

  // 8. mehlon ki parchhai unki jagah par nahi padni chahiye.
  {
    word: 53,
    build(s) {
      const { w } = desert([0, -4], 22, { clear: [[0, 0, 2.6]] });
      const palace = makePalace({ scale: 0.72 });
      palace.position.set(2.9, 0, -5.8);
      palace.rotation.y = -0.38;
      w.scene.add(palace);

      const hut = makeSadhuHut({ withFire: false });
      hut.position.set(-2.1, 0, -3.2);
      w.scene.add(hut);

      // Visible shadow edge stopping BEFORE the hut
      const shadowBar = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 3.6).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#2b1f29', transparent: true, opacity: 0.45, depthWrite: false }),
      );
      shadowBar.position.set(1.2, 0.025, -3.4);
      w.scene.add(shadowBar);

      const sa = card(w, 'sadhu', [-0.45, 0, 0.15], { pose: 'point', expr: 'angry' });
      const bu = card(w, 'builder', [0.42, 0, -0.15], { pose: 'hold', expr: 'neutral' });
      bu.hold(makeScroll());
      bu.swaps([{ t: at(59)(s), pose: 'stunned', expr: 'surprised' }]);

      const A = frameShot([sa, bu], { size: 'medium', angle: 'high', yaw: -0.26, x: 0.44, fov: 66 });
      const B = frameShot([sa, bu], { size: 'medium', angle: 'high', yaw: 0.14, x: 0.48, fov: 58 });
      camera(w, A, B, { tm: 0.6, dur: 1.3, drift: [0.04, 0, -0.03], seed: 8, sun: { az: -0.8, el: 0.48 } });
      return w;
    },
  },

  // 9. Imaratein oonchi huin, parchhai padi, aur shehar ujad gaya.
  {
    word: 62,
    build(s) {
      const { w } = desert([0, -4], 24, { sunset: true, clear: [[0, 0, 2.8]] });
      const palace = makePalace({ scale: 0.9, ruined: true });
      palace.position.set(2.4, 0, -8.2);
      palace.rotation.y = -0.22;
      w.scene.add(palace);

      const hut = makeSadhuHut({ withFire: false });
      hut.position.set(-2.5, 0, -4.4);
      w.scene.add(hut);

      // Dark sweeping shadow slab that overtakes the hut on "parchhai padi"
      const shadowSlab = new THREE.Mesh(
        new THREE.PlaneGeometry(8.5, 5.5).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#1b1424', transparent: true, opacity: 0.58, depthWrite: false }),
      );
      shadowSlab.position.set(3.0, 0.03, -4.4);
      w.scene.add(shadowSlab);

      const tGrow = at(63)(s);
      const tShadow = at(65)(s);
      const tRuin = at(69)(s);

      const dust = puffCloud({
        at: [1.4, 0.4, -7.2], r: 2.8, h: 1.8, n: 28, size: 1.3, color: '#e6c5a8', shade: '#8a5d48',
        keys: [[tRuin - 0.1, 0], [tRuin + 0.5, 1], [tRuin + 2.0, 0.7]], seed: 9,
      });
      w.scene.add(dust);
      animateFx(w);

      const sa = card(w, 'sadhu', [-0.6, 0, 0.2], { pose: 'raise', expr: 'angry' });
      const bu = card(w, 'builder', [0.55, 0, 0.05], { pose: 'cheer', expr: 'smug' });
      bu.swaps([{ t: tShadow, pose: 'stunned', expr: 'surprised' }, { t: tRuin, pose: 'stunned', expr: 'stunned', marks: { soot: true } }]);
      sa.swaps([{ t: tRuin, pose: 'point', expr: 'angry' }]);

      w.onUpdate((t) => {
        const uGrow = Math.min(1, Math.max(0, (t - tGrow) / 0.9));
        palace.userData.upper.position.y = uGrow * 2.2;
        const uSh = Math.min(1, Math.max(0, (t - tShadow) / 0.8));
        shadowSlab.position.x = 3.2 - uSh * 5.0;
        const uRuin = Math.min(1, Math.max(0, (t - tRuin) / 0.9));
        palace.rotation.z = uRuin * 0.06;
      });

      const A = frameShot([sa, bu], { size: 'full', angle: 'low', yaw: -0.18, x: 0.48 });
      const B = frameShot([sa, bu], { size: 'full', angle: 'low', yaw: 0.15, x: 0.5, fov: 62 });
      camera(w, A, B, { tm: 0.65, dur: 1.6, drift: [0.03, 0.02, -0.05], seed: 9, sun: { az: 2.4, el: 0.4 } });
      return w;
    },
  },

  // 10. Par itihaskar kehte hain,
  {
    word: 71,
    build(s) {
      const w = new World({ grade: 'interior' });
      buildRoom(w, { poolAt: [0, -0.4] });
      const hi = card(w, 'historian', [0, 0, -0.35], { pose: 'stand', expr: 'neutral' });
      hi.hold(makeHistoryBook(), { hand: 'stand', side: 'L' });
      hi.swaps([{ t: at(73)(s), pose: 'point', expr: 'smug' }]);

      const A = frameShot([hi], { size: 'close', yaw: 0.18, x: 0.5 });
      const B = frameShot([hi], { size: 'close', yaw: -0.12, x: 0.5, fov: 50 });
      camera(w, A, B, { tm: 0.5, dur: 0.85, drift: [0, 0, -0.03], seed: 10, sun: null });
      return w;
    },
  },

  // 11. paani ki kami aur badalte haalaat mein shehar dheere dheere khaali hua.
  {
    word: 75,
    build(s) {
      const { w } = desert([0, -2], 18, { clear: [[0, 0, 2.8]] });
      const well = makeDryWell();
      well.position.set(1.6, 0, -2.5);
      w.scene.add(well);
      const ruins = makeRuinsCluster(111, 5);
      ruins.position.set(-3.5, 0, -4.5);
      w.scene.add(ruins);

      const v1 = card(w, 'villager', [-0.55, 0, 0.1], { pose: 'hold', expr: 'surprised', name: 'v1' });
      v1.hold(makeWaterPot());
      const v2 = card(w, 'tourist', [0.35, 0, -0.25], { pose: 'walk', expr: 'neutral', name: 'v2' });
      v2.hold(makeScroll(), { hand: 'stand', side: 'L' });

      const tLeave = at(83)(s);
      v1.swaps([{ t: tLeave, pose: 'walk', expr: 'surprised' }]);
      w.onUpdate((t) => {
        const u = Math.min(1, Math.max(0, (t - tLeave) / 1.4));
        v1.group.position.x = -0.55 - u * 0.45;
        v2.group.position.x = 0.35 - u * 0.45;
      });

      const v1End = { group: { position: new THREE.Vector3(-1.0, 0, 0.1) } };
      const A = frameShot([v1, v2, v1End], { size: 'medium', angle: 'high', yaw: 0.25, x: 0.48 });
      const B = frameShot([v1, v2, v1End], { size: 'medium', angle: 'high', yaw: -0.1, x: 0.5, fov: 62 });
      camera(w, A, B, { tm: 0.65, dur: 1.5, drift: [-0.04, 0, -0.03], seed: 11, sun: { az: 0.7, el: 0.55 } });
      return w;
    },
  },

  // 12. Aur us board par bhoot ka kahin zikr nahi hai, bas ek rule likha hai.
  {
    word: 87,
    build(s) {
      const { w } = desert([0, -2], 14, { clear: [[0, 0, 2.5]] });
      const gate = makeFortGate({ locked: false, scale: 0.95 });
      gate.position.set(-2.6, 0, -9.8);
      w.scene.add(gate);

      const board = makeASIBoard({ highlightRule: true, scale: 1.05 });
      board.position.set(-0.65, 0, -0.3);
      board.rotation.y = 0.14;
      w.scene.add(board);

      const hi = card(w, 'historian', [0.68, 0, 0.12], { pose: 'point', expr: 'smug' });
      hi.swaps([
        { t: at(95)(s), pose: 'shrug', expr: 'smug' },
        { t: at(98)(s), pose: 'thumb', expr: 'happy' },
      ]);

      const A = frameShot([hi, [-0.65, 0, -0.3]], { size: 'medium', yaw: 0.12, x: 0.52 });
      const B = frameShot([hi, [-0.65, 0, -0.3]], { size: 'medium', yaw: -0.06, x: 0.52, fov: 46 });
      camera(w, A, B, { tm: at(97)(s), dur: 1.0, drift: [0, 0, -0.03], seed: 12, sun: { az: 2.55, el: 0.55 } });
      return w;
    },
  },

  // 13. Baaki darawni kahani humne khud banayi.
  {
    word: 102,
    build(s) {
      const { w } = desert([0, -4], 18, { sunset: true, clear: [[0, 0, 2.4]] });
      const gate = makeFortGate({ locked: false, scale: 1.0 });
      gate.position.set(0.4, 0, -8.5);
      w.scene.add(gate);

      const hi = card(w, 'historian', [0, 0, 0.25], { pose: 'hold', expr: 'smug' });
      hi.hold(makeFlashlight());
      hi.swaps([
        { t: at(105)(s), pose: 'shrug', expr: 'happy' },
        { t: at(107)(s) - 0.15, pose: 'cheer', expr: 'happy' },
      ]);

      const A = frameShot([hi], { size: 'close', angle: 'low', yaw: -0.15, x: 0.5 });
      const B = frameShot([hi], { size: 'close', angle: 'low', yaw: 0.14, x: 0.5, fov: 56 });
      camera(w, A, B, { tm: 0.55, dur: 1.2, drift: [0, 0, 0.04], seed: 13, sun: { az: 2.4, el: 0.4 } });
      return w;
    },
  },
]);

export default film({ words: WORDS, shots: SHOTS.map((s) => ({ from: s.from, to: s.to, size: s.size, build: () => s.build(s) })) });
