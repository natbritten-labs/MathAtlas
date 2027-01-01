import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { calmEnergy, stillPoints, type Spot } from '@/lib/hodge/grain';
import { combine } from '@/lib/hodge/complex-structure';
import { seededRandom } from '@/lib/hodge/dec';
import type { Delivery } from './grain.worker';
import { createLamps } from './lamps';
import { createPanel } from './panel';
import { Piece } from './piece';
import { FLOOR_FRAGMENT, FLOOR_VERTEX, WALL_FRAGMENT } from './shaders';
import { amountSaid, CHOSEN, loopNames, record, SAID, STILL, TIMES } from './words';

const VIEW = 26, HALF = Math.tan((VIEW * Math.PI) / 360);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number, from: number, seconds: number) => { const u = Math.min(1, Math.max(0, (t - from) / seconds)); return u * u * u * (u * (6 * u - 15) + 10); };

/** The calm flow each body comes to rest with: through and round each hole in turn */
const REST: Record<number, number[]> = { 0: [], 1: [0.55, 0.75], 2: [0.6, 0.55, -0.5, -0.55], 3: [0.55, 0.5, -0.5, 0.45, 0.5, 0.5] };
/** Calm flows the two-holed body passes through, before the one that a right angle turns into its rest */
const FIRST = [0.1, 1, 0.1, -1], OTHERS = [[-0.35, 0.75, 0.45, 0.8], [0.62, -0.25, 0.45, -0.3]];
/** How finely each body is cut */
const CUT = [4, 22, 20, 19];
/** Where the ball stands beside the body, and its size */
const BALL = { x: 3.75, z: 0.5, size: 0.86 };
/** How long a flow has been smoothed after s seconds. Time runs ever faster, so that the slowest waves go too. */
const aged = (s: number, haste: number) => (s <= 0 ? 0 : 3e-4 * (Math.exp(haste * s) - 1));
const SETTLED = 14;

