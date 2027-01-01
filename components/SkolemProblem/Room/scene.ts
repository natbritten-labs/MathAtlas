import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { formatBig, sign as signOf } from '@/lib/skolem/bigint';
import { LAST_PLACE, Leaps, ZeroHunt, nextNearMiss } from '@/lib/skolem/leaps';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { RULES, windowOf, type RuleId } from '@/lib/skolem/school';
import { mulberry32 } from '@/lib/rl/random';
import type { Detail } from './dolphin';
import { createPanel, within } from './panel';
import { GAP, School, type Pose } from './school';
import { netTexture, seaSheet, waveTexture } from './sea';
import { DOLPHIN_FRAGMENT, DOLPHIN_VERTEX, FAR_FRAGMENT, FAR_VERTEX, GLASS_FRAGMENT, MOTE_FRAGMENT, MOTE_VERTEX, RING_FRAGMENT, RING_VERTEX, SEA_FRAGMENT, SEA_VERTEX, SPRAY_FRAGMENT, SPRAY_VERTEX } from './shaders';
import * as words from './words';

const { TIMES } = words;
/** How fast the water runs past, in metres a second */
const SPEED = 4.6;
/** Places that throw up spray at one time, and drops for each */
const SOURCES = 22;

/** How far the eye stands from the line, how high above the water, how far it looks away from the line’s far end, how far down it looks, how wide, and where the horizon lies on the screen */
interface View { off: number; up: number; away: number; down: number; fov: number; horizon: number; glass: number }
const mix = (a: View, b: View, t: number): View => {
  const go = (k: keyof View) => a[k] + (b[k] - a[k]) * t;
  return { off: go('off'), up: go('up'), away: go('away'), down: go('down'), fov: go('fov'), horizon: go('horizon'), glass: go('glass') };
};

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.55, threshold: 0.96 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.near = 0.15;
  camera.far = 26000;

  const invite = small ? words.INVITE_SMALL : words.INVITE;

  // ---- views
  const REST: View = small
    ? { off: 4.5, up: 0.25, away: 0.145, down: 0, fov: 50, horizon: 0.455, glass: 5.2 }
    : { off: 6.4, up: 0.25, away: 0.36, down: 0, fov: 42, horizon: 0.575, glass: 5.2 };
  const CLOSE: View = small ? { ...REST, off: 4.9, away: 0.34, fov: 46, horizon: 0.55 } : { ...REST, off: 5.0, away: 0.55, fov: 38, horizon: 0.62 };
  const HIGH: View = small
    ? { off: 9, up: 4.6, away: 0.13, down: 0.04, fov: 50, horizon: 0.42, glass: 5.2 }
    : { off: 11.5, up: 4.6, away: 0.27, down: 0.04, fov: 40, horizon: 0.42, glass: 5.2 };
  /** From further off through a long lens, which draws the far arches together */
  const LONG: View = small
    ? { off: 9.5, up: 0.30, away: 0.085, down: 0, fov: 26, horizon: 0.455, glass: 15 }
    : { off: 13, up: 0.30, away: 0.235, down: 0, fov: 22, horizon: 0.555, glass: 15 };
  const split = { value: 5.2 };

  // ---- the picture
  const seconds = { value: 30 };
  const flow = { value: new THREE.Vector2(0, 0) };
  const soft = { value: 0.001 };
  const shared = { uTime: seconds, uFlow: flow, uSplit: split, uSoft: soft, uWaves: { value: waveTexture(renderer) }, uNet: { value: netTexture(renderer) } };
  const put = <M extends THREE.Object3D>(mesh: M, order = 0) => { mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); return mesh; };
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true } as const;
  const box = new THREE.BoxGeometry(2, 2, 2);
  put(new THREE.Mesh(box, new THREE.ShaderMaterial({ vertexShader: FAR_VERTEX, fragmentShader: FAR_FRAGMENT, uniforms: { ...shared, uIsland: { value: small ? -0.24 : -0.62 } }, side: THREE.BackSide, depthWrite: false })), -10);
  put(new THREE.Mesh(seaSheet(), new THREE.ShaderMaterial({ vertexShader: SEA_VERTEX, fragmentShader: SEA_FRAGMENT, uniforms: shared, side: THREE.DoubleSide, ...over })), 1);
  put(new THREE.Mesh(box, new THREE.ShaderMaterial({ vertexShader: FAR_VERTEX, fragmentShader: GLASS_FRAGMENT, uniforms: shared, side: THREE.BackSide, ...over, depthTest: false })), 9);

  const bodies: [Detail, number][] = small ? [[[84, 32, 12, 14], 9], [[34, 14, 6, 8], 70], [[14, 7, 3, 4], 1500]] : [[[110, 44, 16, 20], 12], [[40, 18, 7, 8], 110], [[16, 8, 3, 4], 2700]];
  const school = new School(small ? 1560 : 2800, new THREE.ShaderMaterial({ vertexShader: DOLPHIN_VERTEX, fragmentShader: DOLPHIN_FRAGMENT, uniforms: shared, side: THREE.DoubleSide }), bodies);
  school.shoals.forEach((s) => put(s.mesh));

  const quads = new THREE.InstancedBufferGeometry();
  quads.setAttribute('position', new THREE.Float32BufferAttribute([0, 1].flatMap((k) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [x, y, k])), 3));
  quads.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  quads.setAttribute('iRing', school.rings);
  put(new THREE.Mesh(quads, new THREE.ShaderMaterial({ vertexShader: RING_VERTEX, fragmentShader: RING_FRAGMENT, uniforms: shared, side: THREE.DoubleSide, ...over })), 2);

  const square = (count: number) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = count;
    return g;
  };
  const random = mulberry32(17);
  const list = (count: number, width: number, f: (i: number) => number) => new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * width }, (_, i) => f(i)), width);
  const drops = small ? 130 : 260;
  const spray = square(SOURCES * drops);
  spray.setAttribute('iWho', list(SOURCES * drops, 1, (i) => Math.floor(i / drops)));
  spray.setAttribute('iSeed', list(SOURCES * drops, 4, random));
  spray.setAttribute('iSeed2', list(SOURCES * drops, 2, random));
  const [from, way] = [0, 1].map(() => Array.from({ length: SOURCES }, () => new THREE.Vector4()));
  put(new THREE.Mesh(spray, new THREE.ShaderMaterial({ vertexShader: SPRAY_VERTEX, fragmentShader: SPRAY_FRAGMENT, uniforms: { ...shared, uFrom: { value: from }, uWay: { value: way } }, defines: { SOURCES }, ...over })), 3);
  const motes = square(small ? 260 : 700);
  motes.setAttribute('iSeed', list(small ? 260 : 700, 4, random));
  put(new THREE.Mesh(motes, new THREE.ShaderMaterial({ vertexShader: MOTE_VERTEX, fragmentShader: MOTE_FRAGMENT, uniforms: shared, ...over })), 2);

  // ---- the numbers
  let id: RuleId | null = 'berstel';
  let coeffs = [...RULES[0].coeffs];
  let init = [...RULES[0].init];
  let line = new Leaps(makeRecurrence(coeffs, init));
  let hunt = new ZeroHunt(line);
  const fill = (first: number, into: Float32Array) => { windowOf(line, first, into.length, into); };
  const valueOf = (n: number) => { const x = line.exact(n); return x === null ? `a number of ${words.whole(line.digits(n))} digits` : signOf(x) === 0 ? 'zero' : formatBig(x, 18); };
  const shortOf = (n: number) => { const x = line.exact(n); return x === null || line.digits(n) > 8 ? `${words.whole(line.digits(n))} digits` : formatBig(x, 9); };

  // ---- what happens
  const START = small ? -4.0 : -1.6;
  /** How far ahead of the eye a dolphin stands that is looked at */
  const AHEAD = small ? 6 : 3.5;
  let clock = 0;
  let free = calm;
  let told = 0;
  let act = 0;
  let quiet = 0;
  let cam = START;                        // the place beside the viewer
  let goal = START;
  let gliding = false;                    // on the way to a place that was asked for
  let arrived = calm ? Infinity : 0;
  let chosen: number | null = null;
  let chosenAt = 0;
  const view: View = { ...REST };
  let wantUp = REST.up;
  const look = { x: 0, want: 0 };
  /** Splashes: where, and when */
  const splashes: { x: number; z: number; at: number }[] = [];

  const panel = createPanel(container, container.clientWidth < 1180, {
    rule(r) { begin(); choose(r); },
    place(n) { begin(); go(n); chosen = n; say(met(n)); },
    sorry(t) { begin(); say(t); },
    zero: () => { begin(); toZero(); },
    miss: () => { begin(); toMiss(); },
    dive: () => { begin(); dive(); },
    change(what, i, by) {
      begin();
      const numbers = what === 'coeffs' ? coeffs : init;
      const next = within(numbers[i] + by);
      if (next === numbers[i]) return;
      numbers[i] = next;
      id = RULES.find((r) => `${r.coeffs}` === `${coeffs}` && `${r.init}` === `${init}`)?.id ?? null;
      renew(0.02);
      say(id ? words.ABOUT[id] : words.CHANGED);
    },
  });

  const renew = (pace: number) => {
    line = new Leaps(makeRecurrence(coeffs, init));
    hunt = new ZeroHunt(line);
    if (chosen !== null) chosenAt = clock;
    school.change(fill, Math.floor(cam), pace);
    if (calm) school.settle();
    panel.set(id, coeffs, init);
  };
  const choose = (r: RuleId, pace = 0.02) => {
    const rule = RULES.find((x) => x.id === r)!;
    id = r;
    coeffs = [...rule.coeffs];
    init = [...rule.init];
    chosen = null;
    renew(pace);
    if (free) say(words.ABOUT[r]);
  };
  const met = (n: number) => { const a = line.at(n); return words.met(n, a.sign, valueOf(n), a.share, line.chained(n)); };
  /** Bring place n into the front of the picture */
  const go = (n: number) => {
    goal = Math.max(START, Math.min(LAST_PLACE - 3, n - AHEAD));
    gliding = true;
    chosenAt = clock;
    // Too far to swim past everybody: dive, and come up there
    if (calm || Math.abs(goal - cam) > 260) { cam = goal; recentre(true); if (!calm) { school.sink(); school.change(fill, Math.floor(cam), 0.03); } gliding = false; }
  };
  const settleHunt = (past: number) => { while (!hunt.done && hunt.after(past) === null) hunt.advance(50_000); };
  const here = () => Math.max(-1, chosen ?? Math.floor(cam + AHEAD));
  const toZero = () => {
    const after = here();
    settleHunt(after);
    const n = hunt.after(after);
    if (n === null) { say(words.NO_MORE(id !== null, hunt.strays.at(-1), hunt.checked)); return; }
    go(n);
    chosen = n;
    school.flash = { n, at: seconds.value };
    say(met(n));
  };
  const toMiss = () => {
    const n = nextNearMiss(line, here());
    if (n === null) return;
    go(n);
    chosen = n;
    say(words.MISSED(n, line.at(n).share));
  };
  const dive = () => {
    const down = wantUp > -0.5;
    wantUp = down ? -2.1 : REST.up;
    panel.dived(down);
    say(down ? words.DIVED : words.SURFACED);
  };
  const recentre = (force = false) => {
    const first = Math.floor(cam) - 5;
    if (force || Math.abs(first - school.first) >= 1) school.shift(first, fill);
  };

  /** The visitor has touched something: the opening is over */
  const begin = () => {
    quiet = 0;
    if (free) return;
    free = true;
    arrived = Infinity;
    if (id !== 'berstel') { choose('berstel', 0.002); }
    goal = Math.min(goal, 46);
    gliding = true;
    wantUp = REST.up;
    panel.show();
    panel.set(id, coeffs, init);
  };

  // ---- the opening
  const JOIN = 0.62;
  const ACTS: [number, () => void][] = [
    [TIMES.run - 0.4, () => { arrived = Infinity; school.change(fill, 14, 0.012); }],
    [TIMES.chain - 0.2, () => choose('fourth', 0.006)],
    [TIMES.state + 1.6, () => choose('berstel', 0.006)],
    [TIMES.over, () => { free = true; goal = START; wantUp = REST.up; panel.show(); panel.set(id, coeffs, init); }],
  ];
  recentre(true);
  if (calm) { school.settle(); panel.show(); panel.set(id, coeffs, init); say(words.STILL); while (!hunt.done) hunt.advance(200_000); }
  else school.sink();

  /** Where the eye is during the opening, and beside which place */
  const story = (t: number): { view: View; cam: number } => {
    const wide = mix(CLOSE, REST, smooth((t - TIMES.school + 0.4) / 3.2));
    const lifted = mix(wide, HIGH, smooth((t - TIMES.past - 0.2) / 3.4));
    const long = mix(lifted, LONG, smooth((t - TIMES.past - 3.6) / 3.8));
    const back = mix(long, REST, smooth((t - TIMES.state - 0.8) / 5.2));
    // Beside the first places, then along the line, past place 52, and home again
    let at = START + 0.9 * (1 - smooth((t - TIMES.school) / 3));
    at += 3.4 * smooth((t - TIMES.rule) / 7);
    const u = Math.max(0, t - TIMES.run - 0.3);
    at += 46.6 * smooth(u / 5.6);
    at += 22 * smooth((t - TIMES.past - 0.6) / 7);
    at -= (at - START) * smooth((t - TIMES.state - 1.2) / 4.8);
    return { view: back, cam: at };
  };
  /** The first dolphin, leaping in time before it takes its place in the line */
  const HERO = 2;
  const LEAP = 3.1;
  const heroPose = (t: number): Pose => {
    const turn = ((t - 0.55) / LEAP) * 2 * Math.PI;
    const y = 0.15 - 1.62 * Math.cos(turn);
    return { y, pitch: 0.72 * Math.sin(turn) * (y > -0.2 ? 1 : 0.8), yaw: school.heading, roll: 0.10 * Math.sin(turn * 0.5), arch: 0.12 + 0.34 * smooth((y + 0.4) / 2) };
  };

  const happen = (dt: number) => {
    // In the opening the search runs while the words speak of it
    if (!hunt.done && (free || clock > TIMES.past - 0.6)) hunt.advance(calm ? 100_000 : 2600);
    if (free) {
      quiet += dt;
      const f = calm ? 1 : 1 - Math.exp(-dt * 2.6);
      cam += (goal - cam) * f;
      if (gliding && Math.abs(goal - cam) < 0.02) gliding = false;
      view.up += (wantUp - view.up) * f;
      const t = REST;
      for (const k of ['off', 'away', 'down', 'fov', 'horizon', 'glass'] as const) {
        // Seen from high up, the line wants more room
        const high = smooth((view.up - 0.6) / 7);
        const want = t[k] + (HIGH[k] - t[k]) * high;
        view[k] += (want - view[k]) * f;
      }
      if (view.up < 0) view.horizon += (0.50 - view.horizon) * Math.min(1, -view.up * 0.5) * f;
      // Left alone, the line draws slowly past
      if (!calm && quiet > 14 && !panel.shown && goal < LAST_PLACE - 10) goal += dt * 0.12;
      look.x += (look.want - look.x) * f;
      return;
    }
    while (told < words.opening.length && clock >= words.opening[told][0]) { say(told === words.opening.length - 1 ? invite : words.opening[told][1]); told++; }
    while (act < ACTS.length && clock >= ACTS[act][0]) ACTS[act++][1]();
    if (free) return;
    const s = story(clock);
    Object.assign(view, s.view);
    cam = goal = s.cam;
    if (clock < TIMES.run - 0.4) arrived = clock < TIMES.school ? 0 : Math.max(0, Math.floor((clock - TIMES.school - 0.5) / JOIN) + 1);
    if (clock > TIMES.past - 0.6 && clock < TIMES.chain) panel.count(`${words.whole(hunt.checked)} places searched, and no zero after 52`);
    else if (clock >= TIMES.chain && clock < TIMES.state + 1) panel.count('Zero at places 0, 4, 8, 12, 16, …');
    else if (clock < TIMES.over - 0.5) panel.count('');
  };

  // ---- seeing
  const spot = new THREE.Vector3();
  const seen = (x: number, y: number, z: number): { x: number; y: number; far: number } => {
    spot.set(x, y, z);
    const far = spot.distanceTo(camera.position);
    spot.applyMatrix4(camera.matrixWorldInverse);
    const ahead = spot.z < -0.3;
    spot.applyMatrix4(camera.projectionMatrix);
    return { x: (spot.x * 0.5 + 0.5) * size.w, y: (0.5 - spot.y * 0.5) * size.h, far: ahead ? far : Infinity };
  };
  const aim = () => {
    const sway = calm ? 0 : 1;
    const bob = sway * (0.035 * Math.sin(clock * 0.9) + 0.022 * Math.sin(clock * 1.43));
    camera.fov = view.fov;
    // A narrow screen needs a wider angle to hold the line
    const narrow = size.w / size.h;
    if (!small && narrow < 1.35) camera.fov = Math.min(64, view.fov * (1.35 / narrow) ** 0.7);
    camera.position.set(view.off, view.up + bob * (Math.abs(view.up) < 1 ? 1 : 0.4), 0);
    camera.rotation.set(-view.down, view.away + look.x + sway * 0.008 * Math.sin(clock * 0.21), sway * 0.006 * Math.sin(clock * 0.63), 'YXZ');
    camera.setViewOffset(size.w, size.h, 0, (0.5 - view.horizon) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
    soft.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / size.h;
    // The glass matters only near the surface
    // From high up there is no glass in the picture
    split.value = view.glass * Math.min(1, 1.2 / Math.max(0.1, view.up));
  };

  const ways = () => {
    let k = 0;
    const ahead: [number, number] = [Math.cos(school.heading), Math.sin(school.heading)];
    const add = (x: number, y: number, z: number, strong: number, kind: number, extra: number) => {
      if (k >= SOURCES) return;
      from[k].set(x, y, z, strong);
      way[k].set(ahead[0], extra, ahead[1], kind);
      k++;
    };
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      const age = seconds.value - s.at;
      if (age > 1.5) { splashes.splice(i, 1); continue; }
      add(s.x, 0, s.z, 1, 2, age);
    }
    let leaping = 0;
    for (let i = 1; i < 46 && k < SOURCES; i++) {
      const n = school.first + i;
      if (n < 0 || n > LAST_PLACE) continue;
      const [x, z] = school.where(n, cam);
      if (z > 1) continue;
      const h = school.heightOf(n);
      if (school.goal[i] === 0 && Math.abs(h) < 0.25 && n < arrived) add(x, 0, z, 0.8, 0, 0);
      else if (h > 0.45 && leaping < 9 && n < arrived) { leaping++; const p = school.pose(n, seconds.value); add(x, p.y, z, 0.75, 1, Math.sin(p.pitch)); }
    }
    for (; k < SOURCES; k++) from[k].w = 0;
  };

  let before = new Float32Array(60);
  let beforeFirst = 0;
  /** Everyone who breaks the surface throws up a splash */
  const crossings = () => {
    for (let i = 0; i < 60; i++) {
      const was = before[i + school.first - beforeFirst];
      const h = school.now[i];
      if (was !== undefined && was * h < 0 && Math.abs(was - h) > 0.004 && splashes.length < 9) { const [x, z] = school.where(school.first + i, cam); if (z < 0) splashes.push({ x, z, at: seconds.value }); }
    }
    before = school.now.slice(0, 60);
    beforeFirst = school.first;
  };

  const tags = () => {
    const out: Parameters<typeof panel.tag>[0] = [];
    const add = (n: number, strength: number) => {
      if (n < 0 || strength <= 0.01 || n < school.first || n >= school.first + school.count) return;
      const [x, z] = school.where(n, cam);
      const h = school.heightOf(n);
      const { sign } = line.at(n);
      // Above those in the air, below those under water
      const p = seen(x, h + (h < -0.1 ? -0.62 : 0.72), z);
      if (p.far === Infinity || p.x < 30 || p.x > size.w - 30) return;
      const top = small ? size.h * 0.25 : size.h * 0.235;
      const y = Math.max(top, Math.min(size.h - (free ? (small ? 250 : 150) : 60), p.y));
      out.push({ n, words: words.placed(n, shortOf(n), sign), x: p.x, y, seen: strength * (n === chosen ? 1 : Math.min(1, 30 / p.far + 0.25)), zero: sign === 0 });
    };
    if (!free && clock > TIMES.school && clock < TIMES.run + 1) {
      const fade = 1 - smooth((clock - TIMES.run + 0.3) / 1);
      const latest = Math.min(13, arrived - 1);
      for (let n = Math.max(0, latest - 1); n <= latest; n++) add(n, fade * smooth((clock - TIMES.school - 1.2 - n * JOIN) / 0.4));
    }
    if (!free && clock > TIMES.run + 2 && clock < TIMES.past + 2) add(52, smooth((clock - TIMES.run - 3.6) / 0.6) * (1 - smooth((clock - TIMES.past) / 1.4)));
    if (free && chosen !== null) add(chosen, calm ? 1 : smooth((clock - chosenAt - 0.2) / 0.5));
    // Two tags never lie on one another
    for (let i = out.length - 2; i >= 0; i--) { const [a, b] = [out[i], out[i + 1]]; if (Math.abs(a.x - b.x) < 110 && Math.abs(a.y - b.y) < 32) a.y = b.y + (line.at(a.n).sign < 0 ? 34 : -34); }
    panel.tag(out);
  };

  let read = 0;
  const readings = () => {
    const known = id !== null;
    const chain = [...line.chains].sort((a, b) => a - b).slice(0, 4).map((r) => ({ from: line.from + r, step: line.period }));
    panel.read(`${words.ruleText(coeffs)}`, small ? words.zerosText(hunt.strays, chain, hunt.checked, known) : `${words.startText(init)}. ${words.zerosText(hunt.strays, chain, hunt.checked, known)}`);
  };

  let flashed = false;
  stage.run((dt, time) => {
    clock = time;
    if (!calm) { seconds.value = 30 + clock; flow.value.x += Math.cos(school.heading) * SPEED * dt; flow.value.y += Math.sin(school.heading) * SPEED * dt; }
    const was = cam;
    happen(dt);
    // The world slides along with the line, so the water has to slide too
    flow.value.y -= (cam - was) * GAP;
    recentre();
    school.heading = -view.away * 0.55 + 0.30;
    const hero = !free && clock < TIMES.school + 0.1 + HERO * JOIN ? { n: HERO, pose: heroPose(clock) } : undefined;
    if (hero) {
      // It goes on from there when its turn comes
      const i = HERO - school.first;
      const [a, b] = [school.now[i], hero.pose.y];
      school.step(dt, seconds.value, cam, arrived, calm, hero);
      school.now[i] = b;
      if (a * b < 0 && Math.abs(a) < 1) { const [x, z] = school.where(HERO, cam); splashes.push({ x, z, at: seconds.value }); }
    } else school.step(dt, seconds.value, cam, arrived, calm);
    if (!calm && !hero) crossings();
    if (!free && !flashed && clock > TIMES.run + 4.1) { flashed = true; school.flash = { n: 52, at: seconds.value }; }
    quads.instanceCount = school.ringCount;
    aim();
    ways();
    tags();
    if (free && (read -= dt) <= 0) { read = 0.2; readings(); }
  }, () => { Object.assign(view, free ? view : REST); aim(); });

  // ---- the visitor
  const nearestTo = (px: number, py: number) => {
    let [best, least] = [-1, Infinity];
    for (let i = 0; i < Math.min(school.count, 420); i++) {
      const n = school.first + i;
      if (n < 0 || n > LAST_PLACE) continue;
      const [x, z] = school.where(n, cam);
      const p = seen(x, school.pose(n, seconds.value).y, z);
      if (p.far === Infinity) continue;
      const reach = Math.max(small ? 26 : 20, (1.15 / p.far) / soft.value);
      const d = Math.hypot(p.x - px, (p.y - py) * 1.5) / reach;
      // Among those that lie under the finger, the nearest to the eye
      const score = d < 1 ? d * 0.5 + p.far * 0.004 : Infinity;
      if (score < least) { least = score; best = n; }
    }
    return best;
  };
  let entered = false;
  let sky: boolean | null = null;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const r = RULES[Number(key) - 1];
    if (r) { begin(); choose(r.id); }
    if (key === 'z') { begin(); toZero(); }
    if (key === 'n') { begin(); toMiss(); }
    if (key === 'd') { begin(); dive(); }
    if (key === 'r') { begin(); panel.open(!panel.shown); }
    if (key === 'g') { begin(); e.preventDefault(); panel.ask(); }
    if (e.key === 'Escape') {
      begin();
      container.focus();
      panel.open(false);
      choose('berstel');
      goal = START;
      if (cam > 260 || calm) { cam = START; recentre(true); }
      wantUp = REST.up;
      look.want = 0;
      panel.dived(false);
      say(invite);
    }
  };
  const lift = () => { sky = null; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerup', lift);
  container.addEventListener('pointercancel', lift);

  return {
    drag(dx, dy, at) {
      const early = !free;
      begin();
      if (early) say(invite);
      // A drag that begins in the sky turns the head
      if (at && sky === null) sky = at.y < size.h * (view.horizon - 0.22) && view.up > -0.5;
      if (at && sky) look.want = Math.max(-0.45, Math.min(0.45, look.want + (dx / size.w) * 0.9));
      else goal = Math.max(START, Math.min(LAST_PLACE - 3, goal - (dx / size.w) * (at ? 16 : 40)));
      const reach = Math.max(1.2, Math.abs(wantUp) * 1.6);
      wantUp = Math.max(-3.4, Math.min(11, wantUp + (dy / size.h) * reach * 3.2));
      panel.dived(wantUp < -0.5);
      if (Math.abs(goal - cam) > 30 && chosen !== null && !gliding) chosen = null;
    },
    tap(px, py) {
      const early = !free;
      begin();
      if (early) { say(invite); entered = false; return; }
      if (entered) { entered = false; toZero(); return; }
      const n = nearestTo(px, py);
      if (n < 0) { chosen = null; say(invite); return; }
      chosen = n;
      chosenAt = clock - 0.1;
      if (line.at(n).sign === 0) school.flash = { n, at: seconds.value };
      say(met(n));
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerup', lift);
      container.removeEventListener('pointercancel', lift);
      panel.dispose();
      shared.uWaves.value.dispose();
      shared.uNet.value.dispose();
      stage.dispose();
    },
  };
}
