import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import type { Combed } from '@/lib/algebraic-topology/fields';
import { stillSpots, triangles } from '@/lib/algebraic-topology/still';
import { above, ground, upAt, walkRound, weather, WILDEST, type Stroke, type Winds, type World } from '@/lib/algebraic-topology/winds';
import { add, cross, dist, dot, norm, scale, sub, unit, type Vec } from '@/lib/polytopes/vec';
import { mulberry32 } from '@/lib/statistics/random';
import { createFigures, createMarks, follow, LOOK, shownOf, type Mark } from './marks';
import { createPanel } from './panel';
import { AIR, SHADERS, STROKES } from './shaders';
import { AWAY, CHOSEN, COMBED, HAND, INVITE, LEVELS, signed, SINGLE, STILL, tally, THREADS, TIMES, WALK, walked, walking, WINDY } from './words';
import { createCube, createWorld, REACH } from './world';

/** Where a world stands on the screen: its middle across, its upper edge, and its radius, in half heights of the screen */
interface View { x: number; top: number; r: number }
interface Walk { mark: Vec; radius: number; path: ReturnType<typeof walkRound>; at: number; said: boolean }
interface Globe {
  kind: World;
  net: Combed;
  gpu: ReturnType<typeof createWorld>;
  marks: ReturnType<typeof createMarks>;
  spots: Mark[];
  group: THREE.Group;
  view: View;
  /** How far it still is from where it is going */
  away: number;
  /** On its way from one place to another when the worlds change over, from 0 to 1 */
  trip: number;
  from: View;
  shown: number;
  turn: THREE.Quaternion;
  /** Seconds of weather, how wild it is, and how wild it will be */
  t: number;
  wild: number;
  level: number;
  single: number;
  strokes: (Stroke & { born: number })[];
}
const WALKING = 5;
const LENS = Math.tan((34 * Math.PI) / 360);
const FAR: View = { x: 3.4, top: 0.5, r: 0.3 };
const STREAM = 0.11;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientWidth < container.clientHeight * 0.8;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.025, radius: 0.3, threshold: 0.8 }, sharpness: { max: tall ? 2 : 1.75, min: 0.7 }, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.fov = 34;
  camera.near = 0.02;
  camera.far = 200;
  const cube = createCube(renderer);
  const figures = createFigures();

  // --- Stars
  {
    const rng = mulberry32(77);
    const [at, star]: number[][] = [[], []];
    for (let i = 0; i < 900; i++) {
      const [x, y] = [(rng() * 2 - 1) * 2, rng() * 2 - 1];
      at.push(x * LENS * 100, y * LENS * 100, -100);
      star.push(rng() ** 9, rng());
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setAttribute('aStar', new THREE.Float32BufferAttribute(star, 2));
    const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({ ...SHADERS.stars, uniforms: { uSharp: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    stars.frustumCulled = false;
    stars.onBeforeRender = () => { (stars.material as THREE.ShaderMaterial).uniforms.uSharp.value = stage.rows / size.h; };
    scene.add(stars);
  }

  // --- The worlds
  const facing: Record<World, THREE.Quaternion> = {
    // The two places that the stream circles lie left and right, in the upper half
    ball: lookFrom([-1, 0, 0], [0.16, 0, 1], -0.36, 1.36),
    ring: lookFrom([0, -0.34, 1], [0, 1, 0], 0, 0.42),
    two: lookFrom([0, -0.75, 1], [0, 1, 0], 0, 0.12),
  };
  /** Turns a world so that one of its directions faces the eye, leans it back, and rolls it */
  function lookFrom(front: Vec, head: Vec, lean: number, roll: number): THREE.Quaternion {
    const z = unit(front);
    const y = unit(sub(head, scale(z, dot(head, z))));
    const x = cross(y, z);
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)).transpose();
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    return q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, 0, roll, 'XYZ')));
  }
  /** Calm weather would be all blue sky, so it gets a few more clouds */
  const cover = (g: Globe) => 0.01 + 0.09 * (1 - g.wild / WILDEST);
  const all: Partial<Record<World, Globe>> = {};
  const order: World[] = ['two', 'ring', 'ball'];
  const globeOf = (kind: World): Globe => {
    const known = all[kind];
    if (known) return known;
    const net = triangles(kind);
    const gpu = createWorld(renderer, kind, net, cube.texture, {
      map: kind === 'ball' ? 512 : 440, cloud: tall ? 1000 : kind === 'ball' ? 1700 : 1400, threads: tall ? 1400 : 2600,
    });
    const marks = createMarks(figures);
    const group = new THREE.Group();
    group.add(gpu.threads, marks.mesh);
    scene.add(gpu.globe, group);
    const g: Globe = { kind, net, gpu, marks, spots: [], group, view: { ...FAR }, away: 0, trip: 1, from: { ...FAR }, shown: 0, turn: facing[kind].clone(), t: kind !== 'ball' ? 12 : calm ? 30 : -18, wild: kind === 'ball' && calm ? 3 : 0, level: kind === 'ball' ? 3 : 0, single: 0, strokes: [] };
    // The winds have been blowing for a while when a world is first seen
    gpu.setWinds(weather(kind, g.wild, g.t));
    gpu.warm(26);
    gpu.form(cover(g), true);
    all[kind] = g;
    return g;
  };

  // --- What happens
  let story = calm ? 1e3 : 0;
  let hurry = false;
  let focus: World = 'ball';
  let before: World = 'ball';
  let combs = true;
  let one = false;       // the wind with a single still spot
  let threads = false;
  let thread = 0;
  let walk: Walk | null = null;
  let hold = 0;          // seconds before a world goes on turning by itself
  let goal: THREE.Quaternion | null = null;
  let picked: Vec | null = null;
  let keyed = false;
  let combing = false;   // the finger on the screen has begun on the ground
  let fresh = true;      // the next drag is a new one
  let last: Vec | null = null;
  let told = false;      // what combing does has been said for this drag
  let frame = 0;
  const over = () => story >= TIMES.over;

  const ball = globeOf('ball');
  const ring = globeOf('ring');

  const panel = createPanel(container, tall, {
    world(to) { begin(); choose(to); },
    wilder(by) {
      begin();
      const g = globeOf(focus);
      leave();
      if (one) { one = false; g.level = by > 0 ? 3 : 0; } else g.level = Math.max(0, Math.min(WILDEST, g.level + by));
      say(LEVELS[g.level]);
      settleIfCalm(g);
    },
    single() {
      begin();
      leave();
      one = !one;
      const g = globeOf('ball');
      if (one) { g.strokes = []; goal = towards(g, [0, 0, 1], 1); }
      say(one ? SINGLE : LEVELS[g.level]);
      settleIfCalm(g);
    },
    threads() { begin(); threads = !threads; say(THREADS(threads)); },
    hand() { combs = !combs; say(HAND(combs)); },
  });

  /** Touching anything ends the opening */
  function begin() {
    if (over() || hurry) return;
    hurry = true;
    say(INVITE);
  }
  function leave() { walk = null; picked = null; }
  function choose(to: World) {
    leave();
    one = false;
    const g = globeOf(to);
    if (to !== focus && to !== 'ball') g.level = 0;
    if (to !== focus) before = focus;
    if (to !== focus) for (const w of Object.values(all)) { w.trip = 0; w.from = { ...w.view }; }
    focus = to;
    goal = null;
    hold = 3;
    say(CHOSEN[to]);
    settleIfCalm(g);
  }
  /** In a still picture a change has to arrive at once */
  function settleIfCalm(g: Globe) {
    if (!calm) return;
    g.wild = g.level;
    g.single = one && g.kind === 'ball' ? 1 : 0;
    g.gpu.setWinds(windsOf(g));
    g.gpu.warm(20);
    g.gpu.form(cover(g), true);
  }

  // --- The winds of this moment
  const guest = { at: unit([-0.95, -0.06, 0.32]), width: 0.24 };
  function windsOf(g: Globe): Winds {
    const w = weather(g.kind, g.wild, g.t);
    if (g.kind === 'ball' && !over()) {
      // The first whirl of the opening: it swells, and fades again. Its still spots are found, like all others.
      const hard = smooth((story - TIMES.birth - 0.6) / 4.2) * (1 - smooth((story - TIMES.pairs - 1.2) / 3));
      if (hard) w.whirls.push({ at: guest.at, width: guest.width, turn: hard * guest.width * 0.11, spread: 0 });
    }
    if (g.single) {
      const rest = 1 - g.single;
      w.spin *= rest;
      for (const x of w.whirls) { x.turn *= rest; x.spread *= rest; }
      w.single = 0.05 * g.single;
    }
    w.strokes = g.strokes.filter((s) => s.hold > 0);
    return w;
  }

  // --- Where everything stands
  const places = (): Record<'main' | 'side' | 'far', View> => (tall
    ? { main: { x: 0, top: 0.13, r: 0.46 }, side: { x: 0.24, top: 0.46, r: 0.155 }, far: FAR }
    : { main: { x: -0.20, top: 0.40, r: 0.90 }, side: { x: 0.64, top: 0.36, r: 0.40 }, far: FAR });
  const mix = (a: View, b: View, t: number): View => ({ x: a.x + (b.x - a.x) * t, top: a.top + (b.top - a.top) * t, r: a.r * (b.r / a.r) ** t });
  const dawn: View = { x: 0, top: tall ? 0.12 : 0.1, r: 6.4 };
  const opening = (): View => {
    const { main } = places();
    const whole: View = tall ? { x: 0, top: 0.3, r: 0.47 } : { x: 0, top: 0.40, r: 0.90 };
    const close: View = tall ? { x: -0.1, top: 0.36, r: 0.8 } : { x: 0.0, top: 0.47, r: 1.4 };
    let v = mix(dawn, whole, smooth((story - 3.6) / 6));
    v = mix(v, close, smooth((story - TIMES.birth + 1) / 3.5));
    v = mix(v, whole, smooth((story - TIMES.wild + 1) / 4));
    return mix(v, main, smooth((story - TIMES.ring + 1.5) / 4));
  };
  /** When the worlds change over, the one that leaves goes far off and passes high behind the one that comes */
  const change = (g: Globe, to: View): View => {
    const s = g.trip;
    if (g.kind === focus) return mix(g.from, to, smooth((s - 0.22) / 0.78));
    const v = mix(g.from, to, smooth((s - 0.12) / 0.88));
    if (g.from.r <= to.r * 1.2) return v;
    const off = smooth(s / 0.4) * (1 - smooth((s - 0.62) / 0.38));
    const r = v.r * (1 - 0.72 * off);
    const middle = (v.top - v.r) * (1 - off) + (tall ? 0.34 : 0.2) * off;
    return { x: v.x, top: middle + r, r };
  };
  const placeOf = (v: View, reach: number) => {
    const far = reach * Math.sqrt(1 + 1 / (v.r * LENS) ** 2);
    const down = Math.atan(v.top * LENS) - Math.asin(reach / far);
    const way = new THREE.Vector3(v.x * camera.aspect * LENS * Math.cos(down), Math.sin(down), -Math.cos(down)).normalize();
    return way.multiplyScalar(far);
  };
  const SUN = { dawn: new THREE.Vector3(0.62, 0.27, -0.72).normalize(), day: new THREE.Vector3(...(tall ? [0.74, 0.5, 0.42] : [0.84, 0.44, 0.22])).normalize() };
  const sun = new THREE.Vector3();
  const back = new THREE.Quaternion();
  const turning = new THREE.Matrix4();
  const spare = new THREE.Vector3();
  const pixelsPer = (g: Globe) => (g.view.r * size.h * 0.5) / REACH[g.kind];
  /** How much closer to go for a walk round a spot */
  const zoomFor = (g: Globe, radius: number) => Math.min(tall ? 1.25 : 1.6, Math.max(1, (tall ? 50 : 85) / (radius * pixelsPer({ ...g, view: places().main }))));
  const AXIS = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0) };
  const spun = new THREE.Quaternion();
  /** The turn that brings a direction of the world to the front, a little above or below its middle */
  function towards(g: Globe, n: Vec, zoom: number): THREE.Quaternion {
    const { top, r } = places().main;
    // High enough to stand clear of the figures and buttons
    const high = Math.min(0.72, ((tall ? 0 : -0.06) - top + r * zoom) / (r * zoom));
    const now = new THREE.Vector3(...n).applyQuaternion(g.turn);
    const to = new THREE.Vector3(0.05, high, Math.sqrt(0.9975 - high * high));
    return new THREE.Quaternion().setFromUnitVectors(now, to).multiply(g.turn);
  }

  // --- Finding the ground under a finger
  const cast = (g: Globe, x: number, y: number): number[] | null => {
    back.copy(g.turn).invert();
    const eye = spare.copy(g.group.position).negate().applyQuaternion(back).toArray();
    const ray = spare.set(((x / size.w) * 2 - 1) * camera.aspect * LENS, (1 - (y / size.h) * 2) * LENS, -1).normalize().applyQuaternion(back).toArray();
    let t = Math.max(0, norm(eye) - REACH[g.kind] - 0.1);
    for (let i = 0; i < 160; i++) {
      const p = add(eye, scale(ray, t));
      const d = above(g.kind, p[0], p[1], p[2]);
      if (d < 1e-3) return ground(g.kind, p);
      t += d * 0.9;
      if (t > norm(eye) + REACH[g.kind] + 0.2) return null;
    }
    return null;
  };
  const onScreen = (g: Globe, p: Vec) => {
    spare.set(p[0], p[1], p[2]).applyQuaternion(g.turn).add(g.group.position).project(camera);
    return { x: (spare.x * 0.5 + 0.5) * size.w, y: (0.5 - spare.y * 0.5) * size.h };
  };
  /** How clearly a place can be seen: 0 on the far side, or behind another part of its world */
  const clear = (g: Globe, p: Vec, n: Vec): number => {
    back.copy(g.turn).invert();
    const eye = spare.copy(g.group.position).negate().applyQuaternion(back).toArray();
    const way = unit(sub(eye, p));
    const seen = smooth((dot(n, way) - 0.05) / 0.2);
    if (g.kind !== 'ball' && seen > 0) for (let t = 0.08; t < 3; t += 0.05) {
      const d = above(g.kind, p[0] + way[0] * t, p[1] + way[1] * t, p[2] + way[2] * t);
      if (d < 0) return 0;
      t += d * 0.8;
    }
    return seen;
  };

  // --- Combing
  const comb = (g: Globe, from: Vec, to: Vec) => {
    const along = sub(to, from);
    const far = norm(along);
    if (far < 1e-4 || far > 0.9) return;
    const n = upAt(g.kind, to);
    const flat = unit(sub(along, scale(n, dot(along, n))));
    const width = g.kind === 'ball' ? 0.19 : 0.16;
    for (let k = 1, many = Math.ceil(far / 0.08); k <= many; k++) {
      const at = ground(g.kind, add(from, scale(along, k / many)));
      const up = upAt(g.kind, at);
      g.strokes.push({ at, width, along: scale(unit(sub(flat, scale(up, dot(flat, up)))), STREAM), hold: calm ? 0.92 : 0, born: g.t });
    }
    if (g.strokes.length > STROKES) g.strokes.splice(0, g.strokes.length - STROKES);
  };
  const lift = () => {
    fresh = true;
    told = false;
    last = null;
    if (calm && combing) { const g = globeOf(focus); g.gpu.setWinds(windsOf(g)); g.gpu.warm(9); g.gpu.form(cover(g), true); }
    combing = false;
  };
  container.addEventListener('pointerup', lift);
  container.addEventListener('pointercancel', lift);
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') keyed = true;
    if (e.key === 'Escape') { leave(); say(INVITE); }
  };
  container.addEventListener('keydown', keys, true);

  // --- Counting one spot
  const count = (g: Globe, m: Mark) => {
    picked = m.at;
    const winds = windsOf(g);
    let radius = Math.max(0.03, Math.min(0.21, m.room * 0.5));
    let path = walkRound(winds, m.at, radius, 240);
    // Close in until the walk goes round this spot and no other
    for (let i = 0; i < 12 && Math.round(path[240].turned) !== m.count; i++) path = walkRound(winds, m.at, radius *= 0.75, 240);
    walk = { mark: m.at, radius, path, at: calm ? 99 : 0, said: false };
    goal = towards(g, m.up, zoomFor(g, radius));
    hold = 8;
    say(calm ? walked(m.count) : WALK);
  };
  const state = () => ({ world: focus, level: globeOf(focus).level, most: WILDEST, single: one, threads, combs });

  if (calm) {
    ball.view = places().main;
    ring.view = places().side;
    say(STILL);
  }

  const step = (dt: number, clock: number) => {
    frame++;
    const ahead = calm ? 0 : dt;
    if (!calm) story += hurry && !over() ? dt * 14 : dt;
    hold = Math.max(0, hold - dt);

    // --- The story
    const { main, side, far } = places();
    if (!over()) {
      ball.view = opening();
      ring.view = mix({ ...side, x: side.x + 1.1 }, side, smooth((story - TIMES.ring + 2) / 3.6));
      ball.wild = 3 * smooth((story - TIMES.pairs - 2) / (TIMES.wild + 3 - TIMES.pairs - 2));
      ball.shown = 1;
      ring.shown = story > TIMES.ring - 2 ? 1 : 0;
    } else {
      const companion: World = focus === 'ball' ? 'ring' : 'ball';
      for (const kind of order) {
        const g = all[kind];
        if (!g) continue;
        const to = { ...(kind === focus ? main : kind === companion ? side : far) };
        if (kind === focus && kind === 'ring' && !tall) to.r *= 0.95;
        if (kind === focus && kind === 'two') { to.r *= tall ? 1 : 1.02; to.top += tall ? 0.04 : 0.13; }
        if (kind === companion && kind === 'ball') to.r *= 0.85;
        if (walk && kind === focus) {
          to.r *= zoomFor(g, walk.radius);
          to.x *= tall ? 0 : 0.6;
        }
        g.trip = calm ? 1 : Math.min(1, g.trip + dt / 2.8);
        g.view = g.trip < 1 ? change(g, to) : mix(g.view, to, calm ? 1 : 1 - Math.exp(-dt * 2.6));
        g.away = g.trip < 1 ? 1 : Math.hypot(g.view.x - to.x, g.view.top - to.top);
        g.shown = kind === focus || kind === companion || g.view.x < 2.6 ? 1 : 0;
        const wanted = g.level;
        g.wild += Math.sign(wanted - g.wild) * Math.min(Math.abs(wanted - g.wild), ahead * 0.55);
      }
      const want = one ? 1 : 0;
      ball.single += Math.sign(want - ball.single) * Math.min(Math.abs(want - ball.single), ahead * 0.4);
    }
    const noon = calm ? 1 : smooth((story - 3) / 7);
    sun.set(SUN.dawn.x + (SUN.day.x - SUN.dawn.x) * noon, SUN.dawn.y + (SUN.day.y - SUN.dawn.y) * noon, SUN.dawn.z + (SUN.day.z - SUN.dawn.z) * noon).normalize();
    thread += ((threads ? 1 : 0) - thread) * (calm ? 1 : Math.min(1, dt * 3));

    if (goal) {
      const g = globeOf(focus);
      g.turn.slerp(goal, calm ? 1 : 1 - Math.exp(-dt * 3));
      if (g.turn.angleTo(goal) < 0.002) goal = null;
    }
    if (walk) walk.at += dt;

    for (const kind of order) {
      const g = all[kind];
      if (!g) continue;
      const on = g.shown > 0;
      g.gpu.globe.visible = g.group.visible = on;
      if (!on) { panel.sum(kind, '', 0, 0, 0); continue; }
      const mine = kind === focus;
      // The world that leaves stays in front until it has drawn back
      const layer = kind === before && g.trip < 0.3 ? 40 : mine ? 30 : kind === 'ball' ? 20 : 10;
      g.gpu.globe.renderOrder = layer;
      g.gpu.threads.renderOrder = layer + 1;
      g.marks.mesh.renderOrder = layer + 2;
      const waits = mine && walk !== null;
      if (!waits) g.t += ahead;
      // The worlds turn slowly by themselves
      if (!calm && hold === 0 && !goal && over()) {
        if (kind === 'ball') g.turn.premultiply(spun.setFromAxisAngle(AXIS.y, dt * 0.011));
        else g.turn.multiply(spun.setFromAxisAngle(new THREE.Vector3(0, 0, 1), dt * 0.016 * (kind === 'two' ? 0.4 : 1)));
      }
      if (!calm) for (const s of g.strokes) {
        const age = g.t - s.born;
        s.hold = 0.92 * smooth(age / 0.3) * (1 - smooth((age - 12) / 8));
      }
      if (!calm) g.strokes = g.strokes.filter((s) => g.t - s.born < 20);

      const winds = windsOf(g);
      g.gpu.setWinds(winds);
      if (!calm) { g.gpu.advance(dt); g.gpu.form(cover(g), false); }
      // The world in the middle is counted for every picture, the other for every fourth
      if (mine || frame % 4 === 1 || frame < 3) g.spots = follow(kind, g.spots, stillSpots(g.net, winds).spots, calm ? 1 : mine ? dt : dt * 4);

      // --- Where it stands, and the light
      g.group.position.copy(placeOf(g.view, REACH[kind]));
      g.group.quaternion.copy(g.turn);
      if (kind === 'ball' && !over()) {
        // In the opening the ball rolls forward under the eye
        g.group.quaternion.premultiply(spun.setFromAxisAngle(AXIS.x, 1.9 * (1 - smooth((story - 3.2) / 7)) - 0.012 * Math.min(story, 8)));
        g.turn.copy(facing.ball);
      }
      back.copy(g.group.quaternion).invert();
      const u = g.gpu.sky;
      u.uBack.value.setFromMatrix4(turning.makeRotationFromQuaternion(back));
      u.uEye.value.copy(g.group.position).negate().applyQuaternion(back);
      u.uSun.value.copy(sun).applyQuaternion(back);
      u.uLens.value.set(camera.aspect * LENS, LENS);
      u.uNear.value = kind === 'ball' ? 1 - smooth((g.group.position.length() - 1.35) / 0.9) : 0;
      u.uClear.value = waits && walk ? (calm ? 1 : smooth(walk.at / 0.8)) : Math.max(0, u.uClear.value - dt * 2);
      if (waits && walk) u.uRound.value.set(walk.mark[0], walk.mark[1], walk.mark[2], walk.radius);
      u.uPixel.value = (2 * LENS) / stage.rows;
      // The part of the screen it can reach
      {
        const { x, y, z } = g.group.position;
        const r = REACH[kind] + AIR;
        const range = (a: number, lens: number): [number, number] => {
          const d = Math.hypot(a, z);
          if (d <= r * 1.02) return [-1, 1];
          const [mid, half] = [Math.atan2(a, -z), Math.asin(r / d)];
          const edge = (v: number) => (Math.abs(v) > 1.5 ? Math.sign(v) * 9 : Math.tan(v) / lens);
          return [Math.max(-1, edge(mid - half)), Math.min(1, edge(mid + half))];
        };
        const [l, rr] = range(x, camera.aspect * LENS);
        const [b, t] = range(y, LENS);
        u.uPatch.value.set((l + rr) / 2, (b + t) / 2, Math.max(0, (rr - l) / 2), Math.max(0, (t - b) / 2));
      }
      const silk = g.gpu.silk;
      silk.uTime.value = calm ? 3 : clock;
      silk.uThreads.value = thread * (mine ? 0.9 : 0.6);
      silk.uPixels.value.set(size.w, size.h);
      silk.uThick.value = 1.5;
      silk.uEye.value.copy(u.uEye.value);
      g.gpu.threads.visible = thread > 0.01;

      // --- Marks
      const px = pixelsPer(g);
      const marks = g.marks;
      marks.uniforms.uPixels.value.set(size.w, size.h);
      marks.begin();
      const seen = kind === 'ball' && !over() ? smooth((story - TIMES.stream - 2.4) / 1.5) : 1;
      const quiet = waits ? 0.35 : 1;
      for (const m of g.spots) {
        // Near the edge of the world figures would pile up, so there the rings stand alone
        const front = clear(g, m.at, m.up);
        const shown = shownOf(m) * front * seen;
        const here = waits && dist(m.at, walk!.mark) < 0.02;
        const wide = Math.min(Math.max((mine ? 21 : 9) / px, 0.045), Math.max(m.room * 0.42, 0.012)) * (1 + 0.6 * m.gone);
        marks.put(m.at, m.up, m.way, m.count, here ? wide * 0.5 : wide, shown * (here ? 1 : quiet), LOOK.ring);
        if (mine && px > 110) marks.put(m.at, m.up, m.way, m.count, here && walk ? walk.radius * 1.35 : wide, shown * (here ? 1 : quiet) * smooth((front - 0.55) / 0.35) * smooth((m.room * px - 16) / 16), LOOK.figure);
      }
      if (waits && walk) {
        const part = smooth((walk.at - 1.1) / WALKING);
        const end = walk.path.length - 1;
        const upHere = upAt(kind, walk.mark);
        marks.put(walk.mark, upHere, unit(cross([0.3, 0.5, 0.8], upHere)), 0, walk.radius, smooth(walk.at / 0.8), LOOK.walk);
        const arrow = (i: number, shown: number, big: number) => {
          const { at, wind } = walk!.path[i];
          marks.put(at, upAt(kind, at), unit(wind), 0, (Math.min(24, Math.max(11, 0.24 * walk!.radius * px)) * big) / px, shown, LOOK.arrow);
        };
        for (let i = 0; i < end; i += end / 12) if (i <= part * end) arrow(i, 0.7, 0.85);
        const now = Math.round(part * end);
        arrow(now, smooth(walk.at / 0.8), 1.25);
        panel.read(walking(part, walk.path[now].turned), true);
        if (part >= 1 && !walk.said) { walk.said = true; say(walked(Math.round(walk.path[end].turned))); }
        if (!calm && walk.at > WALKING + 9) { leave(); }
      } else if (mine) panel.read(tally(g.spots.filter((m) => !m.gone).map((m) => m.count)), story > TIMES.stream + 3);
      marks.end();

      // --- Its sum, beside it
      const total = g.spots.reduce((a, m) => a + (m.gone ? 0 : m.count), 0);
      const both = calm ? 1 : smooth((story - TIMES.ring - 0.5) / 1.5);
      const centre = { x: (g.view.x * 0.5 + 0.5) * size.w, y: (0.5 - (g.view.top - g.view.r) * 0.5) * size.h };
      const label = mine
        ? { x: centre.x - g.view.r * size.h * 0.5 * 0.72 - (tall ? 2 : 52), y: centre.y - g.view.r * size.h * 0.5 * (kind === 'two' ? 0.42 : tall ? 0.9 : 0.72) - 14 }
        : tall ? { x: centre.x - g.view.r * size.h * 0.5 - 32, y: centre.y } : { x: centre.x, y: centre.y + g.view.r * size.h * 0.5 * (kind === 'ball' ? 1 : 0.86) + 20 };
      panel.sum(kind, `sum ${signed(total)}`, label.x, label.y, walk ? 0 : both * (1 - smooth((g.away - 0.1) / 0.15)));
    }
    if (over()) { panel.show(); panel.set(state()); }
  };
  stage.run(step);

  return {
    drag(dx, dy, at) {
      if (!over()) { begin(); return; }
      const g = globeOf(focus);
      if (fresh && at) {
        fresh = false;
        last = cast(g, at.x - dx, at.y - dy);
        combing = combs && last !== null && !one;
        if (combing) leave();
      }
      hold = 4;
      if (at && combing) {
        const now = cast(g, at.x, at.y);
        if (now && last && dist(now, last) < 0.03) return;
        if (now && last) { comb(g, last, now); if (!told) { told = true; say(COMBED); } }
        last = now;
        return;
      }
      goal = null;
      const k = 1 / Math.max(120, g.view.r * size.h * 0.5);
      g.turn.premultiply(spun.setFromAxisAngle(AXIS.y, dx * k)).premultiply(spun.setFromAxisAngle(AXIS.x, dy * k));
    },
    tap(x, y) {
      const byKey = keyed;
      keyed = false;
      if (!over()) { begin(); return; }
      const g = globeOf(focus);
      const live = g.spots.filter((m) => !m.gone);
      if (byKey) {
        // To the next spot round the world, wherever it lies
        if (!live.length) { say(WINDY); return; }
        const ranked = live.map((m) => ({ m, a: Math.atan2(m.at[1], m.at[0]) + m.at[2] * 1e-3 })).sort((a, b) => a.a - b.a).map(({ m }) => m);
        const from = picked ? ranked.findIndex((m) => dist(m.at, picked!) < 0.05) : -1;
        count(g, ranked[(from + 1) % ranked.length]);
        return;
      }
      let [best, near]: [Mark | null, number] = [null, tall ? 34 : 28];
      for (const m of live) {
        if (clear(g, m.at, m.up) < 0.3) continue;
        const p = onScreen(g, m.at);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < near) [best, near] = [m, d];
      }
      if (best) { count(g, best); return; }
      if (walk) { leave(); say(INVITE); return; }
      if (cast(g, x, y)) { say(WINDY); return; }
      for (const kind of order) if (kind !== focus && all[kind]?.shown && cast(all[kind]!, x, y)) { choose(kind); return; }
      say(AWAY);
    },
    dispose() {
      container.removeEventListener('pointerup', lift);
      container.removeEventListener('pointercancel', lift);
      container.removeEventListener('keydown', keys, true);
      panel.dispose();
      for (const g of Object.values(all)) g.gpu.dispose();
      cube.dispose();
      figures.dispose();
      stage.dispose();
    },
  };
}
