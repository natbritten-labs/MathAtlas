import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { chainBetween, chainPlace, drawnChains, meets, nameOf, PLACES, sameChain, type Chain, type Place } from '@/lib/model-theory/beyond';
import { createLights } from './lights';
import { createPanel } from './panel';
import { HEIGHT, rowFrom, SPACE } from './row';
import { SKY_FRAGMENT, SKY_VERTEX, SNOW_FRAGMENT, SNOW_VERTEX, TEXTURE_FRAGMENT, TEXTURE_VERTEX } from './shaders';
import { TALL, WIDE } from './veil';
import { BETWEEN_DEEP, BETWEEN_ONE, BETWEEN_SAME, betweenSaid, CHAIN_END, count, demandsSaid, placeSaid, STILL, TIMES, WHOLE, type Question } from './words';

const RAD = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the eye is, which way it looks in degrees, and how much of the snow there is */
interface Pose { x: number; y: number; z: number; right: number; up: number; ground: number }
const KEYS = ['x', 'y', 'z', 'right', 'up', 'ground'] as const;
const between = (a: Pose, b: Pose, t: number): Pose => Object.fromEntries(KEYS.map((k) => [k, mix(a[k], b[k], t)])) as unknown as Pose;
const pose = (x: number, y: number, z: number, right: number, up: number, ground = 1): Pose => ({ x, y, z, right, up, ground });
/** No number further out than this can be reached by walking the first row */
const LAST = 1e9;
/** Chains found deeper than this would hang too close together to tell apart */
const DEEPEST = 13;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, glow: 0, samples: 4,
    bloom: { strength: 0.20, radius: 0.5, threshold: 1.0 },
    sharpness: small ? { max: 2, min: 1 } : { max: 1.5, min: 0.75 },
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = small ? 52 : 35;
  camera.near = 0.1;
  camera.far = 1500;

  // ---- the place
  const noise = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  noise.texture.anisotropy = 8;
  const drawing = screenFiller(new THREE.ShaderMaterial({ vertexShader: TEXTURE_VERTEX, fragmentShader: TEXTURE_FRAGMENT, depthTest: false, depthWrite: false }));
  renderer.setRenderTarget(noise);
  renderer.render(new THREE.Scene().add(drawing), new THREE.OrthographicCamera());
  renderer.setRenderTarget(null);
  drawing.geometry.dispose();
  (drawing.material as THREE.Material).dispose();

  /** Where the picture comes to rest: behind the first lantern, a little above the row */
  const REST: Pose = small ? pose(3.6, 4.3, 23, -2.4, 0.7) : pose(9.6, 4.6, 25, -6.6, 3.3);
  const rest = new THREE.Vector3(REST.x, REST.y, REST.z);
  const unproject = { value: new THREE.Matrix4() };
  const shared: Record<string, THREE.IUniform> = {
    uTex: { value: noise.texture }, uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uGround: { value: 1 }, uUnproject: unproject,
    uRow: { value: new THREE.Vector4() }, uScroll: { value: new THREE.Vector2() }, uRowTint: { value: new THREE.Color(1, 0.50, 0.155) }, uMark: { value: new THREE.Vector4(-99, 0, 0, 0) },
    uRest: { value: rest }, uWake: { value: -1 }, uC: { value: -1 }, uVeil: { value: 0 }, uLit: { value: new THREE.Vector4(-9, -9, -9, 0) },
    uBend: { value: 1000 }, uNear: { value: 40 },
  };
  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: shared, depthTest: false, depthWrite: false }));
  sky.renderOrder = -1;
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.ShaderMaterial({ vertexShader: SNOW_VERTEX, fragmentShader: SNOW_FRAGMENT, uniforms: shared, side: THREE.DoubleSide }));
  snow.frustumCulled = false;
  scene.add(sky, snow);
  const lights = createLights(scene, shared, drawnChains(small ? 5 : 6), small ? TALL : WIDE, small);

  // ---- what is going on
  let clock = 0;
  let free = calm;
  let goal: Pose = REST;
  let eye: Pose = REST;
  /** Which number of the first row lies at the middle of the snow, and the walk it is on */
  let base = 0;
  let before = 0;
  let walk = { from: 0, to: 0, t: 1 };
  let wake = calm ? 1e5 : -1;
  let chosen: Place | null = null;
  /** What the visitor is looking at closely */
  let at: { strand: number; step: number } | 'row' | null = null;
  /** The marked number of the first row */
  let marked = -1;
  let asked: Question | null = null;
  let lit: number[] = [];
  let pair: [Chain | null, Chain | null] = [PLACES.c.chain, PLACES.double.chain];
  let picking: (Chain | null)[] | null = null;
  let demands = 10;
  let dim = 0;

  const looking = (right: number, up: number) => new THREE.Vector3(Math.sin(right * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), -Math.cos(right * RAD) * Math.cos(up * RAD));
  /** The eye before a lantern on a chain, with the chain running away behind it */
  const beside = (strand: number, step: number, far = small ? 5.4 : 4.9): Pose => {
    const p = lights.at(strand, step, rest);
    const bearing = Math.atan2(p.x - rest.x, rest.z - p.z) / RAD;
    const [right, up] = [bearing + (small ? 15 : 24), 3];
    const from = looking(right - (small ? 0 : 5), up + 1).multiplyScalar(-far).add(p);
    return pose(from.x, from.y, from.z, right, up, 0);
  };
  const ROWS = small ? pose(1.5, 1.95, 4.9, -12, 0.5) : pose(2.3, 2.0, 4.1, -14, 1.2);

  // ---- the opening
  const FIRST = small ? pose(1.3, 1.85, 3.5, -12, 0.2) : pose(1.9, 1.85, 3.0, -17, 0.4);
  const RUN = small ? pose(0.9, 2.3, 2.6, -4, -1) : pose(1.1, 2.25, 2.4, -3, -0.5);
  const c = lights.indexOf(PLACES.c.chain);
  shared.uC.value = c;
  const two = lights.indexOf(PLACES.double.chain);
  const NEAR = beside(c, 0);
  const drawBack = (p: Pose, by: number, up: number, right: number): Pose => { const d = looking(p.right, p.up).multiplyScalar(-by); return { ...p, x: p.x + d.x, y: p.y + d.y + up, z: p.z + d.z, right: p.right + right }; };
  const ROAD: [number, Pose][] = [
    [0, { ...FIRST, x: FIRST.x + 0.5, z: FIRST.z + 0.7 }],
    [TIMES.run, FIRST],
    [TIMES.run + 4, RUN],
    [TIMES.jump, RUN],
    [TIMES.ten, ROWS],
    [TIMES.leave, ROWS],
    [TIMES.leave + 2.5, { ...RUN, y: 3.2, up: 2 }],
    [TIMES.c - 1, { ...RUN, y: 6, up: 5, ground: 0 }],
    [TIMES.c - 0.9, drawBack(NEAR, 5, 0.3, -6)],
    [TIMES.near, drawBack(NEAR, 1.4, 0, -3)],
    [TIMES.double - 0.6, drawBack(NEAR, 2.2, 0.2, 1)],
    [TIMES.double + 1.8, drawBack(NEAR, small ? 7 : 5, 1.7, -9)],
    [TIMES.back, drawBack(NEAR, small ? 10 : 8.5, 1.5, -12)],
    [TIMES.end, REST],
  ];
  const filmed = (t: number): Pose => {
    const i = ROAD.findIndex(([when]) => when > t);
    if (i < 0) return REST;
    if (i === 0) return ROAD[0][1];
    const [[a, p], [b, q]] = [ROAD[i - 1], ROAD[i]];
    return between(p, q, smooth((t - a) / (b - a)));
  };
  /** The run along the row. While the lanterns are only streaks, nobody can tell one number from another, and there it goes back to 10. */
  const runAt = (t: number): number => {
    if (t < TIMES.run + 0.5) return 0;
    if (t < TIMES.jump) return Math.pow(10, 6.7 * Math.pow((t - TIMES.run - 0.5) / (TIMES.jump - TIMES.run - 0.5), 1.35)) - 1;
    if (t < TIMES.ten) return 10 - 560 * Math.pow(1 - (t - TIMES.jump) / (TIMES.ten - TIMES.jump), 3.4);
    if (t < TIMES.thousand) return 10;
    if (t < TIMES.leave) return 10 * Math.pow(100, smooth((t - TIMES.thousand) / (TIMES.there - TIMES.thousand)));
    return 999 + Math.pow(10, 8 * Math.pow(Math.min(1, (t - TIMES.leave) / (TIMES.c - TIMES.leave)), 1.2));
  };

  /** From here on the visitor leads */
  const begin = () => {
    if (free) return;
    free = true;
    goal = REST;
    if (base > LAST || clock > TIMES.leave) base = before = 0;
    walk = { from: base, to: 0, t: 0 };
    marked = -1;
    wake = Math.max(wake, 0);
    panel.show(true);
  };
  const walkTo = (n: number) => { walk = { from: base, to: clamp(n, 0, LAST), t: calm ? 1 : 0 }; if (calm) base = before = walk.to; };
  const bent = (n: number) => Math.asinh(Math.max(0, n) / 4);

  // ---- each picture
  const spin = new THREE.Matrix4();
  let fast = 0;
  const place = (dt: number) => {
    if (!free) { eye = filmed(clock); base = runAt(clock); }
    else {
      eye = calm ? { ...goal } : between(eye, goal, 1 - Math.exp(-dt * 2.1));
      if (walk.t < 1) { walk.t = Math.min(1, walk.t + dt / 2.2); base = walk.t === 1 ? walk.to : 4 * Math.sinh(mix(bent(walk.from), bent(walk.to), smooth(walk.t))); }
      else base += (walk.to - base) * (calm ? 1 : 1 - Math.exp(-dt * 9));
    }
    const pace = dt > 0 && !calm ? Math.abs(base - before) / dt / 50 : 0;
    fast += (Math.min(pace, 9) - fast) * (1 - Math.exp(-dt * 14));
    before = base;
    const sway = calm ? 0 : 1;
    const [right, up] = [eye.right + 0.30 * sway * Math.sin(clock * 0.17), eye.up + 0.12 * sway * Math.sin(clock * 0.23)];
    camera.position.set(eye.x + 0.05 * sway * Math.sin(clock * 0.19), eye.y + 0.03 * sway * Math.sin(clock * 0.31), eye.z);
    camera.lookAt(looking(right, up).add(camera.position));
    camera.updateMatrixWorld();
    unproject.value.copy(camera.projectionMatrix).multiply(spin.copy(camera.matrixWorldInverse).setPosition(0, 0, 0)).invert();
    shared.uEye.value.copy(camera.position);
    shared.uGround.value = clamp(eye.ground, 0, 1);
    shared.uBend.value = stage.rows / 2 / Math.tan((camera.fov * RAD) / 2);
    shared.uNear.value = (0.8 * size.h) / 2 / Math.tan((camera.fov * RAD) / 2) / (small ? 17 : 21);
    snow.visible = eye.ground > 0.01;
  };

  const v = new THREE.Vector3();
  const onScreen = (p: THREE.Vector3) => {
    const far = p.distanceTo(camera.position);
    v.copy(p).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h, front: v.z < 1, high: (0.8 * size.h) / 2 / Math.tan((camera.fov * RAD) / 2) / far };
  };
  const rowPoint = (n: number, row = rowFrom(base)) => new THREE.Vector3(row.side(n - base), HEIGHT, -(n - base) * SPACE);
  const pointOf = ({ chain, step }: Place) => (chain ? lights.at(lights.indexOf(chain), step, rest) : rowPoint(step));
  const tagAt = (i: number, place_: Place | null, over = false) => {
    if (!place_) { panel.tag(i, '', 0, 0, false); return; }
    const p = onScreen(pointOf(place_));
    const seen = p.front && p.x > -60 && p.x < size.w + 60 && p.y > 0 && p.y < size.h;
    panel.tag(i, nameOf(place_), p.x, over ? p.y - p.high * 1.05 - 34 : Math.min(p.y + p.high * 0.9 + 6, size.h * (small ? 0.68 : 0.82)), seen);
  };
  const tell = () => {
    if (!free) {
      const running = clock > TIMES.run + 0.6 && clock < TIMES.jump - 0.3;
      if (running) panel.show(false);
      if (running) panel.read(count(Math.floor(base)), 'and there is always a next one');
      else if (clock < TIMES.ten - 0.6) panel.read('', '');
      else if (clock < TIMES.thousand + 0.2) panel.read('10 demands', '10 is larger than 0, 1, 2 … 9');
      else if (clock < TIMES.leave + 0.3) panel.read('1,000 demands', clock > TIMES.there - 0.4 ? '1,000 is larger than 0, 1, 2 … 999' : '');
      else if (clock < TIMES.c) panel.read('All the demands', 'No ordinary number meets them');
      else if (clock < TIMES.back) panel.read('c', 'larger than every ordinary number');
      else panel.read('The first row', 'and the chains beyond it');
      tagAt(0, null);
      tagAt(1, clock > TIMES.double + 1 && clock < TIMES.back + 1.5 ? PLACES.double : null, true);
      return;
    }
    if (chosen) panel.read(nameOf(chosen), chosen.chain ? 'larger than every ordinary number' : 'an ordinary number');
    else panel.read('0, 1, 2, 3 …', `and ${count(lights.strands.length)} of the endlessly many chains beyond`);
    tagAt(0, asked ? { chain: null, step: asked.light.row } : chosen);
    tagAt(1, asked ? asked.light.beyond : null, true);
  };

  // ---- what a visitor can do
  const look = (strand: number, step: number) => { at = { strand, step }; goal = beside(strand, step); };
  const clear = () => { asked = null; marked = -1; picking = null; panel.close(); };
  const show = (place_: Place, move = true) => {
    chosen = place_;
    if (place_.chain) {
      marked = -1;
      const strand = lights.hangUp(place_.chain, wake);
      lit = [strand];
      if (move) look(strand, place_.step);
    } else {
      lit = [];
      marked = place_.step;
      if (move) { at = 'row'; goal = ROWS; walkTo(place_.step); }
    }
    say(placeSaid(place_));
  };
  const home = () => { at = null; goal = REST; walkTo(0); };
  const whole = () => { begin(); clear(); pair = [PLACES.c.chain, PLACES.double.chain]; chosen = null; lit = []; home(); say(WHOLE); };
  const setDemands = (n: number) => {
    begin();
    clear();
    demands = clamp(n, 1, 1e6);
    show({ chain: null, step: meets(demands) });
    say(demandsSaid(demands));
  };
  const setPair = (one: Chain | null, other: Chain | null) => {
    const mid = chainBetween(one, other)!;
    if (chainPlace(mid).depth > DEEPEST) { pair = [PLACES.c.chain, PLACES.double.chain]; lit = [c, two]; chosen = null; home(); say(BETWEEN_DEEP); return; }
    const strand = lights.hangUp(mid, wake);
    lit = [one, other].filter((x) => x !== null).map((x) => lights.hangUp(x, wake)).concat(strand);
    chosen = { chain: mid, step: 0 };
    look(strand, 0);
    // From further off, so that both neighbours are in the picture
    goal = drawBack(goal, 2.5 + lights.strands[strand].far * 0.10, 0, -8);
    pair = [one, mid];
    picking = [];
    say(betweenSaid(one, mid, other));
  };
  const findBetween = () => { begin(); const next = pair; clear(); setPair(next[0], next[1]); };
  const pick = (chain: Chain | null) => {
    picking = [...(picking ?? []), chain];
    lit = picking.filter((x) => x !== null).map((x) => lights.hangUp(x, wake));
    if (picking.length < 2) { chosen = { chain, step: 0 }; say(BETWEEN_ONE(chain)); return; }
    const [one, other] = picking;
    if (sameChain(one, other)) { picking = [one]; say(BETWEEN_SAME); return; }
    setPair(one, other);
  };
  const ask = (q: Question | null) => {
    begin();
    asked = q;
    picking = null;
    chosen = null;
    marked = q ? q.light.row : -1;
    lit = q?.light.beyond.chain ? [lights.hangUp(q.light.beyond.chain, wake)] : [];
    home();
    say(q ? `${q.said}.` : WHOLE);
  };
  /** Walk along a chain, as far as it is drawn */
  const stroll = (chain: Chain, step: number) => {
    const strand = lights.hangUp(chain, wake);
    const end = lights.reaches[strand] - 30;
    const to = clamp(step, -end, end);
    const n = Math.round(to);
    const moved = !chosen || chosen.step !== n || !sameChain(chosen.chain, chain);
    chosen = { chain, step: n };
    lit = [strand];
    look(strand, to);
    if (to !== step) say(CHAIN_END);
    else if (moved) say(placeSaid(chosen));
  };
  /** One number on or back */
  const stepBy = (by: number) => {
    begin();
    const from = chosen ?? { chain: null, step: -1 };
    clear();
    if (from.chain) stroll(from.chain, from.step + by);
    else show({ chain: null, step: clamp(from.step + by, 0, LAST) });
  };

  const panel = createPanel(container, small, {
    demands: setDemands,
    go: (where) => { begin(); clear(); show(PLACES[where]); },
    between: findBetween, ask, zero: () => { begin(); clear(); show({ chain: null, step: 0 }); }, whole,
  });
  panel.demands(demands);
  if (calm) { panel.show(true); say(STILL); }

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    shared.uTime.value = calm ? 47 : clock;
    if (!free && clock > TIMES.end + 1.2) begin();
    if (!free) { wake = clock - TIMES.c; marked = clock > TIMES.ten - 0.5 && clock < TIMES.thousand + 0.35 ? 10 : clock > TIMES.thousand + 0.35 && clock < TIMES.leave + 1 ? 1000 : -1; }
    else if (!calm) wake += dt * (wake < 18 ? 6 : 1);
    place(dt);
    const row = rowFrom(base);
    // A row that is still slowing down has no beginning yet
    if (!free && clock > TIMES.jump && clock < TIMES.ten) row.first -= 1000;
    shared.uRow.value.set(row.part, row.first, row.phase, fast);
    shared.uScroll.value.set(1.9 * Math.sin(row.phase), -((base * SPACE) % 64));
    const { value: mark } = shared.uMark;
    if (marked >= 0) mark.set(marked - Math.floor(base), 1, 0.20, 0.045); else mark.set(-99, 0, 0, 0);
    shared.uVeil.value = smooth((shared.uWake.value - 5) / 6);
    shared.uWake.value = calm ? 1e4 : wake;
    dim += ((lit.length ? (at ? 0.5 : 0.6) : 0) - dim) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    shared.uLit.value.set(lit[0] ?? -9, lit[1] ?? -9, lit[2] ?? -9, dim);
    lights.update({ eye: camera.position, rest, row, fast, ground: shared.uGround.value, wake: calm ? 1e4 : wake, lit: shared.uLit.value, marked, base });
    tell();
    if (free) panel.demands(demands);
  });

  // ---- the visitor
  const nearest = (x: number, y: number, within: number): Place | null => {
    let best: Place | null = null;
    let score = Infinity;
    const judge = (p: THREE.Vector3, place_: () => Place) => {
      const s = onScreen(p);
      if (!s.front || s.high < 3) return;
      const off = Math.hypot(Math.max(0, Math.abs(x - s.x) - s.high * 0.36), Math.max(0, Math.abs(y - s.y) - s.high * 0.55));
      if (off > within) return;
      // What lies under the finger first, and of those the nearest
      const rank = off * 40 + 400 / s.high;
      if (rank < score) { score = rank; best = place_(); }
    };
    if (eye.ground > 0.4) {
      const row = rowFrom(base);
      for (let n = Math.max(0, Math.floor(base) - 3); n < base + 60; n++) judge(rowPoint(n, row), () => ({ chain: null, step: n }));
    }
    const p = new THREE.Vector3();
    if (wake > 0) lights.strands.forEach(({ chain }, i) => { for (let j = -lights.reaches[i]; j <= lights.reaches[i]; j++) judge(lights.at(i, j, rest, p), () => ({ chain, step: j })); });
    return best;
  };
  let entered = false;
  let touching = false;
  const KEY: Record<string, () => void> = {
    '.': () => stepBy(1), ',': () => stepBy(-1),
    c: () => { begin(); clear(); show(PLACES.c); }, 2: () => { begin(); clear(); show(PLACES.double); },
    s: () => { begin(); clear(); show(PLACES.square); }, h: () => { begin(); clear(); show(PLACES.half); },
    0: () => { begin(); clear(); show({ chain: null, step: 0 }); }, b: findBetween, w: whole, escape: whole,
    a: () => { begin(); panel.ask(); },
    '+': () => setDemands(demands * 10), '=': () => setDemands(demands * 10), '-': () => setDemands(Math.round(demands / 10)),
  };
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const act = KEY[e.key.toLowerCase()];
    if (act) { e.preventDefault(); act(); }
  };
  const pressed = (e: PointerEvent) => { touching = e.pointerType === 'touch'; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', pressed);

  return {
    drag(dx, dy, finger) {
      begin();
      // A key takes one whole step
      const across = finger ? -(dx / size.w) * (small ? 3.5 : 7) : -Math.sign(dx);
      if (at === 'row') {
        // Walk along the row, keeping the nearest lantern in hand
        const to = clamp(walk.to + across, 0, LAST);
        if (walk.t < 1) base = before = walk.to;
        walk = { from: to, to, t: 1 };
        const n = Math.round(to);
        if (chosen?.step !== n || chosen.chain) { chosen = { chain: null, step: n }; marked = n; say(placeSaid(chosen)); }
      } else if (at) {
        const chain = lights.strands[at.strand].chain;
        stroll(chain, at.step + across);
      } else {
        const right = clamp(goal.right - (dx / size.w) * 32, REST.right - 26, REST.right + 20);
        const up = clamp(goal.up + (dy / size.h) * 22, REST.up - 6, REST.up + 14);
        goal = { ...goal, right, up, x: REST.x + (right - REST.right) * 0.10 };
      }
    },
    tap(x, y) {
      const early = !free;
      begin();
      const key = entered;
      entered = false;
      if (key) { stepBy(1); return; }
      if (early) { say(WHOLE); return; }
      const found = nearest(x, y, touching ? 24 : 12);
      if (found && picking) { pick(found.chain); return; }
      if (found) { clear(); show(found); } else { clear(); chosen = null; lit = []; say(WHOLE); }
    },
    hover(where) { container.style.cursor = where && free && nearest(where.x, where.y, 6) ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', pressed);
      container.style.cursor = '';
      panel.dispose();
      lights.dispose();
      noise.dispose();
      stage.dispose();
    },
  };
}
