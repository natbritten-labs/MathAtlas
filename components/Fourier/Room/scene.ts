import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import type { Pt } from '@/lib/fourier/epicycles';
import { PICTURES } from '@/lib/fourier/pictures';
import { CIRCLES, curveOf, FINE, machineFor, missBy, share, type Machine } from '@/lib/fourier/turning';
import {
  LINE_FRAGMENT, LINE_VERTEX, RING_FRAGMENT, RING_VERTEX, SPECK_FRAGMENT, SPECK_VERTEX, TABLE_FRAGMENT, TABLE_VERTEX, TIP_FRAGMENT, TIP_VERTEX,
} from './shaders';

/** Every joint of the chain draws a curve of its own. These are the ones that hang above the table while circles are being added, by how many circles they use. */
const LEVELS = [2, 3, 5, 8, 14, 26];
/** Rows of the texture of places: the levels, then these */
const LINE = LEVELS.length;
const CHAIN = LINE + 1;
const STAND = LINE + 2;
const GHOST = LINE + 3;
const ROWS = LINE + 4;
const POINTS = FINE + 1;

/** How high the first circle is when all of them are there, and how the rest come down from it */
const TOP = 0.5;
const FALL = 0.8;
/** How many circles there are during the opening: [second, circles] */
const GROWTH: [number, number][] = [[0, 1], [7, 1], [8.8, 2], [13.2, 2], [23.5, CIRCLES]];
const OPENED = GROWTH[GROWTH.length - 1][0];
/** How wide a picture may be */
const WIDE = 2.6;
/** The picture floats just above the glass, so that you see it twice */
const FLOAT = 0.06;
/** Seconds that a finished picture stays, that it takes to melt, and that the next one takes to grow */
const STAY = 22;
const MELT = 4.5;
const GROW = 11;
/** What tapping goes through */
const COUNTS = [1, 3, 10, 50, CIRCLES];

/** The colours that a line keeps once it has cooled: at its beginning, and half way */
const INKS: Record<string, [string, string]> = {
  hummingbird: ['#10c49a', '#1f86ff'], rose: ['#1fae6a', '#ff1f49'], butterfly: ['#2f62ff', '#7a48ff'], yours: ['#1f86ff', '#5a5cff'],
};
/** Circles that turn anticlockwise are silver, and clockwise ones pale gold */
const WAYS = ['#8fb4f5', '#f0c98a'];
const MANY = CIRCLES.toLocaleString('en-GB');

