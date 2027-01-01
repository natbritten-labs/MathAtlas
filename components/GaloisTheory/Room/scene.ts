import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { abs, add, cx, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { seededRng } from '@/lib/crypto/random';
import { Dance, DEEP_ENOUGH, keepOff, nestFor, numberFor, phrase, places, SIZES, type Phrase } from '@/lib/galois/dance';
import { family, spell, type Nest } from '@/lib/galois/monodromy';
import { Chalk } from './chalk';
import { Dancer, dancerGeometry } from './dancer';
import { candle, chandelier, floorGeometry, HALL, hallGeometry, TABLE_HIGH, table, WICK } from './hall';
import { createPanel } from './panel';
import {
  FLAME_FRAGMENT, FLAME_VERTEX, FLOOR_FRAGMENT, FLOOR_VERTEX, HALL_FRAGMENT, HALL_VERTEX, SOLID_FRAGMENT, SOLID_VERTEX,
} from './shaders';
import { equation, LASTS, NAMES, outcome, SAID, standing, TIMES } from './words';

/** Metres on the floor for each unit of the complex plane */
const FLOOR = 4;
const SPAN = 7.2;
const FARTHEST = 2.15;
const RING = 0.98;
const SILKS = ['#d01226', '#eda312', '#0f8a58', '#1f4fd6', '#8a35c4'];
const IVORY = [1, 0.90, 0.74];
const A: Nest = { k: 0 };
const FOUR: Nest = { a: A, b: { k: 1 } };
/** The same with the other two circles */
const THOSE: Nest = { a: { k: 2 }, b: { k: 3 } };
const SIXTEEN: Nest = { a: FOUR, b: THOSE };
/** Where those wait who are not in the equation */
const ASIDE = [[8.2, -7.4], [-8.6, -6.6], [-7.0, -8.2]];

interface Shot { x: number; y: number; z: number; far: number; pitch: number; turn: number }
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
const glide = (t: number, from: number, seconds: number) => { const u = clamp((t - from) / seconds, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.26, radius: 0.55, threshold: 0.85 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  camera.fov = small ? 40 : 34;
  camera.near = 0.3;
  camera.far = 90;
  renderer.setClearColor(0x030205, 1);

  // ---- the hall
  const hung = small ? [[-3.6, 5.2, -6.4], [3.6, 5.2, -6.4]] : [[-6.1, 4.15, -5.4], [6.1, 4.15, -5.4]];
  const lamps = hung.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  // On a phone the table is larger, for a finger
  const desk = small ? { x: 3.7, z: -6.6, r: 1.72 } : { x: -6.55, z: 4.3, r: 0.98 };
  const tall = small ? 1.7 : 1;
  const wick = WICK * tall;
  /** Metres on the table for each unit of t */
  const DIAL = desk.r * 0.44;
  const lamp = [...lamps.map((p) => new THREE.Vector4(p.x, p.y + 0.3, p.z, 1.75)), new THREE.Vector4(desk.x, TABLE_HIGH + wick, desk.z, 0.50)];
  const air = { uMirror: { value: 1 }, uEye: { value: new THREE.Vector3() }, uTime: { value: 0 }, uLamp: { value: lamp } };
  const add3 = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, points = false) => {
    const mesh = points ? new THREE.Points(geometry, material) : new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  add3(hallGeometry(), new THREE.ShaderMaterial({ vertexShader: HALL_VERTEX, fragmentShader: HALL_FRAGMENT, uniforms: { ...air, uHalfHall: { value: new THREE.Vector2(HALL.x, HALL.back) } }, side: THREE.DoubleSide }));

  const chalk = new Chalk(renderer, SPAN, small ? 2048 : 4096);
  const trace = new Chalk(renderer, desk.r, 512);
  const meet = Array.from({ length: 4 }, () => new THREE.Vector2());
  const marble = { uTable: { value: new THREE.Vector3(desk.x, desk.z, DIAL) }, uTrace: { value: trace.target.texture }, uReach: { value: desk.r }, uMeet: { value: meet }, uMeets: { value: 4 } };
  const solid = (geometry: THREE.BufferGeometry, shift: THREE.Vector3) => add3(geometry, new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, uniforms: { ...air, ...marble, uShift: { value: shift } }, side: THREE.DoubleSide }));
  const random = seededRng(7);
  const light = chandelier(lamps, random);
  const still = new THREE.Vector3();
  const stick = new THREE.Vector3(desk.x, TABLE_HIGH, desk.z);
  solid(light.geometry, still);
  solid(table(desk.x, desk.z, desk.r), still);
  solid(candle(tall), stick);
  const flames = new THREE.BufferGeometry();
  const count = light.flames.length / 3;
  flames.setAttribute('position', new THREE.Float32BufferAttribute([...light.flames, 0, wick, 0], 3));
  flames.setAttribute('aFlame', new THREE.Float32BufferAttribute([...Array.from({ length: count }, () => [0.62, random(), 0]).flat(), 0.95 * tall, 0.4, 1], 3));
  const fire = { ...air, uRows: { value: 900 }, uShift: { value: stick } };
  add3(flames, new THREE.ShaderMaterial({ vertexShader: FLAME_VERTEX, fragmentShader: FLAME_FRAGMENT, uniforms: fire, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), true).renderOrder = 5;

  // ---- the floor
  const silks = SILKS.map((c) => { const { r, g, b } = new THREE.Color(c); return new THREE.Vector3(r, g, b); });
  const mirrored = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const homes = Array.from({ length: 5 }, () => new THREE.Vector4());
  const gowns = Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0.6, 1));
  const ground = {
    ...air, uMirrored: { value: mirrored.texture }, uScreen: { value: new THREE.Vector2(1, 1) }, uChalk: { value: chalk.target.texture }, uSpan: { value: SPAN },
    uHome: { value: homes }, uSilks: { value: silks }, uGown: { value: gowns }, uTable: marble.uTable, uRings: { value: 1 },
  };
  const floor = add3(floorGeometry(), new THREE.ShaderMaterial({ vertexShader: FLOOR_VERTEX, fragmentShader: FLOOR_FRAGMENT, uniforms: ground }));
  floor.renderOrder = -1;

  // ---- the dancers
  const body = dancerGeometry(small);
  const dancers = silks.map((silk, i) => new Dancer(body, silk, i + 1, air));
  for (const d of dancers) scene.add(d.group);
  const inks = silks.map(({ x, y, z }) => {
    const top = Math.max(x, y, z);
    return [x, y, z].map((c, i) => mix(IVORY[i], c / top, 0.34));
  });
  let dance = new Dance(5);
  /** For each dancer the angle of three points of the hem that touch the floor */
  const hem = dancers.map(() => 0);
  const onFloor = (z: Complex): [number, number] => [z.re * FLOOR, -z.im * FLOOR];

  /** Strength of the lines beside each path, less in long dances that go the same way many times */
  let lace = 0.42;
  /** One small step of t, with the lines it leaves on the floor and on the table */
  const lead = (t: Complex, drawn = true): boolean => {
    const [from, was] = [dance.t, dance.roots];
    if (!dance.lead(t)) return false;
    const gone = dance.roots.map((z, i) => abs(sub(z, was[i])) * FLOOR);
    const most = Math.max(...gone, 1e-9);
    dance.roots.forEach((z, i) => {
      if (!drawn || gone[i] < 1e-7) return;
      const [a, b] = [scale(was[i], FLOOR), scale(z, FLOOR)];
      chalk.line(a.re, a.im, b.re, b.im, inks[i], 1, 0.021);
      // the lace on either side, for those who travel far
      const light = lace * smooth((gone[i] / most - 0.35) / 0.4);
      const before = hem[i];
      hem[i] += gone[i] / 0.44;
      if (light > 0.01) for (let k = 0; k < 3; k++) {
        const o = (k * 2 * Math.PI) / 3;
        const [r, c, d] = [0.19, before + o, hem[i] + o];
        chalk.line(a.re + r * Math.cos(c), a.im + r * Math.sin(c), b.re + r * Math.cos(d), b.im + r * Math.sin(d), inks[i], light, 0.0062);
      }
    });
    trace.line(from.re * DIAL, from.im * DIAL, t.re * DIAL, t.im * DIAL, IVORY, 0.8, 0.0075);
    return true;
  };

  // ---- dances
  interface Turn { score: Phrase; time: number; at: number; before: number[]; done?: (before: number[], after: number[]) => void }
  let turn: Turn | null = null;
  /** Who stood where when t was last at home */
  let stood = [0, 1, 2, 3, 4];
  const start = (nest: Nest, size: number, seconds: number, done?: Turn['done']) => {
    stood = dance.order() ?? stood;
    chalk.soften(0.90);
    trace.soften(0.35);
    lace = 0.42 * Math.min(1, 3 / Math.sqrt(spell(nest).length));
    turn = { score: phrase(dance.n, nest, size, seconds), time: 0, at: 0, before: stood, done };
  };
  const follow = (dt: number) => {
    if (!turn) return;
    const { score } = turn;
    turn.time += dt;
    while (turn.at < score.path.length - 1 && score.when[turn.at + 1] <= turn.time) lead(score.path[++turn.at]);
    if (turn.at === score.path.length - 1) {
      const { before, done } = turn;
      turn = null;
      done?.(before, dance.order()!);
    } else {
      const [a, b] = [score.path[turn.at], score.path[turn.at + 1]];
      const s = clamp((turn.time - score.when[turn.at]) / (score.when[turn.at + 1] - score.when[turn.at]), 0, 1);
      if (s > 0) lead(add(scale(a, 1 - s), scale(b, s)));
    }
  };

  // ---- by hand
  let held: { dancer: number } | 'candle' | 'view' | null = null;
  let wish: Complex | null = null;
  let alone = 0;
  let next: (() => void) | null = null;
  /** Towards a value of t in short steps that keep the dancers apart */
  const towards = (to: Complex, reach: number): boolean => {
    for (let left = reach; left > 0; left -= 0.02) {
      const way = sub(to, dance.t);
      const far = abs(way);
      if (far < 1e-9) return true;
      let t = far <= 0.02 ? to : add(dance.t, scale(way, 0.02 / far));
      const clear = keepOff(dance.n, t);
      // Straight at a star there is no side to slip past, so take the left
      if (clear !== t && abs(sub(clear, dance.t)) < 0.004) t = keepOff(dance.n, add(dance.t, cx((-way.im / far) * 0.02, (way.re / far) * 0.02)));
      else t = clear;
      if (!lead(t)) return false;
    }
    return abs(sub(to, dance.t)) < 1e-9;
  };
  /** Bring one dancer nearer to the finger: t is whatever makes that place a solution */
  const steer = (i: number, steps: number) => {
    for (let k = 0; k < steps && wish; k++) {
      const way = sub(wish, dance.roots[i]);
      const far = abs(way);
      if (far < 1e-3) return;
      const t = numberFor(dance.n, add(dance.roots[i], scale(way, Math.min(1, 0.02 / far))));
      if (abs(t) > FARTHEST || !lead(keepOff(dance.n, t))) return;
    }
  };
  const goHome = (dt: number, speed: number) => {
    if (!towards(cx(0), dt * speed)) return;
    const then = next;
    next = null;
    wish = null;
    if (then) then();
    else told(SAID.hand(outcome(stood, dance.order()!)));
  };

  // ---- a new number of dancers: they walk to their places
  let walk: { from: [number, number][]; to: [number, number][]; time: number } | null = null;
  const setHomes = () => {
    places(5).forEach((_, i) => {
      const z = places(dance.n)[i];
      if (z) { const [x, y] = onFloor(z); homes[i].set(x, y, RING, 1); } else homes[i].w = 0;
    });
    const stars = family(dance.n).meetings;
    meet.forEach((m, i) => { if (stars[i]) m.set(stars[i].re, stars[i].im); });
    marble.uMeets.value = stars.length;
  };
  const stand = (i: number): [number, number] => (i < dance.n ? onFloor(dance.roots[i]) : ASIDE[i - 2] as [number, number]);
  const choose = (n: number) => {
    const from = dancers.map((d): [number, number] => [d.x, d.z]);
    turn = null;
    wish = null;
    next = null;
    dance = new Dance(n);
    stood = dance.order()!;
    chalk.soften(0);
    trace.soften(0);
    setHomes();
    walk = { from, to: dancers.map((_, i) => stand(i)), time: 0 };
    panel.count(n);
    told(SAID.count(n));
  };
  const spots = dancers.map((_, i) => stand(i));
  const settle = (dt: number) => {
    const t = walk ? glide(walk.time += dt, 0, 3.2) : 1;
    dancers.forEach((_, i) => { spots[i] = walk ? [mix(walk.from[i][0], walk.to[i][0], t), mix(walk.from[i][1], walk.to[i][1], t)] : stand(i); });
    if (walk) {
      // Step round one another
      for (let k = 0; k < 12; k++) for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) {
        const [dx, dz] = [spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]];
        const d = Math.hypot(dx, dz) + 1e-3;
        const push = (1.55 - d) / 2;
        if (push > 0) { spots[i][0] += (dx / d) * push; spots[i][1] += (dz / d) * push; spots[j][0] -= (dx / d) * push; spots[j][1] -= (dz / d) * push; }
      }
      if (walk.time > 3.2) walk = null;
    }
    dancers.forEach((d, i) => {
      const near = Math.min(...spots.flatMap((s, j) => (j === i ? [] : [Math.hypot(s[0] - spots[i][0], s[1] - spots[i][1])])));
      d.move(dt, spots[i][0], spots[i][1], near, calm ? 0.62 : i < dance.n ? 0.24 : 0.02);
      gowns[i].set(d.x, d.z, d.hem, 1);
    });
  };

  // ---- the camera
  let whole: Shot = { x: 0, y: 0, z: 0, far: 15, pitch: small ? 50 : 33, turn: 0 };
  const look = { turn: 0, pitch: 0 };
  const rise = (s: Shot, extra: { pitch: number }) => THREE.MathUtils.degToRad(clamp(s.pitch + extra.pitch, 6, 86));
  /** How far round the camera can go before it would pass through a side wall. */
  const room = (s: Shot, pitch: number) => Math.asin(Math.min(1, (HALL.x - 0.8 - Math.abs(s.x)) / (s.far * Math.cos(pitch))));
  const eye = (s: Shot, extra = look) => {
    const pitch = rise(s, extra);
    const most = room(s, pitch);
    const angle = clamp(s.turn + extra.turn, -most, most);
    camera.position.set(s.x + s.far * Math.cos(pitch) * Math.sin(angle), s.y + s.far * Math.sin(pitch), s.z + s.far * Math.cos(pitch) * Math.cos(angle));
    camera.lookAt(s.x, s.y, s.z);
    camera.updateMatrixWorld();
  };
  const spot = new THREE.Vector3();
  const seen = (x: number, y: number, z: number) => { spot.set(x, y, z).project(camera); return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h }; };
  /** Fit the whole figure between the words and the controls */
  const fit = (shot: Shot, box: { side: number; low: number; high: number }): Shot => {
    let s = shot;
    for (let k = 0; k < 16; k++) {
      eye(s, { turn: 0, pitch: 0 });
      let [l, r, b, t] = [9, -9, 9, -9];
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16;
        const reach = 5.3 + 0.25 * Math.cos(4 * a);
        spot.set(reach * Math.cos(a), i > 18 && i < 30 && s.pitch < 60 ? 1.2 : 0, reach * Math.sin(a)).project(camera);
        l = Math.min(l, spot.x); r = Math.max(r, spot.x); b = Math.min(b, spot.y); t = Math.max(t, spot.y);
      }
      const grow = Math.max((r - l) / (2 * box.side), (t - b) / (box.high - box.low));
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * s.far;
      const up = ((b + t) / 2 - (box.low + box.high) / 2) * half;
      s = { ...s, far: s.far * mix(1, grow, 0.8), z: s.z - (up / Math.sin(THREE.MathUtils.degToRad(s.pitch))) * 0.8 };
    }
    return s;
  };
  let above: Shot = whole;
  const sized = () => {
    const { w, h } = size;
    const rows = stage.rows;
    fire.uRows.value = rows;
    ground.uScreen.value.set(Math.round(rows * camera.aspect), rows);
    mirrored.setSize(Math.max(2, Math.round((rows * camera.aspect) / 2)), Math.max(2, Math.round(rows / 2)));
    const box = w < h ? { side: 0.97, low: -0.36, high: 0.45 } : { side: 0.80, low: -0.84, high: 0.40 };
    whole = fit({ x: 0, y: 0, z: 0, far: 16, pitch: w < h ? 52 : 33, turn: 0 }, box);
    above = fit({ x: 0, y: 0, z: 0, far: 20, pitch: 76, turn: 0 }, { ...box, low: w < h ? box.low : -0.86, high: w < h ? box.high : 0.46 });
  };
  const blend = (a: Shot, b: Shot, t: number): Shot => ({
    x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), far: a.far * Math.pow(b.far / a.far, t), pitch: mix(a.pitch, b.pitch, t), turn: mix(a.turn, b.turn, t),
  });
  const openingShot = (t: number): Shot => {
    const wide = size.w < size.h ? 1.75 : 1;
    const low: Shot = { x: 0, y: 1.25, z: 0, far: 11.5 * wide, pitch: 8, turn: -0.42 + 0.028 * t };
    const lit: Shot = { x: small ? 0 : -2.6, y: 0.7, z: small ? 3.2 : 1.3, far: 12.5 * wide, pitch: 21, turn: -0.16 };
    const places5: Shot = { ...whole, pitch: whole.pitch + 2, turn: 0.03 };
    const among: Shot = { x: 0.4, y: 1.15, z: -0.6, far: 8.2 * wide, pitch: 9, turn: 0.15 + 0.075 * (t - TIMES.four) };
    let s = low;
    s = blend(s, lit, glide(t, TIMES.candle - 0.8, 4));
    s = blend(s, places5, glide(t, TIMES.back - 3.2, 5));
    s = blend(s, among, glide(t, TIMES.four - 1.2, 4.2));
    s = blend(s, above, glide(t, TIMES.dance + 5.2, 7.2));
    return blend(s, whole, glide(t, TIMES.over - 4.5, 6));
  };

  // ---- the panel
  const reading = () => panel.tell(equation(dance.n, dance.t), standing(dance.order()));
  const told = (words: string) => { say(words); reading(); panel.read(); };
  /** Runs a dance, bringing the candle home first if somebody has led it away. With reduced motion only its end is shown. */
  const perform = (nest: Nest, size2: number, seconds: number, done: Turn['done']) => {
    if (walk) return;
    const go = () => { start(nest, size2, seconds, done); if (calm) { follow(1e9); settleCalm(); } };
    turn = null;
    alone = 0;
    if (abs(dance.t) > 1e-9) { next = go; wish = null; if (calm) while (next) goHome(1, 1); } else go();
  };
  const swap = (k: number) => {
    touch();
    perform({ k }, SIZES.middle, 4.6, (before, after) => told(SAID.swap(outcome(before, after))));
  };
  const nested = (depth: number) => {
    touch();
    if (walk) return;
    const n = dance.n;
    say(SAID.begin[depth]);
    perform(nestFor(n, depth), depth === 1 ? SIZES.wide : depth === 2 ? SIZES.middle : SIZES.small, [0, 10, 18, 30][depth], (before, after) => told(SAID.nested(n, depth, outcome(before, after), depth >= DEEP_ENOUGH[n])));
  };
  const panel = createPanel(container, small, SILKS, {
    count: (n) => { touch(); if (!walk && n !== dance.n) { choose(n); if (calm) settleCalm(); } },
    swap,
    nest: nested,
    wipe: () => { touch(); wiping = 1; say(SAID.wiped); if (calm) { chalk.soften(0); trace.soften(0); wiping = 0; } },
  });
  let wiping = 0;

  // ---- opening and idling
  let open = !calm;
  const cues: [number, () => void][] = [
    [TIMES.loop, () => start(A, SIZES.middle, LASTS.loop)],
    [TIMES.undo, () => start({ k: 0, back: true }, SIZES.middle, LASTS.undo)],
    [TIMES.dance, () => start(FOUR, SIZES.wide, LASTS.dance)],
    [TIMES.deeper, () => start(SIXTEEN, SIZES.small, LASTS.nest)],
  ];
  let from: Shot | null = null;
  let since = 0;
  let clockNow = 0;
  /** The visitor takes over */
  const touch = () => {
    alone = 0;
    if (!open) return;
    open = false;
    from = openingShot(clockNow);
    since = 0;
    panel.showFacts();
    panel.showControls();
  };
  /** Left alone, the dancers go on and fill in what is missing from the rosette */
  let idle = 0;
  const wander = () => {
    const n = dance.n;
    const pick = idle++;
    if (n < 5) { start({ k: pick % (n - 1) }, pick % 2 ? SIZES.wide : SIZES.middle, 6); return; }
    if (pick % 3 === 0) start(SIXTEEN, SIZES.middle, 30);
    else if (pick % 3 === 1) start(THOSE, SIZES.wide, 12);
    else start(SIXTEEN, SIZES.small, 24);
  };

  setHomes();
  panel.count(5);
  const settleCalm = () => {
    walk = null;
    // Let the cloth swing out as if they had just arrived
    for (let i = 0; i < 90; i++) settle(1 / 40);
    chalk.lay();
    trace.lay();
    reading();
  };

  const draw = (clock: number) => {
    air.uTime.value = calm ? 3 : clock;
    air.uEye.value.copy(camera.position);
    stick.set(desk.x + dance.t.re * DIAL, TABLE_HIGH + 0.004, desk.z - dance.t.im * DIAL);
    lamp[2].set(stick.x, TABLE_HIGH + wick, stick.z, 0.50 * (calm ? 1 : 0.95 + 0.05 * Math.sin(clock * 9) * Math.sin(clock * 5.3)));
    chalk.lay();
    trace.lay();
    // the hall upside down, for the floor to reflect
    air.uMirror.value = -1;
    floor.visible = false;
    renderer.setRenderTarget(mirrored);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    floor.visible = true;
    air.uMirror.value = 1;
  };

  if (calm) {
    for (const [nest, size3] of [[SIXTEEN, SIZES.small], [SIXTEEN, SIZES.wide], [FOUR, SIZES.middle], [THOSE, SIZES.middle]] as const) { start(nest, size3, 1); follow(1e9); }
    settleCalm();
    panel.showFacts();
    panel.showControls();
  }
  stage.run((dt, clock) => {
    clockNow = clock;
    if (!calm) {
      if (open) {
        while (cues.length && clock >= cues[0][0]) cues.shift()![1]();
        if (clock > TIMES.loop) panel.showFacts();
        if (clock > TIMES.over) { open = false; from = null; panel.showControls(); }
      }
      if (next) goHome(dt, 2.4);
      else if (wish && held) {
        if (typeof held === 'object') steer(held.dancer, 8);
        else towards(wish, 0.10);
      } else if (!turn && !held && abs(dance.t) > 1e-9 && (alone += dt) > 0.9) goHome(dt, 1.3);
      else if (!turn && !held && !walk && !open && (alone += dt) > 7) { alone = 0; wander(); }
      follow(dt);
      if (wiping > 0) {
        wiping -= dt * 1.3;
        chalk.soften(wiping > 0 ? 0.90 : 0);
        trace.soften(wiping > 0 ? 0.90 : 0);
      }
      settle(dt);
      reading();
    }
    const shot = open ? openingShot(clock) : from ? blend(from, whole, glide(since += dt, 0, 3)) : whole;
    // Never quite still
    eye(calm ? shot : { ...shot, turn: shot.turn + 0.018 * Math.sin(clock * 0.13) });
    draw(clock);
  }, sized);

  // ---- hands
  const ray = new THREE.Vector3();
  const under = (x: number, y: number, height: number): [number, number] | null => {
    ray.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position);
    const t = (height - camera.position.y) / ray.y;
    return ray.y < -1e-4 && t < 60 ? [camera.position.x + ray.x * t, camera.position.z + ray.z * t] : null;
  };
  const nearest = (x: number, y: number) => {
    let [best, off] = [0, Infinity];
    for (let i = 0; i < dance.n; i++) {
      const p = seen(dancers[i].x, 0.75, dancers[i].z);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < off) [best, off] = [i, d];
    }
    const foot = seen(dancers[best].x, 0, dancers[best].z);
    const head = seen(dancers[best].x, 1.7, dancers[best].z);
    return { best, on: off < Math.max(small ? 30 : 34, Math.hypot(foot.x - head.x, foot.y - head.y) * 0.62) };
  };
  const overCandle = (x: number, y: number) => {
    const p = seen(stick.x, TABLE_HIGH + 0.15, stick.z);
    return Math.hypot(p.x - x, p.y - y) < (small ? 40 : 46);
  };
  const local = (e: PointerEvent | Touch) => { const box = container.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top }; };
  const busy = () => !!walk || !!next;
  const down = (e: PointerEvent) => {
    const { x, y } = local(e);
    held = 'view';
    if (busy() || open) return;
    if (overCandle(x, y)) held = 'candle';
    else { const { best, on } = nearest(x, y); if (on) held = { dancer: best }; }
  };
  const up = () => {
    held = null;
    wish = null;
    alone = 0;
    if (calm && !walk && abs(dance.t) > 1e-9) { goHome(1, 9); settleCalm(); }
  };
  // A finger that takes hold of something must not scroll the page
  const hold = (e: TouchEvent) => { const { x, y } = local(e.touches[0]); if (!open && !busy() && (overCandle(x, y) || nearest(x, y).on)) e.preventDefault(); };
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointerup', up);
  container.addEventListener('pointercancel', up);
  container.addEventListener('touchstart', hold, { passive: false });
  let lit = -1;
  const shine = (i: number) => { if (i !== lit) { dancers[lit]?.glow(0); dancers[i]?.glow(1); lit = i; } };
  let other = -1;

  return {
    drag(dx, dy, at) {
      touch();
      if (!at || held === 'view' || !held) {
        look.turn = clamp(look.turn - dx * 0.0035, -0.75, 0.75);
        look.pitch = clamp(look.pitch + dy * 0.10, -22, 40);
        const most = room(whole, rise(whole, look));
        look.turn = clamp(look.turn, -most, most);
        return;
      }
      if (busy()) return;
      turn = null;
      if (!wish && abs(dance.t) < 1e-9) { stood = dance.order()!; chalk.soften(0.9); trace.soften(0.35); }
      if (held === 'candle') {
        const p = under(at.x, at.y, TABLE_HIGH + 0.10);
        if (!p) return;
        if (!wish) say(SAID.candle);
        const t = cx((p[0] - desk.x) / DIAL, (desk.z - p[1]) / DIAL);
        wish = abs(t) > FARTHEST ? scale(t, FARTHEST / abs(t)) : t;
        if (calm) { towards(wish, 4); settleCalm(); }
      } else {
        const p = under(at.x, at.y, 0.6);
        if (!p) return;
        if (!wish) say(SAID.dancer(NAMES[held.dancer]));
        wish = cx(p[0] / FLOOR, -p[1] / FLOOR);
        if (calm) { steer(held.dancer, 150); settleCalm(); }
      }
    },
    tap(x, y) {
      held = null;
      const skip = open;
      touch();
      if (skip || busy()) return;
      if (overCandle(x, y)) { say(SAID.candle); return; }
      const { best } = nearest(x, y);
      const act = () => {
        const place = dance.order()![best];
        if (!place) other = (other + 1) % (dance.n - 1);
        swap(place ? place - 1 : other);
      };
      // In the middle of a dance, home first
      if (abs(dance.t) < 1e-9) act(); else { turn = null; next = act; }
    },
    hover(at) {
      const free = at && !open && !busy();
      const candleHere = free && overCandle(at.x, at.y);
      const who = free && !candleHere ? nearest(at.x, at.y) : null;
      shine(who?.on ? who.best : -1);
      container.style.cursor = candleHere || who?.on ? 'pointer' : '';
    },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointerup', up);
      container.removeEventListener('pointercancel', up);
      container.removeEventListener('touchstart', hold);
      panel.dispose();
      chalk.dispose();
      trace.dispose();
      mirrored.dispose();
      stage.dispose();
    },
  };
}
