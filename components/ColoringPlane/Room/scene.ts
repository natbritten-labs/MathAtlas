import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { clashOf, colorAt, faultsUnderHoop, faultyRods, hexagons, RODS, spindlePosts, underHoop, WORKING, type Place, type Planting } from '@/lib/coloring-plane/fields';
import { createPanel } from './panel';
import { createPlans, SIZES } from './plans';
import { BED, LAND_FRAGMENT, LAND_VERTEX, plantFragment, plantVertex, SKY_FRAGMENT, SKY_VERTEX, SOLID_FRAGMENT, SOLID_VERTEX, SPACING, STEP, SUN, TREE_FRAGMENT, TREE_VERTEX } from './shaders';
import { bedShape, DETAILS, millShape, sailShape, treeShape } from './shapes';
import { ABOUT_COUNT, ABOUT_TOOL, aboutSize, INVITE, ONE_STEP, painted, PLANTING, RESTORED, TIMES, underTool, type Tool } from './words';

/** Red, white, pink, violet, yellow, coral and plum, as light, and as they are shown on the panel */
const COLORS: readonly [number, number, number][] = [[0.46, 0.010, 0.032], [0.72, 0.76, 0.80], [0.82, 0.30, 0.50], [0.215, 0.080, 0.52], [0.92, 0.60, 0.045], [0.92, 0.190, 0.030], [0.060, 0.010, 0.042]];
const DABS = ['#c5162f', '#f4efdf', '#f3a9b6', '#8455c8', '#f5cf52', '#f4703c', '#5b1f45'];
const DRIFTS: Planting = { kind: 'drifts', count: 3 };