/** What the eye looks at, where that is on the screen (0 top, 1 bottom), from how far, and from how high */
interface Shot { x: number; y: number; z: number; low: number; far: number; tilt: number }
const between = (a: Shot, b: Shot, t: number): Shot => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), low: mix(a.low, b.low, t), far: a.far * (b.far / a.far) ** t, tilt: mix(a.tilt, b.tilt, t) });

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > container.clientWidth * 1.05;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, { calm, bloom: { strength: 0.05, radius: 0.4, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 4, glow: 0.2 });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = VIEW;
  const random = seededRandom(11);

  // ---- the hall
  const specks = new THREE.Data3DTexture(Uint8Array.from({ length: 64 ** 3 }, () => 256 * random()), 64, 64, 64);
  specks.format = THREE.RedFormat;
  specks.wrapS = specks.wrapT = specks.wrapR = THREE.RepeatWrapping;
  specks.magFilter = THREE.LinearFilter;
  specks.minFilter = THREE.LinearMipmapLinearFilter;
  specks.generateMipmaps = true;
  specks.needsUpdate = true;
  const lamps = createLamps();
  const shared = {
    ...lamps.uniforms, uSpecks: { value: specks }, uEye: { value: camera.position }, uCell: { value: 0.01 }, uNext: { value: 0 }, uPace: { value: 0.01 }, uPixel: { value: 0.01 }, uDrift: { value: 0 },
  };
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), below = new THREE.Scene();
  const feet = [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)];
  const level = { value: 0 }, across = { value: 1 }, view = { value: new THREE.Vector2(1, 1) };
  const wall = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: WALL_FRAGMENT, uniforms: { uAspect: across, uDay: lamps.uniforms.uDay, uLevel: level }, depthWrite: false, depthTest: false }));
  wall.renderOrder = -1;
  scene.add(wall, new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX, fragmentShader: FLOOR_FRAGMENT(2), uniforms: { ...lamps.uniforms, uLevel: level, uSeen: { value: mirror.texture }, uView: view, uEye: shared.uEye, uFoot: { value: feet } },
  })));

  // ---- the bodies, worked out away from the picture: first those of the opening
  const worker = new Worker(new URL('./grain.worker.ts', import.meta.url), { type: 'module' });
  const pieces: (Piece | undefined)[] = [];
  const order = [2, 0, 1, 3];
  const ask = () => { const holes = order.shift(); if (holes !== undefined) worker.postMessage({ holes, resolution: CUT[holes] }); };
  worker.onmessage = ({ data }: MessageEvent<Delivery>) => {
    const p = new Piece(data, shared, small ? 20 : 30);
    pieces[data.holes] = p;
    scene.add(p.face);
    below.add(p.below);
    p.face.visible = p.below.visible = false;
    p.amounts = [...REST[p.holes]];
    if (!calm && !opened && p.holes !== 1 && p.holes !== 3) wild(p);
    p.brush(!calm && !opened);
    ask();
    if (calm) tell();
  };
  /** Marks all over, large springs and drains and small whorls */
  const wild = (p: Piece) => {
    const { positions: at, vertexCount } = p.made.body.mesh, placed: number[][] = [], many = p.holes ? 95 : 34;
    for (let tries = 0; placed.length < many && tries < 4000; tries++) {
      const v = 3 * Math.floor(random() * vertexCount), place: [number, number, number] = [at[v], at[v + 1], at[v + 2]];
      if (placed.some((q) => Math.hypot(q[0] - place[0], q[1] - place[1], q[2] - place[2]) < 0.36)) continue;
      const whorl = placed.length % 4 > 0, way = random() < 0.5 ? 1 : -1;
      placed.push(place);
      p.storm.add(whorl ? { kind: 'whorl', place, width: 0.15 + 0.07 * random(), strength: way * (2.2 + random()) } : { kind: way > 0 ? 'spring' : 'drain', place, width: 0.26 + 0.1 * random(), strength: 1.1 });
    }
  };
  ask();

  // ---- what the visitor has chosen
  let opened = calm, now = 2, next: number | null = null, dark = 0, born = 0;
  let spot: Spot = 'whorl';
  let gaze = { turn: 0, tilt: 0 };
  let gold = { loop: 0, shown: 0, until: -1 };
  let turning: { from: number[]; t: number } | null = null, passing: { from: number[]; to: number[]; t: number } | null = null;
  let calmFor = 0, asked = false, wanted = false, mine = false, clockNow = 0;
  /** How long the marks on each body have been melting, in seconds of the picture */
  const melting = [0, 0, 0, 0];
  const piece = () => pieces[now];

  const turn = (p: Piece) => {
    say(SAID.turn);
    passing = null;
    mine = true;
    if (calm) { p.amounts = p.turned(p.amounts, Math.PI / 2); p.brush(false); tell(); } else turning = { from: [...p.amounts], t: 0 };
  };
  const panel = createPanel(container, tall, {
    body(holes) {
      say(CHOSEN[holes]);
      panel.chosen(holes, spot);
      panel.loops(holes);
      next = holes === now ? null : holes;
      if (calm && next !== null && pieces[next]) { now = next; next = null; tell(); }
    },
    spot(kind) { spot = kind; panel.chosen(next ?? now, kind); say(`You now brush ${kind}s. Drag over the metal, or tap it.`); },
    smooth() {
      const p = piece();
      if (!p) return;
      if (!p.wild) { say(SAID.calm); return; }
      say(now ? SAID.smooth : SAID.smoothBall);
      asked = true;
      if (calm) { p.storm.clear(); p.brush(false); tell(); }
    },
    turn() {
      const p = piece();
      if (!p || turning) return;
      if (!now) { say(SAID.turnBall); return; }
      if (p.wild) {
        if (!calm) { asked = wanted = true; say(SAID.wait); return; }
        p.storm.clear();
      }
      turn(p);
    },
    amount(loop, to) {
      const p = piece();
      if (!p || p.holes !== (next ?? now)) return;
      turning = passing = null;
      mine = true;
      p.amounts[loop] = to;
      gold = { ...gold, loop, until: clockNow + 4 };
      say(amountSaid(loopNames(p.holes)[loop]));
      p.brush(p.wild);
      tell();
    },
    listen(open) { if (open) tell(); else gold.until = -1; },
  });
  panel.chosen(now, spot);
  panel.loops(now);

  const tell = () => {
    const p = piece();
    if (!p) return;
    const { slope, swirl, loops } = p.measure(), stirred = swirl > 1e-3;
    panel.record(record(p.holes, slope + swirl, loops, stirred), !stirred);
    panel.amounts(p.amounts);
  };
  /** Let the marks melt for a while, and take away what can no longer be seen */
  const melt = (p: Piece, dt: number, pace: number) => {
    const s = melting[p.holes], by = aged(s + dt, pace) - aged(s, pace);
    melting[p.holes] = s + dt;
    p.storm.smooth(by);
    const over = aged(s, pace) > SETTLED;
    if (over) p.storm.clear();
    p.brush(!over);
  };

  // ---- the eye
  const wide = (p: Piece) => [9.8, 11.2, 11.2, 12.6][p.holes];
  const broad = [2.8, 3.1, 4.9, 6.6];
  const whole = (p: Piece): Shot => {
    const far = tall ? Math.max(wide(p), broad[p.holes] / (2 * HALF * camera.aspect * 0.95)) : Math.max(wide(p) * 0.94, (broad[p.holes] * 1.12) / (2 * HALF * camera.aspect));
    return { x: 0, y: p.high * (p.holes > 1 ? 0.98 : 1), z: 0, low: tall ? 0.45 : 0.59, far, tilt: 0.12 };
  };
  const close = (p: Piece, t: number): Shot => ({ x: (tall ? -0.5 : -0.35) + 0.05 * t, y: p.high + 0.1, z: 0.3, low: tall ? 0.45 : 0.5, far: tall ? 6.6 : 4.5, tilt: 0.20 });
  const pair = (p: Piece): Shot => {
    const all = whole(p);
    return tall ? { ...all, x: BALL.x - 0.45, y: 1.3, far: all.far * 0.72 } : { ...all, x: 1.55, y: all.y - 0.02, far: all.far * 1.24 };
  };
  const script = (p: Piece, t: number): { shot: Shot; turn: number } => {
    let shot = between(close(p, t), whole(p), ease(t, TIMES.smooth + 0.6, 7.5));
    shot = between(shot, pair(p), ease(t, TIMES.ball - 1.2, 4));
    shot = between(shot, whole(p), ease(t, TIMES.turn - 1.4, 4.2));
    const turn = mix(mix(mix(-0.12, -0.62, ease(t, TIMES.smooth, 7)), 0.42, ease(t, TIMES.left - 0.5, 12)), 0, ease(t, TIMES.ball + 1, 9));
    return { shot, turn };
  };
  const towards = new THREE.Vector3();
  const look = ({ x, y, z, low, far, tilt }: Shot) => {
    towards.set(x, y + (low - 0.5) * 2 * HALF * far, z);
    camera.position.set(x, Math.max(0.12, towards.y + Math.sin(tilt) * far), z + Math.cos(tilt) * far);
    camera.lookAt(towards);
    camera.updateMatrixWorld();
    level.value = -Math.tan(Math.asin(Math.min(1, (camera.position.y - towards.y) / far))) / HALF;
    // The strokes keep their width on the screen, whatever the distance
    const pixel = (2 * HALF * far) / stage.rows, width = 1.25 * pixel, k = Math.log2(width / 0.001), whole = Math.floor(k);
    shared.uPixel.value = pixel;
    shared.uPace.value = width;
    shared.uCell.value = 0.001 * 2 ** whole;
    shared.uNext.value = smooth((k - whole - 0.2) / 0.6);
  };

  // ---- the opening
  const blend = (keys: readonly (readonly number[])[], u: number, energy: readonly (readonly number[])[]): number[] => {
    // A smooth way through the keys, every one of them brought to the energy of the last
    const n = keys.length - 1, i = Math.min(n - 1, Math.floor(u)), t = u - i, at = (j: number) => keys[Math.max(0, Math.min(n, j))], goal = calmEnergy(energy, keys[n]);
    const c = keys[0].map((_, k) => {
      const [a, b, d, e] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
      return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
    });
    const by = Math.sqrt(goal / Math.max(1e-9, calmEnergy(energy, c)));
    return c.map((x) => x * by);
  };
  const play = (t: number, dt: number) => {
    const p = pieces[2], ball = pieces[0];
    if (!p) return;
    const last = p.turned(REST[2], -Math.PI / 2), { energy } = p.made.calm, keys = [FIRST, ...OTHERS, last];
    const u = 3 * ease(t, TIMES.family + 0.3, TIMES.ball - TIMES.family + 1.2), angle = (Math.PI / 2) * ease(t, TIMES.turn + 1, 3.6);
    const moved = u > 0 || angle > 0;
    p.amounts = angle > 0 ? p.turned(last, angle) : blend(keys, u, energy);
    if (p.wild && t > TIMES.smooth + 0.4) melt(p, dt, 1.42);
    else if ((moved && t < TIMES.asks) || t < 0.3) p.brush(p.wild);
    if (t < TIMES.ball - 1 && t > TIMES.smooth - 1) tell(); else if (t > TIMES.ball) panel.record(['', ''], true);
    if (ball?.wild && t > TIMES.ball + 2) melt(ball, dt, 1.9);
    if (t > TIMES.over) finish();
  };
  const finish = () => {
    if (opened) return;
    opened = true;
    const [p, ball] = [pieces[2], pieces[0]];
    if (p) { p.amounts = [...REST[2]]; p.brush(p.wild); melting[2] = Math.max(0, melting[2]); }
    if (ball) { ball.storm.clear(); ball.brush(false); ball.reflect(null); }
    panel.controls();
    tell();
  };

  // ---- afterwards
  const live = (dt: number) => {
    if (next !== null) {
      dark = Math.min(1, dark + dt * 2.4);
      if (dark === 1 && pieces[next]) { now = next; next = null; turning = passing = null; wanted = false; calmFor = 0; mine = false; gaze = { turn: 0, tilt: 0 }; }
    } else dark = Math.max(0, dark - dt * 1.6);
    const p = piece();
    if (!p) return;
    if (p.wild) {
      calmFor = 0;
      if (!hold) melt(p, dt, asked ? 3.2 : 2.1);
      else p.brush(true);
    } else {
      asked = false;
      calmFor += dt;
      if (wanted) { wanted = false; turn(p); }
    }
    if (turning) {
      turning.t += dt;
      p.amounts = p.turned(turning.from, (Math.PI / 2) * ease(turning.t, 0, 2.6));
      if (turning.t > 2.6) turning = null;
      p.brush(p.wild);
    } else if (passing) {
      passing.t += dt;
      const { from, to, t } = passing, u = ease(t, 0, 7);
      p.amounts = blend([from, to], u, p.made.calm.energy);
      if (t > 7) passing = null;
      p.brush(p.wild);
    } else if (calmFor > 13 && now && !mine && !hold) {
      // Left alone, it goes on from one calm flow to another
      calmFor = 0;
      const home = REST[now].every((c, i) => Math.abs(c - p.amounts[i]) < 0.02), size = calmEnergy(p.made.calm.energy, REST[now]);
      const wish = REST[now].map((c) => (random() < 0.5 ? -1 : 1) * (Math.abs(c) * (0.3 + 1.2 * random()))), by = Math.sqrt(size / calmEnergy(p.made.calm.energy, wish));
      passing = { from: [...p.amounts], to: home ? wish.map((c) => c * by) : [...REST[now]], t: 0 };
    }
    tell();
  };

  // ---- the hand
  const ray = new THREE.Raycaster(), point = new THREE.Vector2();
  let hold: { kind: 'brush'; x: number; y: number; z: number; way: number } | { kind: 'look' } | null = null;
  /** Where on the metal a point of the screen lies, as a place on the body */
  const pick = (x: number, y: number): THREE.Vector3 | null => {
    const p = piece();
    if (!p || next !== null) return null;
    ray.setFromCamera(point.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const hit = ray.intersectObject(p.touch, false)[0];
    return hit ? p.touch.worldToLocal(hit.point) : null;
  };
  const mark = (p: Piece, { x, y, z }: { x: number; y: number; z: number }, way: number) => {
    p.storm.add({ kind: spot, place: [x, y, z], width: spot === 'whorl' ? 0.24 : 0.3, strength: spot === 'whorl' ? way * 2.8 : 2.0 });
    p.wild = true;
    melting[p.holes] = -0.5;
    asked = wanted = false;
    turning = passing = null;
    p.brush(true);
    tell();
  };
  const letGo = () => { hold = null; };
  const down = (e: PointerEvent) => { if (e.isPrimary) letGo(); };
  for (const type of ['pointerdown', 'pointerup', 'pointercancel'] as const) container.addEventListener(type, down);

  const show = (p: Piece | undefined, seen: boolean, foot: THREE.Vector4, x: number, z: number, turn: number, scale: number) => {
    if (!p) { foot.w = 0; return; }
    p.face.visible = p.below.visible = seen;
    foot.set(x, z, [1.0, 1.25, 1.9, 2.4][p.holes] * scale, seen ? 0.92 : 0);
    if (seen) p.stand(x, z, turn, scale, camera.position);
  };
  if (calm) { panel.controls(); say(STILL); }
  stage.run((dt, clock) => {
    clockNow = clock;
    lamps.hang(calm ? 0 : 0.9 * Math.sin(clock * 0.23) + 0.35 * Math.sin(clock * 0.41 + 1));
    if (!calm) { if (opened) live(dt); else play(clock, dt); }
    const p = piece();
    born = p ? (calm ? 1 : Math.min(1, born + dt / 1.8)) : 0;
    lamps.uniforms.uDay.value = smooth(born) * (1 - smooth(dark));
    across.value = camera.aspect;
    view.value.set(Math.floor(size.w * (stage.rows / size.h)), Math.floor(stage.rows));
    shared.uDrift.value = calm ? 0 : clock * 0.22;
    if (p) {
      const s = opened ? { shot: whole(p), turn: calm ? 0 : 0.30 * Math.sin((clock - TIMES.over) * 0.16) } : script(p, clock);
      look({ ...s.shot, tilt: Math.max(0.02, Math.min(1.0, s.shot.tilt + gaze.tilt)) });
      for (const other of pieces) if (other) other.face.visible = other.below.visible = false;
      show(p, true, feet[0], 0, 0, s.turn + gaze.turn, 1);
      if (!opened) show(pieces[0], clock > TIMES.ball - 2 && clock < TIMES.turn + 3.4, feet[1], BALL.x, BALL.z, 0.2, BALL.size);
      else feet[1].w = 0;
      if (!opened && pieces[0]) pieces[0].reflect(p);
      gold.shown += ((clock < gold.until ? 1 : 0) - gold.shown) * (calm ? 1 : 1 - Math.exp(-dt * 5));
      p.inlay(gold.loop, gold.shown < 0.01 ? 0 : gold.shown);
      renderer.setRenderTarget(mirror);
      renderer.clear();
      renderer.render(below, camera);
      renderer.setRenderTarget(null);
    }
  }, () => mirror.setSize(Math.max(1, Math.round(size.w * 0.4)), Math.max(1, Math.round(size.h * 0.4))));

  return {
    drag(dx, dy, at) {
      finish();
      const p = piece();
      if (!p) return;
      if (!hold) {
        const seen = at ? pick(at.x - dx, at.y - dy) : null;
        hold = seen ? { kind: 'brush', x: seen.x, y: seen.y, z: seen.z, way: 1 } : { kind: 'look' };
        if (seen) { mark(p, seen, 1); say(now ? SAID[spot] : SAID.onBall); }
      }
      if (hold.kind === 'look' || !at) {
        gaze = { turn: gaze.turn + dx * 0.006, tilt: Math.max(-0.1, Math.min(0.9, gaze.tilt + dy * 0.004)) };
        if (!at) hold = null;
        return;
      }
      const seen = pick(at.x, at.y);
      if (!seen || Math.hypot(seen.x - hold.x, seen.y - hold.y, seen.z - hold.z) < 0.42) return;
      hold = { kind: 'brush', x: seen.x, y: seen.y, z: seen.z, way: -hold.way };
      mark(p, seen, hold.way);
    },
    tap(x, y) {
      const early = !opened;
      finish();
      const p = piece();
      if (early || !p) return;
      const seen = pick(x, y);
      if (!seen) { say(SAID.miss); return; }
      if (p.holes > 1 && !p.wild) {
        const { mesh } = p.made.body, at = mesh.positions;
        const near = stillPoints(mesh, combine(p.made.calm.each, p.amounts, mesh.edgeCount)).some(({ id }) => Math.hypot(at[3 * id] - seen.x, at[3 * id + 1] - seen.y, at[3 * id + 2] - seen.z) < 0.17);
        if (near) { say(SAID.still); return; }
      }
      mark(p, seen, random() < 0.5 ? 1 : -1);
      say(now ? SAID[spot] : SAID.onBall);
    },
    dispose() {
      for (const type of ['pointerdown', 'pointerup', 'pointercancel'] as const) container.removeEventListener(type, down);
      worker.terminate();
      panel.dispose();
      for (const p of pieces) p?.dispose();
      specks.dispose();
      mirror.dispose();
      stage.dispose();
    },
  };
}