/** Counting circles by eye goes by ratios, so journeys between two numbers of circles do too */
const between = (from: number, to: number, f: number) => Math.expm1(Math.log1p(from) + (Math.log1p(to) - Math.log1p(from)) * f);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.24, radius: 0.5, threshold: 0.6 }, sharpness: { max: 2, min: 0.8 }, samples: 4, glow: 0.12,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  camera.fov = 30;

  const places = new Float32Array(POINTS * ROWS * 4);
  const table = (data: Float32Array, w: number) => {
    const t = new THREE.DataTexture(data, w, ROWS, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    return t;
  };
  const looks = new Float32Array(2 * ROWS * 4);
  const [placed, looked] = [table(places, POINTS), table(looks, 2)];
  const inks = INKS.hummingbird.map((c) => new THREE.Color(c));
  const shared = {
    uPlaces: { value: placed }, uLooks: { value: looked }, uInks: { value: inks }, uMeet: { value: new THREE.Vector2(0.3, 0.7) }, uScreen: { value: new THREE.Vector2(1, 1) },
    uPen: { value: 0 }, uLaps: { value: 0 }, uFaint: { value: 0 }, uWays: { value: WAYS.map((c) => new THREE.Color(c)) },
    uTip: { value: new THREE.Vector3() }, uTipLight: { value: 1 }, uClock: { value: 0 }, uLap: { value: 6 }, uDots: { value: 1000 }, uEmbers: { value: 1 },
  };
  const glow = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, more: Record<string, THREE.IUniform> = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...shared, ...more }, defines: { POINTS, LINE_ROW: LINE }, ...glow,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = scene.children.length;
    scene.add(mesh);
    return mesh;
  };

  add(new THREE.PlaneGeometry(40, 40), TABLE_VERTEX, TABLE_FRAGMENT);
  const strip = (rows: number[]) => {
    const g = new THREE.InstancedBufferGeometry();
    const [at, faces]: [number[], number[]] = [[], []];
    for (let i = 0; i < POINTS - 1; i++) {
      at.push(i, -1, 0, i, 1, 0, i, -1, 1, i, 1, 1);
      faces.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 1, 4 * i + 3, 4 * i + 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setIndex(faces);
    g.setAttribute('aRow', new THREE.InstancedBufferAttribute(new Float32Array(rows), 2));
    return g;
  };
  // Light that the line throws on the glass, then the lines and their reflections
  add(strip([LINE, 1]), LINE_VERTEX, LINE_FRAGMENT, { uWide: { value: 0.3 } });
  add(strip(Array.from({ length: ROWS }, (_, i) => [i, -1, i, 1]).flat()), LINE_VERTEX, LINE_FRAGMENT, { uWide: { value: 0 } });

  // Rings: the big ones finely cut, and hundreds of small ones
  const rings = [[0, 44, 160], [44, CIRCLES, 20]].map(([from, to, round]) => {
    const g = new THREE.InstancedBufferGeometry();
    const [at, faces]: [number[], number[]] = [[], []];
    for (let i = 0; i <= round; i++) for (let j = 0; j < 3; j++) {
      at.push((i / round) * 2 * Math.PI, j, 0);
      if (i && j) { const k = i * 3 + j; faces.push(k - 4, k - 3, k, k - 4, k, k - 1); }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setIndex(faces);
    const [where, how] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array((to - from) * 4), 4));
    g.setAttribute('aWhere', where);
    g.setAttribute('aHow', how);
    for (const mirror of [-1, 1]) add(g, RING_VERTEX, RING_FRAGMENT, { uMirror: { value: mirror } });
    return { from, to, where, how };
  });

  const EMBERS = 260;
  const DUST = 240;
  const seeds = new THREE.BufferGeometry();
  seeds.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: EMBERS + DUST }, (_, i) => [i < EMBERS ? 0 : 1, 0, 0]).flat(), 3));
  seeds.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: (EMBERS + DUST) * 4 }, Math.random), 4));
  const specks = new THREE.Points(seeds, new THREE.ShaderMaterial({
    vertexShader: SPECK_VERTEX, fragmentShader: SPECK_FRAGMENT, uniforms: shared, defines: { POINTS, LINE_ROW: LINE }, ...glow,
  }));
  specks.frustumCulled = false;
  specks.renderOrder = scene.children.length;
  scene.add(specks);
  add(new THREE.PlaneGeometry(2, 2), TIP_VERTEX, TIP_FRAGMENT);

  // ---- what is being drawn
  const machines = PICTURES.map(({ line }) => {
    const [xs, ys] = [line.map((p) => p[0]), line.map((p) => p[1])];
    const [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // Big enough to fill the table, unless the first ring would then be in the way of the words
    const k = Math.min(WIDE / (r - l), 1.72 / (t - b), 0.58 / machineFor(line, true).circles[0].radius);
    return machineFor(line.map(([x, y]): Pt => [(x - (l + r) / 2) * k, (y - (b + t) / 2) * k]), true);
  });
  let which = 0;
  let machine: Machine = machines[0];
  let whole = 1; // the sum of all its radii
  let count = 1;
  const heights = new Float32Array(CIRCLES + 1);
  const take = (next: Machine, name: string) => {
    machine = next;
    whole = Math.max(1e-6, next.circles.reduce((sum, c) => sum + c.radius, 0));
    // The rose turns red where the flower begins
    if (name === 'rose') shared.uMeet.value.set(0.27, 0.32); else shared.uMeet.value.set(0.3, 0.7);
    INKS[name].forEach((c, i) => inks[i].set(c));
  };
  take(machines[which], PICTURES[which].name);

  /** Work out every curve: each one is what is left if you stop adding circles there */
  const work = () => {
    let left = 0;
    heights[CIRCLES] = FLOAT;
    for (let i = CIRCLES - 1; i >= 0; i--) {
      // A ring hangs above the table by what all the rings after it add up to
      heights[i] = FLOAT + TOP * Math.pow(left / whole, FALL);
      left += machine.circles[i].radius * share(count, i);
    }
    const put = (row: number, n: number, height: number) => {
      const { x, y } = curveOf(machine, n);
      for (let j = 0; j < POINTS; j++) places.set([x[j % FINE], height, -y[j % FINE], 1], (row * POINTS + j) * 4);
    };
    LEVELS.forEach((n, i) => { if (n < count + 1) put(i, Math.min(n, count), heights[n - 1]); });
    put(LINE, count, FLOAT);
  };

  const colour = new THREE.Color();
  /** `cools` is how fast the line cools behind the pen, and 0 for one that is not drawn with light */
  const look = (row: number, strength: number, width: number, cools: number, base: number, c = colour) =>
    looks.set([c.r, c.g, c.b, strength, width, cools, base, 0], row * 8);

  /** Set the chain and its rings as they stand at time t, in laps */
  const turn = (t: number) => {
    let [x, y] = machine.centre;
    const from = CHAIN * POINTS * 4;
    places.set([x, 0, -y, 1, ...Array.from({ length: POINTS - 1 }, () => [x, heights[0], -y, 1]).flat()], STAND * POINTS * 4);
    places.set([x, heights[0], -y, 1], from);
    for (let i = 0; i < CIRCLES; i++) {
      const { freq, re, im, radius } = machine.circles[i];
      const here = share(count, i);
      const set = i < rings[0].to ? rings[0] : rings[1];
      const angle = 2 * Math.PI * ((freq * t) % 1);
      const r = radius * here;
      set.where.array.set([x, heights[i], -y, r], (i - set.from) * 4);
      set.how.array.set([Math.atan2(im, re) + angle, freq, Math.min(1, here * 3) * (r > 4e-4 ? 1 : 0) * (0.07 + 0.93 * Math.min(1, r * 5)), Math.min(0.034, 0.012 + r * 0.07, r * 0.5)], (i - set.from) * 4);
      const [c, s] = [Math.cos(angle) * here, Math.sin(angle) * here];
      x += re * c - im * s;
      y += re * s + im * c;
      // Along the arm to the rim, then straight down to the next ring
      const bright = Math.min(1, r * 14);
      places.set([x, heights[i], -y, bright, x, heights[i + 1], -y, bright], from + (2 * i + 1) * 4);
    }
    for (let j = 2 * CIRCLES + 1; j < POINTS; j++) places.set([x, FLOAT, -y, 0], from + j * 4);
    rings.forEach((g) => { g.where.needsUpdate = g.how.needsUpdate = true; });
    shared.uTip.value.set(x, FLOAT, -y);
  };

  // ---- the visitor's own line
  let path: Pt[] = [];
  let drawing = false;
  let lastMove = -1e3;
  let mine = false;
  let ghost = 0; // what is left of the last line, sinking into the glass

  let now = 0;
  let skip = 0;
  let pen = 0;
  let laps = 0;
  let journey: { from: number; to: number; start: number; long: number } | null = null;
  let quiet = OPENED; // when something last happened
  let melting = false;
  let begun = false; // the opening is over
  let worked = '';
  const walk = { a: 0, e: 0, da: 0, de: 0 };
  const go = (to: number, long: number) => { journey = { from: count, to, start: now, long: calm ? 0 : long }; };
  const opened = () => calm || now >= OPENED;

  stage.run((dt, clock) => {
    now = clock + skip;
    if (drawing && performance.now() - lastMove > 300) finish();

    if (!opened()) {
      const i = Math.max(1, GROWTH.findIndex(([at]) => at > now));
      const [[t0, a], [t1, b]] = [GROWTH[i - 1], GROWTH[i]];
      const f = (now - t0) / (t1 - t0);
      count = between(a, b, i === GROWTH.length - 1 ? f * (0.35 + 0.65 * f) : smooth(f));
    } else if (journey) {
      const f = journey.long ? Math.min(1, (now - journey.start) / journey.long) : 1;
      count = between(journey.from, journey.to, smooth(f));
      if (f === 1) {
        journey = null;
        quiet = now;
        if (melting) {
          melting = false;
          mine = false;
          which = (which + 1) % PICTURES.length;
          take(machines[which], PICTURES[which].name);
          worked = '';
          go(CIRCLES, GROW);
        }
      }
    } else if (!begun) count = CIRCLES;
    begun ||= opened();
    if (!calm && !drawing && !journey && opened() && now - quiet > (mine || count < CIRCLES ? STAY * 1.6 : STAY)) {
      melting = true;
      go(0, MELT);
    }

    // One circle goes round quickly, and a long chain slowly enough to follow
    const lap = 5.5 + 9 * smooth(Math.log(Math.max(1, count)) / 4);
    if (!calm && !drawing) { pen += dt / lap; laps += dt / lap; }
    if (calm) { pen = drawing || mine ? 0.5 : 0.13; laps = 2; }

    const key = `${count}`;
    if (key !== worked) { work(); worked = key; }
    turn(pen);

    // The drafts are there while circles are added, and are gone when the picture is
    const draft = 1 - smooth((Math.log(Math.max(1, count)) - 3.2) / 2.2);
    LEVELS.forEach((n, i) => look(i, 0.34 * share(count, n) * draft, 0.9, 5, 0.3));
    look(LINE, 1, size.w < 600 ? 1.6 : 1.9, drawing ? 9 : 6, 0.8);
    look(CHAIN, 0.7, 1, 0, 0.5, colour.set('#dfe9ff'));
    look(STAND, 0.3, 1, 0, 0.5, colour.set('#8fb4f5'));
    ghost = Math.max(0, ghost - dt / 1.6);
    look(GHOST, ghost * ghost * 0.6, 1.6, 0, 0.5, inks[0]);
    placed.needsUpdate = looked.needsUpdate = true;

    shared.uPen.value = pen % 1;
    shared.uLaps.value = laps;
    shared.uClock.value = calm ? 7 : clock;
    shared.uLap.value = lap;
    shared.uEmbers.value = calm ? 0 : 1;
    shared.uTipLight.value = Math.min(1, now * 0.8);
    shared.uDots.value = (stage.rows / 2) * camera.projectionMatrix.elements[5];

    walk.a += walk.da * dt;
    walk.e = Math.max(-0.35, Math.min(0.4, walk.e + walk.de * dt));
    walk.da *= Math.exp(-dt * 3);
    walk.de *= Math.exp(-dt * 3);
    // Walk slowly to and fro, but stand still for someone who is drawing
    if (!calm && !drawing) sway += dt;
    aim();
  }, () => shared.uScreen.value.set(size.w / 2, size.h / 2));

  let sway = 0;
  function aim() {
    const tall = size.w / size.h < 0.9;
    const a = walk.a + 0.24 * Math.sin(sway * 0.13);
    const e = (tall ? 1.08 : 0.92) + walk.e + 0.05 * Math.sin(sway * 0.17);
    const far = tall ? 2.65 / (2 * Math.tan(Math.PI / 12) * camera.aspect) : Math.max(4.75, 4.75 * (1.45 / camera.aspect));
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(far);
    const up = tall ? 0.12 : 0.23;
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), up);
    camera.updateMatrixWorld();
  }

  /** The place on the glass under the finger */
  const under = (x: number, y: number): Pt => {
    const ray = new THREE.Vector3((2 * x) / size.w - 1, 1 - (2 * y) / size.h, 0.5).unproject(camera).sub(camera.position).normalize();
    const far = (camera.position.y - FLOAT) / Math.max(0.05, -ray.y);
    const [px, py] = [camera.position.x + ray.x * far, -(camera.position.z + ray.z * far)];
    const out = Math.min(1, 2.1 / Math.hypot(px, py));
    return [px * out, py * out];
  };
  const lengthOf = (p: Pt[]) => p.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  function finish() {
    drawing = false;
    quiet = now;
    if (path.length < 3 || !mine) return;
    const [a, b] = [path[0], path[path.length - 1]];
    const closed = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.12 * lengthOf(path);
    if (closed) { take(machineFor(path, true), 'yours'); worked = ''; pen = 0; }
    laps = 0;
    shared.uFaint.value = 0.3;
    say(closed
      ? `Your line, drawn by ${MANY} circles. Tap to see what fewer of them can do.`
      : `Your line, drawn there and back by ${MANY} circles. They come in pairs of the same size that turn opposite ways.`);
  }

  return {
    drag(dx, dy, at) {
      if (!at) {
        if (calm) { walk.a -= dx * 0.004; walk.e += dy * 0.004; } else { walk.da = -dx * 0.03; walk.de = dy * 0.03; }
        return;
      }
      if (!opened()) skip += OPENED - now;
      const time = performance.now();
      let p = under(at.x, at.y);
      if (!drawing || time - lastMove > 300) { drawing = true; path = []; }
      lastMove = time;
      const before = path[path.length - 1];
      if (before) {
        // Take the shake out of the hand
        p = [before[0] * 0.4 + p[0] * 0.6, before[1] * 0.4 + p[1] * 0.6];
        if (Math.hypot(p[0] - before[0], p[1] - before[1]) < 0.006) return;
      }
      path.push(p);
      if (path.length < 3) return;
      if (path.length === 3) {
        places.copyWithin(GHOST * POINTS * 4, LINE * POINTS * 4, (LINE + 1) * POINTS * 4);
        ghost = 1;
        mine = true;
        melting = false;
        journey = null;
        count = CIRCLES;
      }
      take(machineFor(path, false), 'yours');
      worked = '';
      // Half way through a lap the pen is at the far end of the line, which is under the finger
      pen = 0.5;
      laps = 2;
    },
    tap() {
      if (!opened()) { skip += OPENED - now; quiet = OPENED; laps = Math.max(laps, 1); return; }
      if (melting || drawing) return;
      const goal = journey?.to ?? count;
      const next = COUNTS[(COUNTS.findIndex((n) => n >= goal - 0.5) + 1) % COUNTS.length];
      go(next, next === 1 ? 2.2 : 1.6);
      quiet = now;
      laps = Math.max(laps, 1);
      const { x, y } = curveOf(machine, CIRCLES);
      const across = Math.max(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y));
      const miss = Math.max(1, Math.round((100 * missBy(machine, next)) / across));
      say(next === CIRCLES ? `All ${MANY} circles, and the line is complete.`
        : next === 1 ? 'Just the largest circle. On its own it can only draw a circle.'
        : `The ${next} largest circles. Their line is typically ${miss}% of the picture’s size away from the finished one.`);
    },
    dispose() {
      placed.dispose();
      looked.dispose();
      stage.dispose();
    },
  };
}
