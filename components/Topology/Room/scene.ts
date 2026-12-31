import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { lasso, snare, softAt } from '@/lib/topology/clay';
import { holes, throwVessel } from '@/lib/topology/porcelain';
import type { Delivery, Order } from './clay.worker';
import { COLLECTION } from './collection';
import { firePiece, makeStand, MIRROR, SHADE, type Pot, type Stand } from './piece';
import { SPREAD, TABLE_FRAGMENT, TABLE_VERTEX } from './shaders';
import { LOOP, makeThread } from './thread';
import { ALL_AT, BACK_AT, HINT_AT, LOOPS_AT, MELT_AT, returns, softens } from './words';

/** Where the pieces stand, in the order of the collection: across, and towards the visitor */
const WIDE: [number, number][] = [[0, 0], [-1.72, -0.1], [-0.92, 1.35], [-2.45, -1.75], [0.82, -1.85], [1.72, 0.05], [-0.82, -1.8], [3.15, -0.55], [2.3, -2.1], [-3.12, 0.1], [0.98, 1.4]];
const TALL: [number, number][] = [[0, 0], [-1.3, -1.5], [-0.72, 1.55], [0, -1.65], [1.3, -1.5], [1.08, 0.5], [-0.7, -3.2], [0.55, 3.55], [0.75, -3.2], [-1.38, 0.15], [0.72, 1.5]];
/** Seconds from a vessel to its simple form */
const SLOW = 8;
const QUICK = 5;
const TIED_AT = -0.12;
const CLEAR = 0.01;

interface Place {
  stand: Stand;
  /** 0 is a vessel, 1 its simple form */
  at: number;
  goal: number;
  pace: number;
  /** The piece that takes over once the paint has faded */
  next: Pot | null;
  turn: number;
  spin: number;
  /** Seconds for which nothing happens to it by itself */
  rest: number;
  shown: number;
}

