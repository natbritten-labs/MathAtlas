import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { drawnAt, growTree, incomeAt, reachIn, resinWidth, ringAt } from '@/lib/economic-growth/rings';
import { createPanel } from './panel';
import {
  AHEAD_FRAGMENT, BARK, CRADLE_FRAGMENT, CRADLE_VERTEX, FACE_FRAGMENT, FACE_VERTEX, HALL_FRAGMENT, HALL_VERTEX, MOTE_FRAGMENT, MOTE_VERTEX, NAME_FRAGMENT, NAME_VERTEX, SIDE_FRAGMENT, SIDE_VERTEX,
} from './shaders';
import { BRITAIN, COUNTRIES, INVITE, RATES, TIMES, dollars, placeIn, tellAhead, tellPause, tellRing, tellTree } from './words';
import { UNIT, grain, ringTable } from './wood';

/** Space between two trees, and how high a cradle holds one, as a share of its reach */
const GAP = 0.36;
const STAND = 0.11;
/** Left alone for this long, the hall is walked through, a tree at a time */
const PATIENCE = 30;
const STAY = 14;
/** After a drag the tree waits this long before it grows back */
const HOLD = 3.5;

/** The year shown in the opening: a slow start, five centuries, then the pour */
const yearAt = (t: number) => {
  const marks = [[0, 1252], [4, 1252], [TIMES.rings, 1258], [TIMES.slow, 1400], [TIMES.pour, 1752], [TIMES.slab - 0.8, 2022]];
  const i = Math.max(1, marks.findIndex(([at]) => at > t));
  if (t >= marks[marks.length - 1][0]) return 2022;
  const [[t0, y0], [t1, y1]] = [marks[i - 1], marks[i]];
  return y0 + ((y1 - y0) * (t - t0)) / (t1 - t0);
};

/** The parts of a cradle, each a bar with four sides. The shader gives them their shape. */
function cradle(): THREE.BufferGeometry {
  const [at, part, side]: number[][] = [[], [], []];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const bar = (kind: number, hand: number, from: number, to: number, steps: number) => {
    for (let k = 0; k < steps; k++) for (let c = 0; c < 4; c++) {
      const [t0, t1] = [from + ((to - from) * k) / steps, from + ((to - from) * (k + 1)) / steps];
      const [p, q] = [corners[c], corners[(c + 1) % 4]];
      for (const [t, v] of [[t0, p], [t1, p], [t1, q], [t0, p], [t1, q], [t0, q]] as [number, number[]][]) { at.push(t, v[0], v[1]); part.push(kind); side.push(hand); }
    }
  };
  bar(0, 0, -1, 1, 72);
  for (const hand of [-1, 1]) { bar(1, hand, 0, 1, 1); bar(2, hand, -1, 1, 1); }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  shape.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  return shape;
}