/** Height of the hoop, the rods and the lanterns over the ground */
const OVER = 1.75;
/** Single plants are drawn up to here, and each kind of plant up to its own distance */
const REACH = 160;
const KINDS = [5, 19, 60, REACH] as const;
const BEDS = [34, 130, 440, 1500];
/** How far the tool may be taken from the middle of the country, in steps */
const ROAM = 14;
/** The place about which the rod turns in the opening: one end stays on red, and the other comes to red at an angle of 5.12 */
const PIVOT = { x: 1, y: -1.7 };
/** Where the hoop comes to rest: over a yellow field, with all six other colors under it in like measure */
const REST: Place = [-0.36, 0.64];
const MOST_ARCS = 24;
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface Pose { x: number; y: number; high: number; away: number; pitch: number; lift: number; yaw: number; fov: number }
const between = (a: Pose, b: Pose, t: number): Pose => {
  const k = smooth(t);
  const line = (key: keyof Pose) => mix(a[key], b[key], k);
  return { x: line('x'), y: line('y'), high: line('high'), away: Math.exp(mix(Math.log(a.away), Math.log(b.away), k)), pitch: line('pitch'), lift: line('lift'), yaw: line('yaw'), fov: line('fov') };
};
/** The flight of the hoop when nobody holds it: a closed path that wanders over the fields */
const flight = (s: number): Place => [2.5 * Math.sin(s), 1.25 * Math.sin(2 * s + 0.5) + 0.5 * Math.sin(3 * s)];
/** How the spindle is carried about in the opening: seconds, place and turn */
const CARRIED: [number, number, number, number][] = [[0, 1.1, -1.6, 0.3], [1.5, 1.1, -1.6, 0.9], [2.7, 0.3, -1.3, 2.2], [3.7, 0.3, -1.3, 2.5], [4.9, 1.5, -1.0, 4.0], [7, 1.5, -1.0, 4.5]];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, glow: 0, samples: 4,
    bloom: { strength: 0.12, radius: 0.35, threshold: 3 },
    sharpness: { max: small ? 2 : 1.6, min: 0.8 },
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  camera.near = 0.12;
  camera.far = 4000;

  // ---- materials
  const plans = createPlans(calm ? hexagons(7) : DRIFTS);
  const quiet = new Float32Array(7);
  const shared = {
    ...plans.uniforms,
    uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(...SUN).normalize() },
    uColors: { value: COLORS.map((c) => new THREE.Vector3(...c)) }, uQuiet: { value: quiet },
    uHoop: { value: new THREE.Vector3() }, uShown: { value: new THREE.Vector2() }, uRows: { value: 900 }, uReach: { value: REACH },
  };
  const stuff = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, ...more, uniforms: { ...shared, ...more.uniforms } });
  const add = <T extends THREE.Mesh>(mesh: T, order = 0): T => {
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };

  const unproject = { value: new THREE.Matrix4() };
  const screen = new THREE.BufferGeometry();
  screen.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  add(new THREE.Mesh(screen, stuff(SKY_VERTEX, SKY_FRAGMENT, { depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { uUnproject: unproject, uOctaves: { value: small ? 4 : 5 } } })), 5);
  const ground = new THREE.BufferGeometry();
  ground.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  ground.setIndex([0, 2, 1, 0, 3, 2]);
  add(new THREE.Mesh(ground, stuff(LAND_VERTEX, LAND_FRAGMENT)), 4);
  const beds = DETAILS.map((detail, i) => {
    const bed = bedShape(detail, BEDS[i]);
    const range = { uRange: { value: new THREE.Vector2(i ? KINDS[i - 1] : 0, i < 3 ? KINDS[i] : 1e4) } };
    return { ...bed, mesh: add(new THREE.Mesh(bed.shape, stuff(plantVertex(i < 2), plantFragment(i < 2), { uniforms: range })), i), count: 0 };
  });
  add(new THREE.Mesh(treeShape(), stuff(TREE_VERTEX, TREE_FRAGMENT, { alphaToCoverage: true })), 3);

  const arcs = { value: Array.from({ length: MOST_ARCS }, () => new THREE.Vector2()) };
  const arcCount = { value: 0 };
  const solid = (kind: number, more = {}) => stuff(SOLID_VERTEX, SOLID_FRAGMENT, { uniforms: { uKind: { value: kind }, uArcs: arcs, uArcCount: { value: 0 }, ...more } });
  const hoop = add(new THREE.Mesh(new THREE.TorusGeometry(STEP, 0.17, 12, small ? 180 : 320).rotateX(-Math.PI / 2), solid(0, { uArcCount: arcCount })), 1);
  const parts = (shape: THREE.BufferGeometry, kind: number, count: number) => {
    shape.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
    shape.setAttribute('aHeat', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
    return add(new THREE.InstancedMesh(shape, solid(kind), count), 1);
  };
  const rods = parts(new THREE.CylinderGeometry(0.13, 0.13, 1, 10).translate(0, 0.5, 0), 0, RODS.length);
  const stakes = parts(new THREE.CylinderGeometry(0.045, 0.045, 1, 6).translate(0, 0.5, 0), 0, 7);
  const lanterns = parts(new THREE.SphereGeometry(1, 24, 16), 1, 7);
  const mill = new THREE.Group();
  const wood = solid(2);
  const sails = add(new THREE.Mesh(sailShape(), wood), 2);
  mill.add(add(new THREE.Mesh(millShape(), wood), 2), sails);
  sails.position.set(0, 13.2, 2.9);
  mill.position.set(118, 0, -330);
  mill.rotation.y = 0.5;
  mill.scale.setScalar(1.6);
  scene.add(mill);

  // ---- the state of the show
  let clock = 0;
  let over = calm;
  let tool: Tool = calm ? 'hoop' : 'rod';
  let shown = calm ? 1 : 0;
  const place = { ...PIVOT, turn: 1.2 };
  /** What the tool is on its way to, after a tap or a throw */
  let goal: { x: number; y: number; turn: number; leap: number } | null = null;
  let leap = 0;
  let along = 0;
  let speed = 0;
  let base: Place = [0, 0];
  let rested = 0;
  let spun = 0;
  /** Where the rod under the hoop points: round and round, or to the first place where the rule is broken */
  let pointed = 0;
  const follow = { ...PIVOT };
  const hand = { yaw: 0, pitch: 0, zoom: 0 };
  const turn = { yaw: 0, pitch: 0, zoom: 0 };
  let held: 'middle' | 'end' | null = null;
  const grabbed = { x: 0, y: 0 };
  let mine = -1;

  const panel = createPanel(container, small, WORKING, DABS, {
    tool: (to) => { finish(); take(to); say(ABOUT_TOOL[to]); },
    count: (count) => { finish(); sow(count); },
    size: (to) => resize(to),
  });
  const settle = () => panel.set(tool, plans.now.count, plans.now.kind === 'hexagons' ? plans.now.size : 1);
  const finish = () => {
    if (over) return;
    over = true;
    if (plans.now.count !== 7) plans.spread(hexagons(7), place.x * STEP, -place.y * STEP);
    take('hoop');
    panel.show();
  };
  /** Keep to where the tool is now, and let its flight go on from there */
  const rest = () => {
    rested = 0;
    speed = 0;
    const [x, y] = flight(along);
    base = [place.x - x, place.y - y];
  };
  const take = (to: Tool) => {
    if (to !== tool) {
      const middle = tool === 'rod' ? [place.x + Math.cos(place.turn) / 2, place.y + Math.sin(place.turn) / 2] : [place.x, place.y];
      tool = to;
      shown = calm ? 1 : 0;
      [place.x, place.y] = tool === 'rod' ? [middle[0] - Math.cos(place.turn) / 2, middle[1] - Math.sin(place.turn) / 2] : middle;
      goal = null;
    } else if (to === 'spindle') throwIt();
    rest();
    settle();
  };
  const throwIt = () => {
    const angle = Math.random() * 2 * Math.PI;
    goal = { x: place.x + 0.7 * Math.cos(angle), y: place.y + 0.7 * Math.sin(angle), turn: place.turn + 1.5 + Math.random() * 3, leap: 1 };
    if (calm) { Object.assign(place, { x: goal.x, y: goal.y, turn: goal.turn }); goal = null; }
    rested = 0;
  };
  /** Take the hoop to the nearest place where it finds a clear fault, if it has none where it is */
  const seek = () => {
    if (tool !== 'hoop' || plans.now.kind === 'drifts') return;
    const wrong = (x: number, y: number) => faultsUnderHoop(plans.now, x, y).reduce((s, f) => s + f.to - f.from, 0);
    if (wrong(place.x, place.y) > 0.06) return;
    for (let far = 0.04; far < 1.6; far += 0.04) {
      for (let k = 0; k < 16; k++) {
        const [x, y] = [place.x + far * Math.cos(k * 0.3927), place.y + far * Math.sin(k * 0.3927)];
        if (wrong(x, y) < 0.16) continue;
        if (calm) { Object.assign(place, { x, y }); rest(); } else goal = { x, y, turn: place.turn, leap: 0 };
        return;
      }
    }
  };
  const resize = (to: number) => {
    finish();
    if (plans.now.kind === 'drifts') return;
    plans.alter(hexagons(plans.now.count, clamp(to, SIZES)));
    rested = 0;
    settle();
    seek();
    say(aboutSize(plans.now.count, plans.now.size, WORKING));
  };
  const sow = (count: number) => {
    const [x, z] = [place.x * STEP, -place.y * STEP];
    plans.spread(count === 3 ? DRIFTS : hexagons(count), x, z);
    if (count === 3) take('spindle');
    goal = null;
    rested = 0;
    seek();
    settle();
    say(ABOUT_COUNT[count]);
  };
  settle();
  if (calm) {
    Object.assign(place, { x: REST[0], y: REST[1] });
    Object.assign(follow, { x: place.x, y: place.y });
    rest();
    panel.show();
  }

  // ---- places on the screen and on the ground
  const p = new THREE.Vector3();
  const seenAt = (x: number, y: number, high = OVER) => {
    p.set(x * STEP, high, -y * STEP).project(camera);
    return { x: (p.x + 1) * 0.5 * size.w, y: (1 - p.y) * 0.5 * size.h, ahead: p.z < 1 };
  };
  const ray = new THREE.Raycaster();
  const groundAt = (x: number, y: number, high: number): Place | null => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y > -0.03) return null;
    p.copy(o).addScaledVector(d, (high - o.y) / d.y);
    return [p.x / STEP, -p.z / STEP];
  };
  const posts = (): Place[] => {
    if (tool === 'spindle') return spindlePosts(place.x, place.y, place.turn);
    const way = tool === 'hoop' ? pointed : place.turn;
    const end: Place = [place.x + Math.cos(way), place.y + Math.sin(way)];
    return [[place.x, place.y], end];
  };
  const middleOf = (): Place => (tool === 'rod' ? [place.x + Math.cos(place.turn) / 2, place.y + Math.sin(place.turn) / 2] : [place.x, place.y]);

  // ---- hands
  const fingers = new Map<number, { x: number; y: number }>();
  let apart = 0;
  let pinched = -Infinity;
  let byKey: 'none' | 'move' | 'look' = 'none';
  const down = (e: PointerEvent) => {
    const box = container.getBoundingClientRect();
    const at = { x: e.clientX - box.left, y: e.clientY - box.top };
    fingers.set(e.pointerId, at);
    byKey = 'none';
    held = null;
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()];
      apart = Math.hypot(a.x - b.x, a.y - b.y);
      return;
    }
    if (!over) return;
    const touch = e.pointerType === 'touch' ? 1.5 : 1;
    const far = ([x, y]: Place) => { const s = seenAt(x, y); return s.ahead ? Math.hypot(s.x - at.x, s.y - at.y) : Infinity; };
    const nearPosts = posts().some((post) => far(post) < 26 * touch);
    if (tool === 'hoop') {
      if (far([place.x, place.y]) < 44 * touch) held = 'middle';
      else for (let a = 0; a < 6.283; a += 0.035) if (far([place.x + Math.cos(a), place.y + Math.sin(a)]) < 20 * touch) { held = 'middle'; break; }
    } else if (nearPosts) held = 'end';
    else {
      const all = posts();
      const pairs = tool === 'rod' ? [[0, 1]] : RODS;
      if (far(middleOf()) < 50 * touch || pairs.some(([a, b]) => { for (let t = 0.1; t < 0.95; t += 0.1) if (far([mix(all[a][0], all[b][0], t), mix(all[a][1], all[b][1], t)]) < 20 * touch) return true; return false; })) held = 'middle';
    }
    if (!held) return;
    goal = null;
    const on = groundAt(at.x, at.y, OVER);
    if (!on) { held = null; return; }
    if (held === 'middle') [grabbed.x, grabbed.y] = [place.x - on[0], place.y - on[1]];
    else if (tool === 'rod') {
      // Turn about the other end
      const all = posts();
      if (far(all[0]) < far(all[1])) { [place.x, place.y] = all[1]; place.turn += Math.PI; }
      grabbed.x = 0;
    } else grabbed.x = place.turn - Math.atan2(on[1] - place.y, on[0] - place.x);
  };
  const move = (e: PointerEvent) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const box = container.getBoundingClientRect();
    [finger.x, finger.y] = [e.clientX - box.left, e.clientY - box.top];
    if (fingers.size !== 2) return;
    e.stopPropagation();
    const [a, b] = [...fingers.values()];
    const now = Math.hypot(a.x - b.x, a.y - b.y);
    if (apart > 20 && over) zoom(Math.log(apart / Math.max(now, 20)));
    apart = now;
  };
  const up = (e: PointerEvent) => {
    if (fingers.size > 1) pinched = performance.now();
    fingers.delete(e.pointerId);
    if (held) rest();
    held = null;
  };
  const zoom = (by: number) => { hand.zoom = clamp(hand.zoom + by, [-0.75, 0.45]); };
  const wheel = (e: WheelEvent) => {
    // A pinch on a trackpad comes as a turn of the wheel with Ctrl held
    if (!e.ctrlKey) return;
    e.preventDefault();
    if (over) zoom(e.deltaY * 0.01);
  };
  const keys = (e: KeyboardEvent) => {
    byKey = e.shiftKey ? 'look' : 'move';
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (key >= '3' && key <= '7' && key.length === 1) { finish(); sow(+key); }
    else if (key === 'h' || key === 'r' || key === 's') { const to = key === 'h' ? 'hoop' : key === 'r' ? 'rod' : 'spindle'; finish(); take(to); say(ABOUT_TOOL[to]); }
    else if (key === '+' || key === '=' || key === '-') {
      if (plans.now.kind === 'hexagons') resize(Math.round((plans.now.size + (key === '-' ? -0.02 : 0.02)) * 100) / 100);
    } else if (key === 'pageup' || key === 'pagedown') {
      if (tool === 'hoop' || !over) return;
      e.preventDefault();
      goal = null;
      place.turn += key === 'pageup' ? 0.08 : -0.08;
      rest();
    } else if (key === 'escape') {
      finish();
      hand.yaw = hand.pitch = hand.zoom = 0;
      if (plans.now.kind === 'drifts') plans.spread(hexagons(7), place.x * STEP, -place.y * STEP);
      else plans.alter(hexagons(7));
      take('hoop');
      say(INVITE);
    }
  };
  container.addEventListener('pointerdown', down, true);
  container.addEventListener('pointermove', move, true);
  container.addEventListener('pointerup', up, true);
  container.addEventListener('pointercancel', up, true);
  container.addEventListener('wheel', wheel, { passive: false });
  container.addEventListener('keydown', keys, true);

  const plant = ([x, y]: Place) => {
    const done = plans.paint(x, y);
    if (!done || plans.now.kind === 'drifts') return;
    const clash = done.first ? null : clashOf(plans.now, ...done.cell);
    if (clash) {
      if (tool !== 'rod') shown = calm ? 1 : 0;
      tool = 'rod';
      goal = null;
      const [[ax, ay], [bx, by]] = clash;
      Object.assign(place, { x: ax, y: ay, turn: Math.atan2(by - ay, bx - ax) });
      rest();
      settle();
    }
    say(done.first ? RESTORED : painted(done.color, !!clash));
  };

  // ---- the eye
  const aim = new THREE.Vector3();
  const resting = (): Pose => {
    const tall = size.w / size.h < 0.8;
    const wide = Math.min(1, size.w / size.h / 1.45);
    return tall
      ? { x: follow.x, y: follow.y, high: 0, away: 49 / size.w * size.h * 0.79, pitch: 0.37, lift: 0.045, yaw: 0, fov: 68 }
      : { x: follow.x, y: follow.y, high: 0, away: 55 / wide, pitch: 0.405, lift: 0.155, yaw: 0, fov: 55 };
  };
  const poses = (): [number, Pose][] => {
    const still = resting();
    const tall = size.w / size.h < 0.8;
    const k = tall ? 1.15 : 1;
    // A tall picture has to stand further off to show the whole of the rod, the spindle and the hoop
    const off = (wide: number, narrow: number) => still.away * (tall ? narrow : wide);
    // Close over red flowers, with pink ones beyond
    const low = { x: 0.74, y: -1.56, high: 0.66, away: 2.5, pitch: 0.20, lift: 0.07, yaw: 0.34, fov: 50 };
    return [
      [0, low],
      [TIMES.rule, { ...low, x: 0.68, y: -1.50, yaw: 0.20, away: 3.4, pitch: 0.25 }],
      [TIMES.rod - 0.6, { ...still, x: PIVOT.x, y: PIVOT.y, away: off(0.80, 1.06), pitch: tall ? 0.48 : 0.43, lift: tall ? 0.14 : 0.17 }],
      [TIMES.spindle, { ...still, x: PIVOT.x, y: PIVOT.y, away: off(0.86, 1.06), pitch: tall ? 0.48 : 0.43, lift: tall ? 0.14 : 0.17, yaw: 0.12 }],
      [TIMES.seven - 0.6, { ...still, x: 1.1, y: -1.1, away: off(0.92, 1.10), pitch: tall ? 0.48 : 0.43, lift: tall ? 0.14 : 0.17, yaw: 0.05 }],
      [TIMES.seven + 3.6, { ...still, x: still.x, y: still.y, away: still.away * 1.28, pitch: 0.43 * k, yaw: -0.05 }],
      [TIMES.hoop, { ...still, away: still.away * 1.05, yaw: -0.05 }],
      [TIMES.hoop + 2.5, { ...still, away: off(0.80, 1.02), pitch: 0.33 * k, lift: 0.12, yaw: 0.10 }],
      [TIMES.state, { ...still, away: off(0.86, 1.02), pitch: 0.36 * k, lift: 0.14 }],
      [TIMES.state + 4, still],
    ];
  };
  let shift = calm ? 1 : 0;
  let last: Pose | null = null;
  const look = (dt: number) => {
    let pose = resting();
    if (!over) {
      const list = poses();
      const i = list.findIndex(([at]) => at > clock);
      pose = i < 0 ? list[list.length - 1][1] : i === 0 ? list[0][1] : between(list[i - 1][1], list[i][1], (clock - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
      last = pose;
    } else if (last && shift < 1) {
      shift = Math.min(1, shift + dt / 2.2);
      pose = between(last, pose, shift);
    }
    const ease = calm ? 1 : 1 - Math.exp(-dt * 6);
    for (const key of ['yaw', 'pitch', 'zoom'] as const) turn[key] += (hand[key] - turn[key]) * ease;
    const sway = calm || !over ? 0 : 0.03 * Math.sin(clock * 0.09);
    const yaw = pose.yaw + turn.yaw + sway;
    const pitch = clamp(pose.pitch + turn.pitch, [0.1, 1.35]);
    const away = pose.away * Math.exp(turn.zoom);
    aim.set(pose.x * STEP, pose.high, -pose.y * STEP);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(away).add(aim);
    camera.fov = pose.fov;
    camera.lookAt(aim);
    camera.rotateX(pose.lift);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  };

  // ---- which beds are in sight, and how finely their plants are drawn
  const frustum = new THREE.Frustum();
  const both = new THREE.Matrix4();
  const ball = new THREE.Sphere();
  const [bedX, bedZ] = [BED[0] * SPACING[0], BED[1] * SPACING[1]];
  const lay = () => {
    frustum.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const eye = camera.position;
    for (const bed of beds) bed.count = 0;
    const [i0, j0] = [Math.floor(eye.x / bedX), Math.floor(eye.z / bedZ)];
    const n = Math.ceil(REACH / bedZ) + 1;
    for (let j = j0 - n; j <= j0 + n; j++) {
      for (let i = i0 - n; i <= i0 + n; i++) {
        ball.center.set((i + 0.5) * bedX, 0.4, (j + 0.5) * bedZ);
        ball.radius = 6.4;
        const far = ball.center.distanceTo(eye);
        if (far - 6.4 > REACH * 1.1 || !frustum.intersectsSphere(ball)) continue;
        // Where two kinds of plants meet, a bed is drawn with both, and each plant belongs to one of them
        beds.forEach((bed, kind) => {
          if (far + 6.4 < (kind ? KINDS[kind - 1] * 0.9 : 0) || (kind < 3 && far - 6.4 > KINDS[kind] * 1.12) || bed.count >= BEDS[kind]) return;
          bed.at.setXY(bed.count++, i, j);
        });
      }
    }
    for (const bed of beds) {
      bed.shape.instanceCount = bed.count;
      bed.mesh.visible = bed.count > 0;
      bed.at.clearUpdateRanges();
      bed.at.addUpdateRange(0, bed.count * 2);
      bed.at.needsUpdate = true;
    }
  };

  // ---- hoop, rods and lanterns
  const pose = new THREE.Object3D();
  const UP = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  const heats = new Float32Array(RODS.length);
  const tints = Array.from({ length: 7 }, () => new THREE.Vector3(1, 1, 1));
  const shownColor = new THREE.Vector3();
  const found = new Set<number>();
  const arrange = (dt: number) => {
    const planting = plans.busy(place.x * STEP, -place.y * STEP, STEP * 2.6);
    const grown = smooth(shown);
    const high = OVER + (goal?.leap ?? 1) * 9 * Math.sin(Math.PI * smooth(leap)) + (1 - grown) * 2.5;
    const quick = calm ? 1 : 1 - Math.exp(-dt * 14);

    // The hoop, and every stretch of it that breaks the rule
    found.clear();
    let faults = 0;
    mine = tool === 'hoop' && !planting ? colorAt(plans.now, place.x, place.y) : -1;
    if (mine >= 0) {
      for (const s of underHoop(plans.now, place.x, place.y)) {
        found.add(s.color);
        if (s.color === mine && faults < MOST_ARCS) arcs.value[faults++].set(s.from, s.to);
      }
    }
    arcCount.value = faults;
    pointed = faults ? (arcs.value[0].x + arcs.value[0].y) / 2 : spun;
    let all = posts();
    // From the center to the middle of each such stretch goes a rod with both ends on one color
    if (faults) all = [all[0], ...arcs.value.slice(0, Math.min(faults, 6)).map(({ x: from, y: to }): Place => [place.x + Math.cos((from + to) / 2), place.y + Math.sin((from + to) / 2)])];
    const colors = all.map(([x, y]) => colorAt(plans.now, x, y));
    hoop.visible = tool === 'hoop' && grown > 0.01;
    hoop.position.set(place.x * STEP, high, -place.y * STEP);
    hoop.scale.set(grown || 1e-3, 1, grown || 1e-3);
    const strength = tool === 'hoop' ? smooth(shown * 1.5 - 0.5) : 0;
    shared.uHoop.value.set(place.x * STEP, -place.y * STEP, strength);
    for (let c = 0; c < 7; c++) quiet[c] += ((c === mine ? 1 : 0) - quiet[c]) * (calm ? 1 : 1 - Math.exp(-dt * 7));

    // The rods: all eleven of the spindle, or the one that is exactly as long as the hoop is wide from its center
    const pairs = tool === 'spindle' ? RODS : all.slice(1).map((_, i) => [0, i + 1]);
    const broken = new Set(planting ? [] : tool === 'spindle' ? faultyRods(plans.now, all) : tool === 'hoop' ? [...Array(Math.min(faults, 6)).keys()] : colors[0] === colors[1] ? [0] : []);
    for (let i = 0; i < RODS.length; i++) {
      const pair = pairs[i];
      if (pair) {
        const [[ax, ay], [bx, by]] = [all[pair[0]], all[pair[1]]];
        way.set(bx - ax, 0, ay - by).normalize();
        pose.position.set(ax * STEP, high, -ay * STEP);
        pose.quaternion.setFromUnitVectors(UP, way);
        const hot = broken.has(i) ? 1 : 0;
        heats[i] += (hot - heats[i]) * quick;
        const thick = ((tool === 'hoop' ? 0.6 : 1.1) + (tool === 'hoop' ? 2.0 : 1.5) * heats[i]) * grown || 1e-4;
        pose.scale.set(thick, STEP, thick);
      } else { pose.scale.setScalar(1e-4); heats[i] = 0; }
      pose.updateMatrix();
      rods.setMatrixAt(i, pose.matrix);
      rods.geometry.getAttribute('aHeat').setX(i, heats[i]);
    }
    pose.quaternion.identity();
    for (let i = 0; i < 7; i++) {
      const post = all[i];
      const big = post && (tool !== 'hoop' || i === 0 || faults) ? grown : 0;
      const [x, y] = post ?? [0, 0];
      pose.position.set(x * STEP, high, -y * STEP);
      pose.scale.setScalar(0.80 * big || 1e-4);
      pose.updateMatrix();
      lanterns.setMatrixAt(i, pose.matrix);
      if (post && !planting) tints[i].lerp(shownColor.fromArray(COLORS[colors[i]]), quick);
      lanterns.geometry.getAttribute('aTint').setXYZ(i, tints[i].x, tints[i].y, tints[i].z);
      pose.position.y = 0;
      pose.scale.set(big || 1e-4, high * big || 1e-4, big || 1e-4);
      pose.updateMatrix();
      stakes.setMatrixAt(i, pose.matrix);
    }
    for (const mesh of [rods, lanterns, stakes]) mesh.instanceMatrix.needsUpdate = true;
    rods.geometry.getAttribute('aHeat').needsUpdate = true;
    lanterns.geometry.getAttribute('aTint').needsUpdate = true;
    if (over) {
      if (planting) panel.read(PLANTING, '');
      else panel.read(...underTool(tool, colors, tool === 'hoop' ? faults : broken.size));
      panel.under(tool === 'hoop' && !planting ? found : null, plans.now.count);
    }
  };

  // ---- the opening
  let sown = calm;
  const perform = () => {
    const t = clock;
    if (t < TIMES.spindle - 0.5) {
      tool = 'rod';
      shown = smooth((t - TIMES.rod + 1) / 1.2) * (1 - smooth((t - TIMES.spindle + 1.1) / 0.6));
      // Round over the other colors, and to rest where the far end comes to red
      Object.assign(place, PIVOT, { turn: mix(1.0, 5.75, smooth((t - TIMES.rod) / 5.0)) });
    } else if (t < TIMES.seven) {
      tool = 'spindle';
      const s = t - TIMES.spindle;
      shown = smooth((s + 0.5) / 1.0) * (1 - smooth((s - 6.7) / 0.7));
      const i = clamp(CARRIED.findIndex(([at]) => at > s), [1, CARRIED.length - 1]);
      const [a, b] = [CARRIED[i - 1], CARRIED[i]];
      const k = smooth((s - a[0]) / (b[0] - a[0]));
      // A tall picture has less room to the sides
      const wide = size.w / size.h < 0.8 ? 0.3 : 1;
      Object.assign(place, { x: 1.05 + wide * (mix(a[1], b[1], k) - 1.05), y: mix(a[2], b[2], k), turn: mix(a[3], b[3], k) });
      leap = Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.3 ? clamp((s - a[0]) / (b[0] - a[0]), [0, 1]) * 1 : 0;
      if (leap >= 1) leap = 0;
    } else {
      if (!sown) {
        sown = true;
        leap = 0;
        plans.spread(hexagons(7), follow.x * STEP, -follow.y * STEP);
        tool = 'hoop';
        Object.assign(place, { x: follow.x, y: follow.y });
        rest();
      }
      shown = smooth((t - TIMES.seven - 2.2) / 2.2);
    }
  };

  stage.run((dt, time) => {
    clock = time;
    shared.uTime.value = calm ? 47 : time;
    shared.uRows.value = stage.rows;
    if (!over && clock >= TIMES.over) { over = true; rest(); panel.show(); settle(); }
    plans.step(dt, calm);
    spun = calm ? 2.55 : clock * 0.22 + 1.9;
    if (!over) perform();
    else shown = Math.min(1, shown + dt / 0.9);

    // The hoop flies by itself, fast while the words are about it, and slowly when nobody has touched it for a while
    rested += dt;
    if (!calm && tool === 'hoop' && sown && !held && !goal) {
      const wish = !over ? (clock < TIMES.hoop - 1 ? 0 : 0.52) : rested > 9 ? 0.06 : 0;
      speed += (wish - speed) * (1 - Math.exp(-dt * 1.4));
      along += speed * dt;
      const [x, y] = flight(along);
      const home = over ? 0 : smooth((clock - TIMES.state + 1) / 4.5);
      [place.x, place.y] = [mix(base[0] + x, REST[0], home), mix(base[1] + y, REST[1], home)];
      if (home === 1) { rest(); rested = 0; }
    } else if (!calm && over && tool === 'rod' && rested > 9 && !held) place.turn += dt * 0.12;
    else if (!calm && over && tool === 'spindle' && rested > 9 && !held && !goal) throwIt();
    if (goal) {
      leap = Math.min(1, leap + dt / 1.1);
      const k = 1 - Math.exp(-dt * 5.5);
      for (const key of ['x', 'y', 'turn'] as const) place[key] += (goal[key] - place[key]) * k;
      if (leap >= 1) { Object.assign(place, { x: goal.x, y: goal.y, turn: goal.turn }); goal = null; leap = 0; rest(); }
    }
    const far = Math.hypot(place.x, place.y);
    if (far > ROAM) { place.x *= ROAM / far; place.y *= ROAM / far; }
    // The eye goes after the tool, but not while it is held, or it would run away from the hand
    if (!held) {
      const k = calm ? 1 : 1 - Math.exp(-dt * (over ? 1.1 : sown ? 4 : 0));
      const [x, y] = middleOf();
      follow.x += (x - follow.x) * k;
      follow.y += (y - follow.y) * k;
    }
    shared.uShown.value.set(follow.x * STEP, -follow.y * STEP);
    look(dt);
    lay();
    arrange(dt);
    if (!calm) sails.rotation.z = -clock * 0.45;

    // ---- words in the picture, and the place to take hold of
    const all = posts();
    const [x, y] = [(all[0][0] + all[1][0]) / 2, (all[0][1] + all[1][1]) / 2];
    const s = seenAt(x, y);
    panel.mark(ONE_STEP, s.x, s.y, tool === 'spindle' || !s.ahead || s.y < size.h * 0.3 ? 0 : tool === 'hoop' && !over ? 0 : smooth(shown * 2 - 1));
    const g = seenAt(...middleOf());
    panel.grip(g.x, g.y, over && g.ahead);
  });

  return {
    drag(dx, dy, at) {
      if (!over) finish();
      rested = 0;
      if (at && held) {
        const on = groundAt(at.x, Math.max(at.y, size.h * 0.3), OVER);
        if (!on) return;
        if (held === 'middle') [place.x, place.y] = [on[0] + grabbed.x, on[1] + grabbed.y];
        else place.turn = Math.atan2(on[1] - place.y, on[0] - place.x) + grabbed.x;
        return;
      }
      if (at || byKey === 'look') {
        hand.yaw -= dx * 0.0035;
        hand.pitch = clamp(hand.pitch + dy * 0.003, [-0.2, 0.75]);
        return;
      }
      goal = null;
      const [c, s] = [Math.cos(turn.yaw), Math.sin(turn.yaw)];
      const [a, b] = [-dx * 0.0016, dy * 0.0024];
      // The view looks along (−sin yaw, cos yaw) in the plane
      place.x += c * a - s * b;
      place.y += s * a + c * b;
      rest();
    },
    tap(x, y) {
      // Fingers lifted from a pinch are no tap
      if (performance.now() - pinched < 400) return;
      finish();
      rested = 0;
      if (byKey !== 'none') {
        if (plans.now.kind === 'drifts') { throwIt(); say(ABOUT_TOOL.spindle); } else plant(middleOf());
        return;
      }
      const on = groundAt(x, y, 0.5);
      if (!on) { say(INVITE); return; }
      if (plans.now.kind === 'hexagons') { plant(on); return; }
      goal = { x: on[0], y: on[1], turn: place.turn + 1.2 + Math.random() * 2, leap: 1 };
      if (calm) { Object.assign(place, { x: goal.x, y: goal.y, turn: goal.turn }); goal = null; }
      say(ABOUT_TOOL[tool]);
    },
    dispose() {
      container.removeEventListener('pointerdown', down, true);
      container.removeEventListener('pointermove', move, true);
      container.removeEventListener('pointerup', up, true);
      container.removeEventListener('pointercancel', up, true);
      container.removeEventListener('wheel', wheel);
      container.removeEventListener('keydown', keys, true);
      panel.dispose();
      plans.dispose();
      stage.dispose();
    },
  };
}