/** The two parts of the softening each start and stop gently. This hurries through the join, so that the clay never halts there. */
const flow = (u: number) => (u < 0.5 ? 0.45 * (1 - (1 - 2 * u) ** 0.65) : 0.45 + 0.55 * (2 * u - 1) ** 0.65);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.05, radius: 0.35, threshold: 0.92 }, sharpness: { max: small ? 2 : 1.75, min: 0.7 }, samples: 4, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;

  // ---- the window. It steps back as the visitor does, and grows, so that the light stays the same.
  const sun = new THREE.PerspectiveCamera(SPREAD, 1, 1, 30);
  sun.layers.set(SHADE);
  const depth = new THREE.WebGLRenderTarget(small ? 1024 : 2048, small ? 1024 : 2048, {
    type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  });
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const shared = {
    uWindow: { value: new THREE.Vector3() }, uAcross: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
    uSun: { value: new THREE.Matrix4() }, uDepth: { value: depth.texture },
    uShow: { value: 0 }, uDay: { value: 1 }, uFlip: { value: 1 }, uEye: { value: camera.position }, uPool: { value: 3 },
  };
  const light = (far: number, sway: number) => {
    sun.position.set(0.1 + (-3.2 + 0.25 * sway) * far, 0.35 + 2.95 * far, -0.2 + 2.5 * far);
    sun.lookAt(0.1, 0.35, -0.2);
    sun.updateMatrixWorld();
    shared.uWindow.value.copy(sun.position);
    shared.uAcross.value.setFromMatrixColumn(sun.matrixWorld, 0).multiplyScalar(0.72 * far);
    shared.uUp.value.setFromMatrixColumn(sun.matrixWorld, 1).multiplyScalar(1.12 * far);
    shared.uSun.value.copy(sun.projectionMatrix).multiply(sun.matrixWorldInverse);
  };
  const feet = COLLECTION.map(() => new THREE.Vector4());
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: TABLE_VERTEX, fragmentShader: TABLE_FRAGMENT, uniforms: { ...shared, uMirror: { value: mirror.texture }, uFeet: { value: feet } },
  })));

  // ---- the pieces come from the potters one by one, the cup first
  const places: (Place | undefined)[] = COLLECTION.map(() => undefined);
  const pots: Pot[] = [];
  const fresh: Delivery[] = [];
  const queue: Order[] = COLLECTION.map(({ vessel }, id) => (id ? { id, vessel, cell: vessel.wall ? 0.036 : 0.026, keys: 26 } : { id, vessel, cell: small ? 0.03 : 0.026, keys: 40 }));
  // The cup is wanted at once, and has a few seconds before it moves: first it comes with its two ends only
  queue.unshift({ ...queue[0], keys: 2 });
  const workers = Array.from({ length: 3 }, () => new Worker(new URL('./clay.worker.ts', import.meta.url), { type: 'module' }));
  const hand = (worker: Worker) => { const order = queue.shift(); if (order) worker.postMessage(order); };
  for (const worker of workers) {
    worker.onmessage = ({ data }: MessageEvent<Delivery>) => { fresh.push(data); hand(worker); };
    hand(worker);
  }
  const unpack = ({ id, skin }: Delivery) => {
    const sharp = small ? 1024 : 2048;
    const pot = firePiece(renderer, COLLECTION[id], skin, id ? sharp : 2 * sharp, 3 + id);
    const early = places[id];
    if (early) {
      const old = early.stand.pot;
      early.stand.put(pot);
      pots[pots.indexOf(old)] = pot;
      old.dispose();
      return;
    }
    pots.push(pot);
    const stand = makeStand(pot, shared);
    scene.add(stand.group);
    // In the still picture some pieces are vessels and some are soft
    const soft = calm && (id === 1 || id === 3 || id === 5 || id === 10) ? 1 : 0;
    places[id] = { stand, at: soft, goal: soft, pace: SLOW, next: null, turn: id ? (id * 2.4) % 1.2 - 0.6 : -0.42, spin: 0, rest: 0, shown: 0 };
  };

  // ---- the thread
  const cup = throwVessel(COLLECTION[0].vessel);
  const thread = makeThread(shared);
  let tied = '';
  /** Puts a path from the vessel's own measure to where the skin is drawn */
  const settle = (path: Float64Array, b: number, pot: Pot, key: number) => {
    const k = Math.min(pot.keys - 2, Math.floor(key));
    const low = pot.drop[k] + (pot.drop[k + 1] - pot.drop[k]) * (key - k);
    for (let i = 0; i < path.length; i += 3) { path[i] -= cup.centre(b); path[i + 1] -= low; }
    return path;
  };
  const tie = (hero: Place, clock: number) => {
    const t = flow(hero.at);
    const b = softAt(t);
    const slide = calm ? 0 : smooth((clock - LOOPS_AT) / 2.2) * smooth((LOOPS_AT + 6 - clock) / 2.2);
    const angle = TIED_AT - 0.55 * slide * Math.min(1, b);
    const name = `${t.toFixed(4)} ${angle.toFixed(4)}`;
    const key = t * (hero.stand.pot.keys - 1);
    if (name !== tied) {
      tied = name;
      thread.tie(settle(snare(cup, b, 0, angle, CLEAR, LOOP), b, hero.stand.pot, key));
    }
    // The second loop is laid on the ring, and shrinks along the skin to a point
    const since = clock - LOOPS_AT + 1.6;
    const left = 1 - smooth((since - 2.6) / 2.6);
    const there = !calm && b === 1 && since > 0 && left > 0.012;
    thread.loose(there ? settle(lasso(cup, 0, 2.5, left, CLEAR, LOOP), 1, hero.stand.pot, key) : null, Math.min(smooth(since / 0.8), left * 14));
  };

  // ---- what happens to the pieces
  const tallOf = ({ vessel: { profile } }: Pot) => profile[profile.length - 1][0];
  /** Pieces with as many holes. In the front row only low ones, which hide nothing. */
  const kin = (id: number, pot: Pot) => pots.filter((p) => holes(p.vessel) === holes(pot.vessel) && (spots()[id][1] < 1 || tallOf(p) < 1.2)).sort((p, q) => COLLECTION.indexOf(p.piece) - COLLECTION.indexOf(q.piece));
  /** The next vessel with as many holes. The first cup stays a cup, because the thread is tied to it. */
  const heir = (id: number, pot: Pot) => { const all = kin(id, pot); return id ? all[(all.indexOf(pot) + 1) % all.length] : pot; };
  const soften = (p: Place) => { p.goal = 1; p.next = null; };
  const harden = (id: number, p: Place) => { const next = heir(id, p.stand.pot); p.goal = 0; p.next = p.at === 1 && next !== p.stand.pot ? next : null; return p.next ?? p.stand.pot; };

  let story = 0; // steps of the opening that have happened
  let quiet = 0;
  let luck = 7;
  const live = (dt: number, clock: number) => {
    if (calm) return;
    if (story === 0 && clock > MELT_AT && places[0]) { story = 1; if (!places[0].rest) soften(places[0]); }
    if (story === 1 && clock > ALL_AT && places.every(Boolean)) {
      story = 2;
      places.forEach((p, i) => { if (p && !p.rest) { p.pace = 7 + ((i * 5) % 4) * 0.5; soften(p); } });
      quiet = HINT_AT + 3 - ALL_AT;
    }
    if (story < 2) return;
    quiet -= dt;
    if (quiet > 0) return;
    quiet = 3.2;
    // One at a time, whichever has the most to say: bring vessels back while most are soft, and the other way round
    const idle = places.map((p, id) => ({ p, id })).filter((e): e is { p: Place; id: number } => !!e.p && !e.p.rest && e.p.at === e.p.goal && !e.p.next);
    const soft = idle.filter(({ p }) => p.at === 1);
    const from = soft.length > places.length * 0.55 || (soft.length > places.length * 0.3 && luck % 2) ? soft : idle.filter(({ p }) => p.at === 0);
    if (!from.length) return;
    luck = (luck * 73 + 41) % 1009;
    const { p, id } = from[luck % from.length];
    p.pace = 7;
    p.rest = 12;
    if (p.at) harden(id, p); else soften(p);
  };

  const spot = new THREE.Vector3();
  const screenOf = (x: number, y: number, z: number) => {
    spot.set(x, y, z).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h };
  };
  const move = (dt: number, clock: number) => {
    places.forEach((p, id) => {
      if (!p) return;
      const { stand } = p;
      p.rest = Math.max(0, p.rest - dt);
      const paint = stand.uniforms.uPaint;
      const ready = stand.pot.keys > 2;
      if (p.next) {
        paint.value = Math.max(0, paint.value - (calm ? 1 : dt / 0.9));
        if (!paint.value) { stand.put(p.next); p.next = null; }
      } else {
        paint.value = Math.min(1, paint.value + (calm ? 1 : dt / 1.6));
        const step = !ready ? 0 : calm ? 1 : dt / p.pace;
        p.at = p.goal > p.at ? Math.min(p.goal, p.at + step) : Math.max(p.goal, p.at - step);
      }
      stand.uniforms.uAt.value = Math.min(flow(p.at) * (stand.pot.keys - 1), stand.pot.keys - 1.0001);
      p.spin *= Math.exp(-2.2 * dt);
      p.turn += p.spin * dt;
      stand.group.rotation.y = p.turn + (calm ? 0 : 0.05 * Math.sin(clock * 0.21 + id * 1.7));
      const { scale } = stand.pot.piece;
      stand.group.scale.setScalar(stand.group.scale.x + (scale - stand.group.scale.x) * (calm || p.shown < 0.1 ? 1 : 1 - Math.exp(-3 * dt)));
      const [x, z] = spots()[id];
      stand.group.position.set(x, 0, z);
      // The others wait in the dark until the visitor steps back and they are clear of the words
      if (calm) p.shown = 1;
      else if (p.shown || id === 0 || (clock > BACK_AT + 1 && screenOf(x, scale * tallOf(stand.pot), z).y > 0.25 * size.h)) p.shown = Math.min(1, p.shown + dt / 1.6);
      stand.group.visible = p.shown > 0;
      stand.uniforms.uShow.value = shared.uShow.value * (id ? smooth(p.shown) : 1);
      feet[id].set(x, z, stand.group.visible ? 0.36 * scale : 0, 0);
    });
  };
  const upright = () => size.w < size.h;
  const spots = () => (upright() ? TALL : WIDE);

  // ---- the visitor
  let [yaw, lift] = [0, 0];
  let held: Place | null = null;
  let heldAt = -1;
  const nearest = (x: number, y: number, reach: number) => {
    let best: { p: Place; id: number } | null = null;
    let least = reach;
    places.forEach((p, id) => {
      if (!p) return;
      const { group } = p.stand;
      const at = screenOf(group.position.x, 0.52 * group.scale.x, group.position.z);
      // In piece widths, so that it works from near and far
      const wide = (0.7 * group.scale.x * size.h) / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(group.position));
      const d = Math.hypot(at.x - x, at.y - y) / wide;
      if (d < least) { least = d; best = { p, id }; }
    });
    return best as { p: Place; id: number } | null;
  };

  // ---- the camera: close to the cup, then back until the whole table is seen
  const look = new THREE.Vector3();
  const aim = (clock: number) => {
    const back = calm ? 1 : smooth((clock - BACK_AT) / 5.5);
    const tall = upright();
    // Distance, height of the eye, and what it looks at
    const near = tall ? [7.3, 0.27, 0.62, 0] : [4.7, 0.27, 0.7, 0];
    const far = tall ? [16.3, 0.62, 0.55, 0.05] : [11.1 * Math.max(1, 1.5 / camera.aspect), 0.36, 0.86, -0.3];
    const [d, up, y, z] = near.map((v, i) => v + (far[i] - v) * back);
    const pitch = Math.min(1.1, Math.max(0.1, up + lift));
    const turn = yaw + (calm ? 0 : 0.045 * Math.sin(clock * 0.13));
    look.set(tall ? 0.16 * (1 - back) : 0, y, z);
    camera.position.set(look.x + d * Math.sin(turn) * Math.cos(pitch), look.y + d * Math.sin(pitch), look.z + d * Math.cos(turn) * Math.cos(pitch));
    camera.lookAt(look);
    camera.updateMatrixWorld();
    shared.uDay.value = 1.4 + 0.15 * back;
    shared.uPool.value = 2.7 + 11 * back * back;
    light(1 + 1.35 * back, calm ? 0 : Math.sin(clock * 0.17));
  };

  let shown = 0;
  let last = 0;
  stage.run((dt, clock) => {
    last = clock;
    const next = fresh.sort((a, b) => a.id - b.id || a.skin.keys - b.skin.keys)[0];
    if (next && (places[0] || next.id === 0)) { fresh.shift(); unpack(next); }
    if (places[0] && !thread.group.parent) places[0].stand.group.add(thread.group);
    if (places[0]) shown += dt;
    shared.uShow.value = calm ? 1 : smooth(shown / 1.6);
    live(dt, clock);
    move(dt, clock);
    if (places[0]) tie(places[0], clock);
    aim(clock);

    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(depth);
    renderer.clear();
    renderer.render(scene, sun);
    shared.uFlip.value = -1;
    camera.layers.set(MIRROR);
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, camera);
    camera.layers.set(0);
    shared.uFlip.value = 1;
    renderer.setRenderTarget(null);
  }, () => {
    camera.fov = upright() ? 32 : 26;
    camera.updateProjectionMatrix();
    mirror.setSize(Math.ceil((stage.rows * size.w) / size.h / 2), Math.ceil(stage.rows / 2));
  });

  return {
    drag(dx, dy, at) {
      // A new touch takes hold of what is under it
      if (last - heldAt > 0.3) held = at ? nearest(at.x, at.y, 0.95)?.p ?? null : null;
      heldAt = last;
      if (held) {
        const turn = (dx * 7) / size.w ** 0.5 / 30;
        held.turn += turn;
        held.spin = calm ? 0 : 0.6 * held.spin + 0.4 * turn * 60;
      } else { const most = upright() ? 0.35 : 0.7; yaw = Math.min(most, Math.max(-most, yaw - dx * 0.003)); };
      lift = Math.min(0.5, Math.max(-0.25, lift + dy * 0.0025));
    },
    tap(x, y) {
      const hit = nearest(x, y, Infinity);
      if (!hit) return;
      const { p, id } = hit;
      const was = p.stand.pot.vessel;
      p.rest = 25;
      p.pace = QUICK;
      if (p.goal) say(returns(was, harden(id, p).vessel));
      else { soften(p); say(softens(was)); }
    },
    dispose() {
      workers.forEach((w) => w.terminate());
      pots.forEach((p) => p.dispose());
      depth.dispose();
      mirror.dispose();
      stage.dispose();
    },
  };
}