type Held = { ring: number } | { pause: number };

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = container.clientWidth < 1180;
  const phone = Math.min(container.clientWidth, container.clientHeight) < 560;
  const tall = container.clientHeight > container.clientWidth * 1.1;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.5, threshold: 0.8 }, sharpness: { max: phone ? 1.8 : 1.5, min: 0.75 }, samples: phone ? 0 : 4, glow: 0.15,
  });
  if (!stage) return null;
  const { camera, scene, size, renderer } = stage;
  camera.near = 0.01;

  // ---- the trees
  const trees = COUNTRIES.map(({ code }) => growTree(code));
  /** How high the heart of a tree stands, so that its bark rests in the cradle */
  const height = (reach: number, i: number) => {
    let low = 0;
    for (let a = -2.0; a < -1.1; a += 0.03) low = Math.max(low, -Math.sin(a) * drawnAt(reach * (1 + BARK), a, i));
    return low / UNIT + (STAND * reach) / UNIT;
  };
  let across = 0;
  const places = trees.map((tree, i) => {
    const reach = tree.reach / UNIT;
    const wide = reach * (1 + BARK) * 1.03;
    across += wide;
    const x = across;
    across += wide + GAP;
    return { x, y: height(tree.reach, i), reach, wide };
  });
  across -= GAP;
  places.forEach((p) => { p.x -= across / 2; });

  const shared = {
    uWindow: { value: new THREE.Vector3() }, uSun: { value: 1 }, uBeam: { value: new THREE.Vector4(1, -1, 1, 0.2) }, uDust: { value: 0.01 }, uDrift: { value: 0 }, uGrain: { value: grain() }, uTable: { value: ringTable(trees) },
  };
  const disposables: THREE.Texture[] = [shared.uGrain.value, shared.uTable.value];
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own = {}, options: THREE.ShaderMaterialParameters = {}, order = 0) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own }, ...options }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  const hall = {
    uUnproject: { value: new THREE.Matrix4() },
    uTrees: { value: places.map((p) => new THREE.Vector4(p.x, p.y, p.reach, 1)) },
    uReaches: { value: places.map((p) => p.reach) }, uFoot: { value: 1 },
  };
  const filler = new THREE.BufferGeometry();
  filler.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  add(filler, HALL_VERTEX, HALL_FRAGMENT, hall, { depthWrite: false, depthTest: false }, -5);

  const plane = new THREE.PlaneGeometry(2, 2);
  const [turns, deeps] = [1440, 4];
  const around: number[] = [];
  const faces: number[] = [];
  for (let j = 0; j <= deeps; j++) for (let i = 0; i <= turns; i++) around.push((i / turns) * 2 * Math.PI - Math.PI, j / deeps, 0);
  for (let j = 0; j < deeps; j++) for (let i = 0; i < turns; i++) {
    const a = j * (turns + 1) + i;
    faces.push(a, a + turns + 1, a + 1, a + 1, a + turns + 1, a + turns + 2);
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.Float32BufferAttribute(around, 3));
  side.setIndex(faces);
  const stand = cradle();
  const bodies: THREE.Object3D[][] = [];
  const slabs = trees.map((tree, i) => {
    const p = places[i];
    const own = {
      uAt: { value: new THREE.Vector3(p.x, p.y, 0) }, uSize: { value: p.reach * 1.17 }, uLayer: { value: i }, uSeed: { value: i }, uReach: { value: p.reach }, uHeart: { value: tree.heart / UNIT },
      uFront: { value: p.reach }, uStand: { value: p.reach }, uWait: { value: new THREE.Vector2(9, 1) }, uMark: { value: new THREE.Vector4() }, uAfter: { value: 0 }, uLit: { value: 1 }, uShine: { value: 0.4 }, uBright: { value: 1.5 },
    };
    bodies.push([
      add(side, SIDE_VERTEX, SIDE_FRAGMENT, own, { side: THREE.DoubleSide }, 1),
      add(plane, FACE_VERTEX, FACE_FRAGMENT, own, { transparent: true }, 3),
      add(stand, CRADLE_VERTEX, CRADLE_FRAGMENT, own, { side: THREE.DoubleSide }, 2),
    ]);
    return own;
  });

  // ---- their names, in letters that stand on the floor
  const letters = COUNTRIES.map(({ name }, i) => {
    const sheet = document.createElement('canvas');
    [sheet.width, sheet.height] = [640, 112];
    const ink = sheet.getContext('2d')!;
    ink.font = 'italic 82px Georgia, serif';
    ink.textAlign = 'center';
    ink.fillStyle = '#fff';
    ink.fillText(name, 320, 84);
    const texture = new THREE.CanvasTexture(sheet);
    texture.anisotropy = 4;
    disposables.push(texture);
    const own = { uName: { value: texture }, uFeet: { value: new THREE.Vector3(places[i].x, 0, 0) }, uWide: { value: new THREE.Vector2(1, 1) }, uSeen: { value: 0 } };
    // The plain letters, and turned over in the floor
    for (const low of [0, 1]) add(new THREE.PlaneGeometry(1, 1).translate(0, 0, low), NAME_VERTEX, NAME_FRAGMENT, own, { transparent: true, depthWrite: false, side: THREE.DoubleSide }, 4);
    return own;
  });

  const motes = new THREE.BufferGeometry();
  const luck = (n: number) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
  const many = phone ? 220 : 480;
  motes.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: many * 3 }, (_, i) => luck(i + 1)), 3));
  motes.setAttribute('aLuck', new THREE.Float32BufferAttribute(Array.from({ length: many * 3 }, (_, i) => luck(i + 5000.5)), 3));
  const mote = { uTime: { value: 0 }, uPixels: { value: 1 }, uRoom: { value: new THREE.Vector4(0, 0, 0, 1) } };
  const specks = new THREE.Points(motes, new THREE.ShaderMaterial({
    vertexShader: MOTE_VERTEX, fragmentShader: MOTE_FRAGMENT, uniforms: { ...shared, ...mote }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  specks.frustumCulled = false;
  specks.renderOrder = 5;
  scene.add(specks);

  const beyond = { uAt: { value: new THREE.Vector3() }, uSize: { value: 1 }, uSeed: { value: 0 }, uReach: { value: 1 }, uLatest: { value: 1 }, uRate: { value: 0.02 }, uYears: { value: 0 }, uPale: { value: 0 } };
  const ghosts = add(plane, FACE_VERTEX, AHEAD_FRAGMENT, beyond, { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }, 4);
  ghosts.visible = false;

  // ---- what the visitor is looking at
  let active = BRITAIN;
  let clock = calm ? 1e3 : 0;
  let free = calm;
  let touched = -1e3;       // when the visitor last did something
  let moved = -1e3;         // when the walk last went on by itself
  let held: Held | null = null;
  let back: number | null = null; // the year a drag has gone back to
  let released = -1e3;
  let handed = false;       // whether the invitation has been given again since
  let rate: number | null = null;
  const fronts = trees.map((t) => t.reach);

  const panel = createPanel(container, small, (i) => { takeOver(); go(i); say(tellTree(i, trees[i])); }, () => {
    takeOver();
    const k = rate === null ? 0 : RATES.indexOf(rate) + 1;
    rate = RATES[k] ?? null;
    beyond.uYears.value = calm && rate ? 50 : 0;
    if (rate) { beyond.uRate.value = rate; held = null; back = null; read(); }
    panel.ahead(rate);
    say(rate ? tellAhead(rate) : INVITE);
  });
  const go = (i: number) => {
    if (i !== active) { held = null; back = null; }
    active = i;
    panel.mark(i);
    read();
  };
  /** Tell the year and income of whatever is held */
  const read = () => {
    const tree = trees[active];
    if (!held) { panel.read(null); return; }
    if ('pause' in held) {
      const { from, to } = tree.pauses[held.pause];
      const lowest = Math.min(...tree.incomes.slice(from - tree.start, to - tree.start + 1));
      panel.read({ year: from === to ? `${from}` : `${from}–${to}`, place: placeIn(active, from), income: `as low as ${dollars(lowest)}` });
    } else {
      const ring = tree.rings[held.ring];
      const year = ring?.year ?? tree.start;
      panel.read({ year: `${year}`, place: placeIn(active, year), income: `about ${dollars(ring?.outer ?? tree.heart)}` });
    }
  };
  const takeOver = () => {
    touched = clock;
    handed = false;
    if (free) return;
    free = true;
    held = null;
    panel.read(null);
    panel.show();
  };
  panel.mark(active);
  if (calm) panel.show();

  // ---- where the eye is
  /** Where the eye looks and from how far, which way round, how far down the screen that lies, the size of what it looks at, and whether that is the whole hall */
  interface View { x: number; y: number; fit: number; yaw: number; pitch: number; shift: number; span: number; hall: number }
  const box = { mid: 0.5, high: 0.7, wide: 0.9 };
  const lens = Math.tan((30 * Math.PI) / 360);
  /** Far enough away to see all of something between the words and the foot */
  const away = (high: number, wide: number) => Math.max(high / (lens * box.high), wide / (lens * camera.aspect * box.wide));
  const slabView = (i: number): View => {
    const p = places[i];
    if (rate && i === active) {
      const last = beyond.uLatest.value * (1 + rate) ** 50;
      const high = Math.max(p.y + p.reach, p.y + (tall ? 0.80 : 1) * last) / 2 + 0.06;
      return { x: p.x, y: high - 0.10, fit: away(high, (tall ? 0.80 : 0.72) * last), yaw: 0.04, pitch: 0.05, shift: box.mid, span: p.reach * 1.2, hall: 0 };
    }
    // From the letters on the floor to the top of the bark. Smaller trees are not brought nearer than this, so that they still look small.
    const high = Math.max((p.y + p.reach * 1.07) / 2 + 0.075, 0.62);
    return { x: p.x, y: tall ? p.y - 0.06 : high - 0.13, fit: away(high, p.reach * 1.07), yaw: -0.13, pitch: 0.045, shift: tall ? box.mid - 0.01 : box.mid, span: Math.max(p.reach, 0.5), hall: 0 };
  };
  const hallView = (t: number): View => {
    if (tall) {
      // A narrow screen walks along the row instead
      const from = places[0].x, to = places[5].x;
      return { x: from + (to - from) * smooth((t - TIMES.hall - 0.6) / (TIMES.over - TIMES.hall - 1.6)), y: 1.05, fit: 2.1 / (lens * camera.aspect), yaw: 0.10, pitch: 0.035, shift: 0.52, span: 1, hall: 1 };
    }
    return { x: 0, y: 1.2, fit: (across / 2 + 0.25) / (lens * camera.aspect), yaw: -0.07, pitch: 0.06, shift: 0.60, span: 1, hall: 1 };
  };
  const blend = (a: View, b: View, t: number): View => {
    const m = (p: number, q: number) => p + (q - p) * t;
    return {
      x: m(a.x, b.x), y: m(a.y, b.y), fit: a.fit * (b.fit / a.fit) ** t, yaw: m(a.yaw, b.yaw), pitch: m(a.pitch, b.pitch), shift: m(a.shift, b.shift),
      span: a.span * (b.span / a.span) ** t, hall: m(a.hall, b.hall),
    };
  };
  let view: View = { x: 0, y: 1, fit: 5, yaw: 0, pitch: 0, shift: 0.5, span: 1, hall: 0 };
  let trail = Math.log(trees[BRITAIN].heart / UNIT);   // the eye falls back a little after the wood
  let turned = 0;
  let turning = 0;          // the way the eye looks now
  let [stir, hand, reachOut] = [0, 0, 0]; // where the shimmer has run to, and where the pointer has it and wants it
  let standing = 1;         // how large the chosen tree's cradle is: it grows with the first tree
  const look = (v: View) => {
    const drift = calm ? 0 : 1;
    const yaw = v.yaw + turned + drift * 0.055 * Math.sin(clock * 0.19);
    const pitch = Math.max(0.0, v.pitch + drift * 0.012 * Math.sin(clock * 0.15 + 1));
    turning = yaw;
    camera.position.set(v.x + Math.sin(yaw) * Math.cos(pitch) * v.fit, v.y + Math.sin(pitch) * v.fit, Math.cos(yaw) * Math.cos(pitch) * v.fit);
    camera.lookAt(v.x, v.y, 0);
    camera.setViewOffset(size.w, size.h, 0, (0.5 - v.shift) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
    hall.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  };

  const ease = (dt: number, speed: number) => (calm ? 1 : 1 - Math.exp(-dt * speed));
  let first = true;
  stage.run((dt, time) => {
    clock = time;
    const tree = trees[active];
    const p = places[active];
    if (!free && clock > TIMES.over) { free = true; moved = clock; panel.show(); }
    if (free && !calm && clock - touched > PATIENCE && clock - moved > STAY) {
      moved = clock;
      if (touched > 0 && !handed) say(INVITE);
      handed = true;
      if (rate) { rate = null; panel.ahead(null); }
      go((active + 1) % trees.length);
    }

    // ---- time in the wood
    const year = free ? tree.end : yearAt(clock);
    let goal: View;
    if (!free) {
      const front = reachIn(tree, year);
      fronts[active] = front;
      trail += (Math.log(front / UNIT) - trail) * ease(dt, 0.85);
      const from = places[BRITAIN];
      standing = front / tree.reach;
      const now = front / UNIT;
      const size = Math.exp(trail);
      const heart = height(front, BRITAIN);
      const half = size * 1.17;
      const close: View = {
        x: from.x, y: heart - 0.10 * size, fit: away(half, size * 1.10), yaw: -0.62 * (1 - smooth(clock / 24)) - 0.13, pitch: 0.12 * (1 - smooth(clock / 24)) + 0.045, shift: box.mid, span: size, hall: 0,
      };
      // As the wood pours out, the eye rides low over it, just behind the edge, and the rings stream by beneath
      const ride: View = {
        x: from.x + (tall ? 0.36 : 0.32) * now, y: heart + 0.10 * now, fit: (tall ? 1.55 : 1.12) * now, yaw: -1.16 + 0.12 * smooth((clock - TIMES.pour) / 7), pitch: 0.16, shift: 0.56, span: now, hall: 0,
      };
      const riding = smooth((clock - TIMES.pour - 0.2) / 2.0) * (1 - smooth((clock - TIMES.slab + 1.9) / 2.8));
      const h = hallView(clock);
      goal = blend(blend(blend(close, ride, riding), h, smooth((clock - TIMES.hall + 1.2) / 3.6)), slabView(BRITAIN), smooth((clock - TIMES.over + 2.4) / 3));
      stir += dt * 0.55 * riding;
      view = goal;
      // The year runs with the wood, then 1800 is lit
      if (clock < TIMES.slab) {
        const y = Math.floor(year);
        panel.read({ year: `${y}`, place: placeIn(active, y), income: `about ${dollars(tree.incomes[Math.min(y, tree.end) - tree.start])}` });
        held = null;
      } else if (clock < TIMES.slab + 5) {
        if (!held) { held = { ring: tree.rings.findIndex((r) => r.year === 1800) }; read(); }
      } else if (held) { held = null; read(); }
    } else {
      goal = slabView(active);
      const k = first ? 1 : ease(dt, 2.2);
      view = blend(view, goal, k);
      if (back !== null && !calm && clock - released > HOLD && released > 0) back = null;
      trees.forEach((t, i) => {
        const to = i === active && back !== null ? Math.max(t.heart, reachIn(t, back)) : t.reach;
        fronts[i] += (to - fronts[i]) * ease(dt, back !== null ? 16 : 1.6);
      });
    }
    hand += (reachOut - hand) * ease(dt, 5);
    if (free) standing += (1 - standing) * ease(dt, 1.6);
    first = false;
    look(view);

    slabs.forEach((s, i) => {
      const t = trees[i];
      s.uFront.value = fronts[i] / UNIT;
      s.uBright.value = 0.95 + 1.9 * (1 - smooth((Math.log(view.span) - Math.log(0.06)) / Math.log(5)));
      s.uAfter.value = free ? 0.20 : 0;
      s.uLit.value += ((i === active || (!free && clock > TIMES.hall - 1) ? 1 : free ? 0.42 : clock > TIMES.slab - 1.9 ? 0.3 : 0) - s.uLit.value) * ease(dt, 2);
      s.uShine.value = 0.40 + (calm ? 0 : 0.30 * Math.sin(clock * 0.23 + i)) + turning + stir + hand;
      // The first tree stands alone until its wood has poured out
      const there = free || i === BRITAIN || clock > TIMES.slab - 1.9;
      bodies[i].forEach((b) => { b.visible = there; });
      hall.uTrees.value[i].z = there ? fronts[i] / UNIT : 0;
      hall.uTrees.value[i].w = s.uLit.value;
      // Other trees come into the light with the hall
      const seat = i === active ? standing : 1;
      s.uAt.value.y = hall.uTrees.value[i].y = seat < 0.999 ? height(seat * t.reach, i) : places[i].y;
      s.uStand.value = Math.max(seat * t.reach, fronts[i]) / UNIT;
      // Resin gathers while the wood waits
      const now = i === active ? (back ?? year) : t.end;
      const pause = t.pauses.find((q) => now >= q.from - 1 && now <= q.to + 1 && fronts[i] <= q.level * 1.0001);
      if (pause) s.uWait.value.set((pause.level - resinWidth(pause)) / UNIT, Math.min(1, Math.max(0, now - pause.from + 1) / (pause.to - pause.from + 1)));
      else s.uWait.value.set(99, 1);
      const m = s.uMark.value;
      const shown = i === active ? held : null;
      if (shown) {
        if ('pause' in shown) { const q = t.pauses[shown.pause]; m.set((q.level - resinWidth(q)) / UNIT, q.level / UNIT, m.z, 1); }
        else {
          const r = t.rings[shown.ring];
          m.set((r?.inner ?? t.heart) / UNIT, (r?.outer ?? t.heart) / UNIT, m.z, 0);
        }
      }
      m.z += ((shown ? 1 : 0) - m.z) * ease(dt, shown ? 14 : 5);
    });

    // ---- light and dust
    shared.uSun.value = calm ? 1 : smooth(clock / 2.4);
    const { span, hall: whole } = view;
    const m = (p: number, q: number) => p + (q - p) * whole;
    shared.uBeam.value.set(m(0.80 * span, 3.15), m(-1.7 * span, -2.6), m(1.35 * span, 3.0), m(0.20 * span, 0.34));
    shared.uDust.value = m(0.0060 / span, 0.0050);
    shared.uDrift.value = calm ? 3 : clock * 0.09;
    hall.uFoot.value = span;
    const sway = calm ? 0 : Math.sin(clock * 0.11);
    shared.uWindow.value.set(m(places[active].x + 0.08 * sway * span, 0), m(slabs[active].uAt.value.y, 1.1), 0);
    mote.uTime.value = calm ? 40 : clock;
    mote.uPixels.value = stage.rows / (2 * lens);
    mote.uRoom.value.set(view.x, view.y, 0, Math.min(2.6, m(span * 1.25, 2.6)));

    // Letters keep their size on the screen
    const cap = ((small ? 27 : 34) / size.h) * 2 * lens * view.fit;
    letters.forEach((l, i) => {
      const seen = free ? 1 : i === BRITAIN ? smooth((clock - TIMES.slab) / 1.5) : smooth((clock - TIMES.hall + 0.5) / 1.5);
      // Beside a tree only its own name is there, in the row all six
      l.uSeen.value += (seen * (i === active ? 1 : smooth(view.hall * 2 - 0.6)) - l.uSeen.value) * ease(dt, 4);
      l.uWide.value.set((cap * 640) / 112, cap);
      // On the line from the eye to the foot of the tree, so that name and tree stand together from any side
      const z = 0.20 * places[i].reach + (tall ? 0.24 : 0.30) + 1.05 * view.hall;
      l.uFeet.value.set(places[i].x + ((camera.position.x - places[i].x) * z) / camera.position.z, 0, z);
    });

    const pale = beyond.uPale;
    pale.value += ((rate ? 1 : 0) - pale.value) * ease(dt, 3);
    ghosts.visible = pale.value > 0.01;
    if (rate) {
      beyond.uAt.value.set(p.x, p.y, 0.002);
      beyond.uSeed.value = active;
      beyond.uReach.value = p.reach;
      beyond.uLatest.value = tree.latest / UNIT;
      beyond.uYears.value = Math.min(50, beyond.uYears.value + (calm ? 50 : dt * 11));
      beyond.uSize.value = (tree.latest / UNIT) * 1.03 ** 50 * 1.1;
    }
  }, () => {
    camera.fov = 30;
    camera.updateProjectionMatrix();
    // Clear of the words above, and of the buttons or the link below
    const top = tall ? 0.215 : Math.max(0.21, 206 / size.h);
    const foot = small ? 1 - 225 / size.h : 1 - 88 / size.h;
    box.mid = (top + foot) / 2;
    box.high = foot - top;
    box.wide = 0.97;
  });

  // ---- fingers and keys
  const ray = new THREE.Raycaster();
  /** The place on the trees' plane under a point of the screen */
  const onPlane = (x: number, y: number): [number, number] => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    const { origin: o, direction: d } = ray.ray;
    const t = -o.z / Math.min(d.z, -1e-6);
    return [o.x + t * d.x, o.y + t * d.y];
  };
  const incomeUnder = (i: number, [x, y]: [number, number]) => {
    const [dx, dy] = [x - places[i].x, y - places[i].y];
    return incomeAt(Math.hypot(dx, dy) * UNIT, Math.atan2(dy, dx), i);
  };
  /** What lies there: a ring, or the resin on its outer side. The aim need not be better than a pixel or two. */
  const pick = (income: number): Held => {
    const tree = trees[active];
    const pixel = ((2 * lens * view.fit) / size.h) * UNIT;
    let best = -1;
    let near = Infinity;
    tree.pauses.forEach((p, k) => {
      // A short wait is found only by an exact aim, a long one also from a little way off
      const wide = Math.max(resinWidth(p), pixel * Math.min(3, 0.4 + p.loss));
      const d = Math.abs(p.level - wide / 2 - income);
      if (d < wide / 2 + 0.3 * pixel && d / wide < near) { near = d / wide; best = k; }
    });
    return best >= 0 ? { pause: best } : { ring: ringAt(tree, income) };
  };
  const hold = (next: Held) => { held = next; read(); };
  const yearOf = (h: Held) => ('pause' in h ? trees[active].pauses[h.pause].to : trees[active].rings[h.ring]?.year ?? trees[active].start);

  let keys = false;
  let still: number | null = null;  // where the keys are among all stops
  const stops = () => {
    const tree = trees[active];
    return [{ ring: -1 }, ...tree.rings.map((_, ring) => ({ ring })), ...tree.pauses.map((_, pause) => ({ pause }))].sort((a, b) => yearOf(a) - yearOf(b)) as Held[];
  };
  const down = () => { keys = false; still = null; panel.aloud(false); released = -1e3; };
  const up = () => { if (back !== null) released = clock; };
  const key = (e: KeyboardEvent) => {
    if (!keys) panel.aloud(true);
    keys = true;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      takeOver();
      still = null;
      const next = (active + (e.key === 'ArrowDown' ? 1 : trees.length - 1)) % trees.length;
      go(next);
      say(tellTree(next, trees[next]));
    }
  };
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointerup', up);
  container.addEventListener('pointercancel', up);
  container.addEventListener('keydown', key, true);

  return {
    hover(at) {
      if (at && !calm) reachOut = (at.x / size.w - 0.5) * 1.5 + (at.y / size.h - 0.5) * 0.7;
      if (!free || back !== null || rate) return;
      if (!at) { if (!keys) { held = null; read(); } return; }
      keys = false;
      const income = incomeUnder(active, onPlane(at.x, at.y));
      if (income > trees[active].reach * 1.02) { held = null; read(); return; }
      touched = Math.max(touched, clock - PATIENCE / 2);
      hold(pick(income));
    },
    drag(dx, _dy, at) {
      takeOver();
      if (at && !calm) reachOut = (at.x / size.w - 0.5) * 1.5;
      if (rate) { rate = null; panel.ahead(null); }
      const tree = trees[active];
      if (back === null) say(INVITE); // the last sentence was about another ring
      if (at) {
        const income = incomeUnder(active, onPlane(at.x, at.y));
        // Beyond the bark a drag only looks at the hall from another side
        if (back === null && income > tree.reach * (1 + 2 * BARK)) { turned = Math.max(-0.35, Math.min(0.35, turned - dx * 0.0015)); return; }
        hold(pick(Math.min(income, tree.reach)));
        back = yearOf(held!);
        return;
      }
      const all = stops();
      if (still === null) still = all.length - 1;
      else still = Math.max(0, Math.min(all.length - 1, still - Math.sign(dx)));
      hold(all[still]);
      back = yearOf(all[still]);
      released = clock + 8;
    },
    tap(x, y) {
      takeOver();
      if (keys) {
        still = null;
        const next = (active + 1) % trees.length;
        go(next);
        say(tellTree(next, trees[next]));
        return;
      }
      const spot = onPlane(x, y);
      const other = places.findIndex((p, i) => i !== active && Math.hypot(spot[0] - p.x, spot[1] - p.y) < p.wide);
      if (other >= 0) { go(other); say(tellTree(other, trees[other])); return; }
      const income = incomeUnder(active, spot);
      back = null;
      if (rate) { rate = null; panel.ahead(null); }
      if (income > trees[active].reach * (1 + BARK)) { held = null; read(); say(INVITE); return; }
      hold(pick(income));
      say('pause' in held! ? tellPause(trees[active], held.pause) : tellRing(trees[active], (held as { ring: number }).ring));
    },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointerup', up);
      container.removeEventListener('pointercancel', up);
      container.removeEventListener('keydown', key, true);
      panel.dispose();
      disposables.forEach((t) => t.dispose());
      renderer.renderLists.dispose();
      stage.dispose();
    },
  };
}
