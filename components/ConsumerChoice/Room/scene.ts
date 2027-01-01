import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { demandCurve, linspace } from '@/lib/consumer-choice/paths';
import { bestPlace, levelAt, placeOnLevel, TASTES, terraceAt, type Taste } from '@/lib/consumer-choice/terraces';
import { crossBanks, flanks, fromRoom, groundAt, lineShape, rise, shoots, terraceShape, toRoom, wood } from './land';
import { createPanel, LIMITS } from './panel';
import {
  AIR_FRAGMENT, AIR_VERTEX, CROSS_FRAGMENT, CROSS_VERTEX, FLANK_FRAGMENT, FLANK_VERTEX, GLOW_FRAGMENT, GLOW_VERTEX, LINE_FRAGMENT, LINE_VERTEX,
  SHOOT_FRAGMENT, SHOOT_VERTEX, SOLID_FRAGMENT, SOLID_VERTEX, TERRACE_FRAGMENT, TERRACE_VERTEX, TREE_FRAGMENT, TREE_VERTEX,
} from './shaders';
import { birdShape, flagShape, hutShape, palmShape, plankShape, postShape, stoneShape, walkerShape } from './solids';
import { aboutTaste, ANY, axisOf, basket, BEST, CHANGING, compare, costs, INVITE, prices, RANK, TIMES } from './words';

const START = { px: 3, income: 60 };
/** How the price of coffee moves in the opening: seconds since it began, and dollars */
const SWING: [number, number][] = [[0, 3], [1.6, 2.5], [2.2, 2.5], [4.9, 6], [5.5, 6], [7.2, 3]];
/** Prices at which a light is left where the best basket was */
const LEFT = [2.5, 3, 3.5, 4, 5, 6];
const POSTS = 14;
/** The path lies this much above the edge it touches */
const ABOVE = 0.09;
const BIRDS = 7;
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, glow: 0, samples: 4,
    bloom: { strength: 0.26, radius: 0.5, threshold: 1.1 },
    sharpness: { max: small ? 2 : 1.6, min: 0.8 },
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  camera.near = 0.15;
  camera.far = 260;

  // ---- what the buyer has, as the visitor has set it and as it is drawn
  let taste: Taste = 'books';
  const wish = { px: START.px, pz: 3, income: START.income, bend: 0 };
  const has = { ...wish };
  let best = bestPlace(has.bend, has);

  // ---- materials
  const shared = {
    uTime: { value: 0 }, uPixel: { value: 0.001 }, uDay: { value: calm ? 1 : 0 }, uClear: { value: 36 }, uSun: { value: new THREE.Vector3() },
    uBend: { value: 0 }, uBest: { value: best.level },
    uMist: { value: -3.2 }, uGlass: { value: 1 }, uPath: { value: new THREE.Vector2(rise(best.level) + ABOVE, 0) },
    uCost: { value: new THREE.Vector3() }, uGold: { value: new THREE.Vector4() }, uShown: { value: 0 },
  };
  const stuff = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, ...more, uniforms: { ...shared, ...more.uniforms } });
  const add = (shape: THREE.BufferGeometry, material: THREE.ShaderMaterial, order = 0) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };

  const lift = { value: 0 };
  const sky = { uTall: { value: 7 }, uRise: { value: 0.06 } };
  const unproject = { value: new THREE.Matrix4() };
  const screen = new THREE.BufferGeometry();
  screen.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  add(screen, stuff(AIR_VERTEX, AIR_FRAGMENT, { depthWrite: false, uniforms: { uUnproject: unproject, uLift: lift, ...sky } }), 3);

  const terrace = terraceShape(small ? 300 : 460);
  add(terrace.shape, stuff(TERRACE_VERTEX, TERRACE_FRAGMENT));
  const cross = crossBanks();
  add(cross.shape, stuff(CROSS_VERTEX, CROSS_FRAGMENT));
  add(flanks(), stuff(FLANK_VERTEX, FLANK_FRAGMENT), 2);
  add(wood(small ? 5500 : 9000), stuff(TREE_VERTEX, TREE_FRAGMENT, { alphaToCoverage: true }), 1);
  const near = { value: 1 };
  const OPEN: [number, number] = [12.2, 9.8];
  const rice = add(shoots(small ? 9000 : 15000, OPEN, 6.5), stuff(SHOOT_VERTEX, SHOOT_FRAGMENT, { uniforms: { uNear: near } }));

  const ends = { value: new THREE.Vector4() };
  const view = { value: new THREE.Vector2(1, 1) };
  const seenLine = { value: 0 };
  const lineOf = (raised: number, seen: { value: number }, width: number) =>
    add(lineShape(raised ? 200 : 900), stuff(LINE_VERTEX, LINE_FRAGMENT, { transparent: true, depthWrite: false, uniforms: { uEnds: ends, uView: view, uSeen: seen, uWide: { value: width }, uRaised: { value: raised } } }), 5);
  // The budget line is a level path, so that it looks as straight as it is, and its exact footprint lies on the ground below
  const line = lineOf(1, seenLine, small ? 5 : 7);
  const print = lineOf(0, { value: 0.22 }, small ? 2.6 : 3.4);

  const solid = (shape: THREE.BufferGeometry, count: number, moves = 0) => {
    const mesh = new THREE.InstancedMesh(shape, stuff(SOLID_VERTEX, SOLID_FRAGMENT, { uniforms: { uMoves: { value: moves } } }), count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const TALL = small ? 2 : 1.5; // the walker, who has to be seen on a small screen too
  const pose = new THREE.Object3D();
  const put = (mesh: THREE.InstancedMesh, i: number, x: number, z: number, high: number, scale: number, turn = 0) => {
    toRoom(x, z, high, pose.position);
    pose.rotation.set(0, turn, 0);
    pose.scale.setScalar(scale);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
  // Huts and palms stand on the banks: a level, how far across the hill, and a turn
  const HUTS: [number, number, number][] = [[7.0, 6.0, -0.5], [13.2, -9.0, 0.5], [15.0, 9.0, -0.4]];
  const PALMS: [number, number, number][] = [[7.0, 7.9, 2.6], [5.6, 4.0, 2.0], [7.0, 7.2, 3.1], [13.2, -10.9, 2.6], [13.2, -7.4, 3.0], [13.2, -11.6, 2.1], [15.0, 11.0, 2.8], [15.0, 7.4, 2.2], [4.1, -4.9, 2.5], [4.1, -5.7, 1.9], [14.8, -1.5, 2.7], [14.8, -2.4, 2.1]];
  const huts = solid(hutShape(), HUTS.length);
  const palms = [0, 1, 2].map((seed) => solid(palmShape(seed), PALMS.length / 3));
  const flags = solid(flagShape(), 2, 1);
  const planks = solid(plankShape(), POSTS);
  const posts = solid(postShape(), POSTS);
  const walker = solid(walkerShape(), 1);
  const birds = solid(birdShape(), BIRDS, 2);
  const stones = solid(stoneShape(), 12);

  const LIGHTS = LEFT.length + 3;
  const glowShape = new THREE.BufferGeometry();
  const glowAt = new THREE.BufferAttribute(new Float32Array(LIGHTS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const glowHow = new THREE.BufferAttribute(new Float32Array(LIGHTS * 2), 2).setUsage(THREE.DynamicDrawUsage);
  glowShape.setAttribute('position', glowAt);
  glowShape.setAttribute('aGlow', glowHow);
  const rows = { value: 900 };
  const glows = new THREE.Points(glowShape, stuff(GLOW_VERTEX, GLOW_FRAGMENT, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uRows: rows } }));
  glows.frustumCulled = false;
  glows.renderOrder = 6;
  scene.add(glows);

  // ---- the state of the show
  let clock = 0;
  let over = calm;
  let gold = calm ? 1 : 0;
  let goldFor = 0;
  let settled = calm ? 1 : 0;
  let sunTo = calm ? 1 : 0;
  let picked: { cups: number; other: number } | null = null;
  let taps = 0;
  /** What is to be said about a new taste once the hill has settled */
  let news = '';
  const hand = { yaw: 0, pitch: 0 };
  const turn = { yaw: 0, pitch: 0 };
  const marked = new Set<number>();
  const stride = () => TASTES[taste].stride;

  const finish = () => {
    if (over) return;
    over = true;
    panel.show();
  };
  const settle = () => { panel.set(Math.round(wish.px * 100) / 100, wish.income, taste); };
  const change = (to: Partial<typeof wish>) => {
    finish();
    Object.assign(wish, to);
    wish.px = clamp(wish.px, LIMITS.px);
    wish.pz = clamp(wish.pz, LIMITS.pz);
    wish.income = clamp(wish.income, LIMITS.income);
    marked.clear();
    news = '';
    settle();
  };
  const panel = createPanel(container, small, {
    price: (px) => { change({ px }); say(TURNED); },
    money: (income) => { change({ income }); say(MOVED); },
    taste: (to) => {
      if (to === taste) { finish(); say(aboutTaste(to)); return; }
      taste = to;
      picked = null;
      change({ bend: TASTES[to].bend, pz: TASTES[to].py / TASTES[to].stride });
      news = aboutTaste(to);
    },
  });
  settle();
  if (calm) panel.show();

  // ---- places on the screen and on the ground
  const p = new THREE.Vector3();
  const seenAt = (x: number, z: number, high: number) => {
    toRoom(x, z, high, p).project(camera);
    return { x: (p.x + 1) * 0.5 * size.w, y: (1 - p.y) * 0.5 * size.h, ahead: p.z < 1 };
  };
  const ground = (x: number, z: number) => groundAt(has.bend, best.level, x, z);
  const ray = new THREE.Raycaster();
  /** The basket under a place on the screen */
  const basketAt = (x: number, y: number): [number, number] | null => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    for (let t = 4; t < 110; t += 0.05) {
      p.copy(o).addScaledVector(d, t);
      const [a, b] = fromRoom(p);
      if (a < -0.6 || b < -0.6) { if (p.y < -6) return null; continue; }
      if (p.y <= ground(Math.max(0, a), Math.max(0, b))) return [Math.max(0, a), Math.max(0, b)];
    }
    return null;
  };
  /** The basket where the path would pass under a place on the screen */
  const pathAt = (x: number, y: number): [number, number] => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    return fromRoom(p.copy(o).addScaledVector(d, d.y < -0.02 ? (shared.uPath.value.x - o.y) / d.y : 110));
  };
  /** Where along an axis a place on the screen points, at the height of the path */
  const along = (at: { x: number; y: number }, place: (s: number) => [number, number]) => {
    let found = 0;
    let least = Infinity;
    for (let s = 6; s <= 40; s += 0.1) {
      const q = seenAt(...place(s), shared.uPath.value.x);
      const d = Math.hypot(q.x - at.x, (q.y - at.y) * 0.6);
      if (q.ahead && d < least) { least = d; found = s; }
    }
    return found;
  };

  let pressed = false;
  let held: 'coffee' | 'other' | 'money' | null = null;
  const down = (e: PointerEvent) => {
    pressed = true;
    held = null;
    if (seenLine.value < 0.5) return;
    const box = container.getBoundingClientRect();
    const at = { x: e.clientX - box.left, y: e.clientY - box.top };
    const reach = e.pointerType === 'touch' ? 44 : 34;
    const far = (x: number, z: number) => { const s = seenAt(x, z, shared.uPath.value.x); return Math.hypot(s.x - at.x, s.y - at.y); };
    const [X, Z] = [has.income / has.px, has.income / has.pz];
    if (far(X, 0) < reach) held = 'coffee';
    else if (far(0, Z) < reach) held = 'other';
    else for (let t = 0.06; t < 0.95; t += 0.01) if (far(X * t, Z * (1 - t)) < reach * 0.55) { held = 'money'; break; }
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    picked = null;
    hand.yaw = hand.pitch = 0;
    say(INVITE);
  };
  container.addEventListener('pointerdown', down, true);
  container.addEventListener('keydown', keys);

  /** At equal prices the buyer who takes either drink has no single best basket: the whole line is the edge of a terrace */
  const tied = () => taste === 'tea' && Math.abs(wish.px - wish.pz) < 1e-6;
  const tell = (cups: number, other: number) => {
    finish();
    news = '';
    picked = { cups, other };
    const z = other * stride();
    const goal = bestPlace(wish.bend, wish);
    const level = levelAt(wish.bend, cups, z);
    const golden = Math.abs(terraceAt(level, goal.level).from - goal.level) < 1e-6;
    const same = Math.hypot(cups - goal.x, z - goal.z) < 0.01 && !tied();
    say(++taps % 4 === 3 ? RANK : same ? BEST : compare(level, goal.level, golden));
  };

  // ---- the eye
  const from = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const look = (t: number) => {
    const tall = size.w / size.h < 0.8;
    const high = smooth(t);
    const sway = calm ? 0 : Math.sin(clock * 0.07) * 0.035;
    // High over the foot of the hill, looking up it
    const yaw = (tall ? -0.42 : -0.19) + turn.yaw + sway;
    const pitch = (tall ? 0.86 : 0.50) + turn.pitch;
    const middle = tall ? new THREE.Vector3(0, 1.2, -14) : new THREE.Vector3(0, 1.6, -14);
    const wideEnough = tall ? 15 / (Math.tan(THREE.MathUtils.degToRad(23)) * (size.w / size.h)) : 33 * Math.max(1, 1.5 / (size.w / size.h));
    shared.uClear.value = wideEnough + 14;
    camera.fov = mix(46, tall ? 46 : 37, high);
    from.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(wideEnough).add(middle);
    aim.copy(middle);
    // Until the controls come, a tall picture sets the hill lower down
    aim.y += tall ? mix(7.5, -1, smooth(settled)) : 3.6;
    shared.uGlass.value = mix(1, tall ? 0.62 : 1, high);
    lift.value = high * ((tall ? 0.62 : 0.235) + turn.pitch * 0.9);
    // A tall picture has no room for the sun beside the words, so there it stays behind the hill
    sky.uRise.value = tall ? -0.3 : 0.055;
    shared.uMist.value = mix(-3.2, tall ? -11 : -3.2, high);
    if (high < 1) {
      const drift = clock * 0.05;
      const eye = toRoom(8.0, 13.5 - drift * 0.5, rise(10) + 0.80 + drift * 0.10);
      const at = toRoom(15.4, 9.2, rise(10) + 0.16);
      from.lerpVectors(eye, from, high);
      aim.lerpVectors(at, aim, smooth(t * 1.25));
    }
    camera.position.copy(from);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    shared.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / stage.rows;
  };

  const part = (at: number, long: number) => (over ? 1 : smooth((clock - at) / long));
  let laid = '';
  let curveFor = '';
  let curve: [number, number][] = [];
  const walk = new THREE.Vector2();
  const tail = new THREE.Vector3();
  const head = new THREE.Vector3();

  stage.run((dt, time) => {
    clock = time;
    shared.uTime.value = calm ? 7 : time;
    if (!over && clock >= TIMES.over) finish();

    // ---- prices, money and tastes
    const ease = calm ? 1 : 1 - Math.exp(-dt * 7);
    const swinging = !over && clock > TIMES.price;
    if (swinging) {
      const t = clock - TIMES.price;
      const i = Math.max(1, SWING.findIndex(([at]) => at > t));
      const [[a, u], [b, v]] = t >= SWING[SWING.length - 1][0] ? [SWING[SWING.length - 1], SWING[SWING.length - 1]] : [SWING[i - 1], SWING[i]];
      const before = has.px;
      has.px = mix(u, v, b > a ? smooth((t - a) / (b - a)) : 1);
      for (const price of LEFT) if ((price - before) * (price - has.px) <= 0) marked.add(price);
    } else {
      has.px += (wish.px - has.px) * ease;
    }
    has.pz += (wish.pz - has.pz) * ease;
    has.income += (wish.income - has.income) * ease;
    const bendBy = calm ? 2 : dt / 1.5;
    has.bend += clamp(wish.bend - has.bend, [-bendBy, bendBy]);
    for (const k of ['px', 'pz', 'income'] as const) if (Math.abs(has[k] - wish[k]) < 1e-3 && !(k === 'px' && swinging)) has[k] = wish[k];
    best = bestPlace(has.bend, has);

    const state = `${has.bend.toFixed(4)} ${best.level.toFixed(5)}`;
    if (state !== laid) {
      laid = state;
      shared.uBend.value = has.bend;
      shared.uBest.value = best.level;
      terrace.lay(best.level);
      cross.lay(has.bend, best.level);
      const stand = (level: number, across: number): [number, number, number] => {
        const t = terraceAt(level, best.level);
        const at = placeOnLevel(has.bend, t.from + 0.04, across) ?? placeOnLevel(has.bend, t.from + 0.04, across * 0.5)!;
        return [at[0], at[1], rise(t.from) + 0.06];
      };
      HUTS.forEach(([level, across, way], i) => { const [x, z, h] = stand(level, across); put(huts, i, x, z, h, 1.7, way); });
      PALMS.forEach(([level, across, tall], i) => { const [x, z, h] = stand(level, across); put(palms[i % 3], Math.floor(i / 3), x, z, h, tall, i); });
    }

    // ---- light
    const rising = part(TIMES.walk + 0.5, 6.5);
    sunTo += ((over ? 1 : rising) - sunTo) * (calm ? 1 : 1 - Math.exp(-dt * 3));
    shared.uDay.value = sunTo;
    shared.uSun.value.set(0.50, mix(-0.05, 0.115, sunTo), -1).normalize();
    const drawn = part(TIMES.purse + 0.3, 2.6);
    const shaded = part(TIMES.purse + 2.6, 2.2);
    shared.uCost.value.set(has.px / has.income, has.pz / has.income, shaded);
    const lit = over || clock > TIMES.best - 1;
    gold += ((lit ? 1 : 0) - gold) * (calm ? 1 : 1 - Math.exp(-dt * 2.2));
    goldFor = over ? 90 : lit ? goldFor + dt * 13 : 0;
    shared.uGold.value.set(gold, goldFor, best.x - best.z, 0);
    // While the words are about one terrace, it lights up
    const pointing = !over && clock > TIMES.terrace && clock < TIMES.purse - 0.7;
    if (picked) {
      const at = levelAt(has.bend, picked.cups, picked.other * stride());
      shared.uGold.value.w = terraceAt(at, best.level).from;
    } else if (pointing) shared.uGold.value.w = terraceAt(7.4, best.level).from;
    shared.uShown.value += ((picked || pointing ? 1 : 0) - shared.uShown.value) * (calm ? 1 : 1 - Math.exp(-dt * 6));

    // ---- the eye
    const k = calm ? 1 : 1 - Math.exp(-dt * 5);
    turn.yaw += (hand.yaw - turn.yaw) * k;
    turn.pitch += (hand.pitch - turn.pitch) * k;
    const up = over ? 1 : Math.min(1, Math.max(0, (clock - TIMES.rise) / 7.2));
    if (over) settled = Math.min(1, settled + dt / 1.8);
    look(up);
    near.value = smooth(1.6 - up * 3);
    rice.visible = near.value > 0.01;

    // ---- the line, its flags, and the walker
    const [X, Z] = [has.income / has.px, has.income / has.pz];
    seenLine.value = drawn > 0 ? 1 : 0;
    line.visible = drawn > 0;
    print.visible = planks.visible = posts.visible = flags.visible = line.visible;
    // Drawn from the end on the other good to the end on coffee
    ends.value.set(0, Z, X * drawn, Z * (1 - drawn));
    view.value.set(size.w, size.h);
    rows.value = stage.rows;
    const level = rise(best.level) + ABOVE;
    shared.uPath.value.set(level, drawn);
    toRoom(0, Z, level, tail);
    toRoom(X, 0, level, head);
    const way = Math.atan2(tail.z - head.z, head.x - tail.x);
    const long = head.distanceTo(tail) / POSTS;
    for (let i = 0; i < POSTS; i++) {
      const t = (i + 0.5) / POSTS;
      const there = smooth(drawn * (POSTS + 2) - i);
      pose.position.lerpVectors(tail, head, t);
      pose.rotation.set(0, way, 0);
      pose.scale.set(long * there || 1e-4, there || 1e-4, there || 1e-4);
      pose.updateMatrix();
      planks.setMatrixAt(i, pose.matrix);
      // Posts carry it down to the ground, but for the place where it lies on the edge of the terrace
      const deep = level - ground(X * t, Z * (1 - t));
      pose.position.y -= deep + 0.15;
      pose.scale.set(1.2, deep > 0.14 ? (deep + 0.11) * there || 1e-4 : 1e-4, 1.2);
      pose.updateMatrix();
      posts.setMatrixAt(i, pose.matrix);
    }
    planks.instanceMatrix.needsUpdate = posts.instanceMatrix.needsUpdate = true;
    put(flags, 0, 0, Z, level, 1.5 * smooth(drawn * 12), 0.2);
    put(flags, 1, X, 0, level, 1.5 * smooth(drawn * 12 - 11), 0.2);
    // The walker stops a little to one side, so that the place where path and edge touch is open to see
    const goal = best.x / X;
    const aside = (TALL / (long * POSTS)) * (goal < 0.12 ? 1 : -1);
    const went = part(TIMES.walk + 0.4, 5.6);
    const on = mix(0.05, goal + aside, went);
    walk.set(X * on, Z * (1 - on));
    const present = part(TIMES.walk - 0.6, 0.8);
    put(walker, 0, walk.x, walk.y, level, TALL * present, 0.1);
    toRoom(walk.x, walk.y, level, p);
    glowAt.setXYZ(0, p.x + TALL * 0.46, p.y + TALL * 0.54, p.z + 0.08);
    glowHow.setXY(0, 0.7 * present * (calm ? 1 : 0.93 + 0.07 * Math.sin(clock * 5)), 2.6);
    // A light where the path touches the best terrace
    const steady = has.bend === wish.bend && has.pz === wish.pz;
    toRoom(best.x, best.z, level + 0.06, p);
    glowAt.setXYZ(LIGHTS - 2, p.x, p.y, p.z);
    glowHow.setXY(LIGHTS - 2, steady ? 1.1 * part(TIMES.best - 0.6, 1) : 0, 2.4);
    if (steady && news) { say(news); news = ''; }
    LEFT.forEach((price, i) => {
      const there = bestPlace(has.bend, { ...has, px: price });
      toRoom(there.x, there.z, ground(there.x, there.z) + 0.12, p);
      glowAt.setXYZ(1 + i, p.x, p.y, p.z);
      const to = marked.has(price) && Math.hypot(there.x - best.x, there.z - best.z) > 0.3 ? 0.8 : 0;
      glowHow.setXY(1 + i, glowHow.getX(1 + i) + (to - glowHow.getX(1 + i)) * (calm ? 1 : 1 - Math.exp(-dt * 4)), 1.3);
    });
    if (picked) {
      const z = picked.other * stride();
      toRoom(picked.cups, z, ground(picked.cups, z) + 0.15, p);
      glowAt.setXYZ(LIGHTS - 1, p.x, p.y, p.z);
    }
    glowHow.setXY(LIGHTS - 1, picked ? 0.9 : 0, 1.5);
    glowAt.needsUpdate = glowHow.needsUpdate = true;

    // ---- egrets crossing the valley
    const gone = calm ? 12 : (clock * 0.75) % 62;
    for (let i = 0; i < BIRDS; i++) {
      const arm = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
      pose.position.set(-26 + gone - Math.abs(arm) * 0.9 + 0.2 * Math.sin(i * 5), 7.4 + 0.25 * Math.sin(clock * 0.6 + i) + gone * 0.03, -9 + arm * 0.75 - gone * 0.10);
      pose.rotation.set(0, Math.PI / 2 - 0.1, 0);
      pose.scale.setScalar(0.7);
      pose.updateMatrix();
      birds.setMatrixAt(i, pose.matrix);
    }
    birds.instanceMatrix.needsUpdate = true;

    // ---- words on the picture
    const named = part(TIMES.hill, 1.5) * smooth(up * 4 - 3);
    const s = stride();
    for (let i = 0; i < 6; i++) {
      const cups = (i + 1) * 5;
      put(stones, i, cups, -0.34, 0.02, smooth(up * 2));
      const a = seenAt(cups, -1.5, 0);
      panel.tag(`x${i}`, `${cups}`, a.x, a.y, a.x < size.w - 14 && a.y < size.h * (small ? 0.68 : 0.84) ? named * 0.9 : 0);
      const other = (i + 1) * 5;
      const on = other * s <= 31;
      put(stones, 6 + i, -0.34, other * s, 0.02, on ? smooth(up * 2) : 0);
      const b = seenAt(-1.5, other * s, 0);
      panel.tag(`z${i}`, `${other}`, b.x, b.y, on && b.x > 14 && b.y < size.h * (small ? 0.68 : 0.84) ? named * 0.9 : 0);
    }
    const a = small ? seenAt(7.6, -4.4, 0) : seenAt(17.5, -3.4, -0.5);
    const b = seenAt(-3.0, 17, -0.5);
    panel.tag('coffee', small ? 'coffee' : 'more coffee', clamp(a.x, [60, size.w - (small ? 34 : 60)]), a.y, a.y < size.h * 0.84 ? named : 0, 'name');
    panel.tag('other', small ? axisOf(taste) : `more ${axisOf(taste)}`, b.x, b.y, b.y < size.h * 0.9 ? named : 0, 'name');
    const top = seenAt(best.x, best.z, level);
    const shownBest = steady ? part(TIMES.best, 1) : 0;
    const words = tied() ? ANY : basket(taste, best.x, best.z / s);
    panel.tag('best', words, clamp(top.x, [small ? 90 : 130, size.w - (small ? 90 : 130)]), top.y + (small ? 26 : 34), shownBest * (picked && (small || Math.hypot(picked.cups - best.x, picked.other * s - best.z) < 3) ? 0 : 1), 'plate');
    if (picked) {
      const z = picked.other * s;
      const q = seenAt(picked.cups, z, ground(picked.cups, z));
      panel.tag('picked', basket(taste, picked.cups, picked.other), clamp(q.x, [small ? 90 : 120, size.w - (small ? 90 : 120)]), q.y + (Math.hypot(picked.cups - best.x, z - best.z) < 0.01 ? 34 : -26), 1, 'plate');
    } else panel.tag('picked', '', 0, 0, 0, 'plate');

    if (picked) panel.read(basket(taste, picked.cups, picked.other), costs(wish.px * picked.cups + wish.pz * picked.other * s, wish.income));
    else if (!steady) panel.read(CHANGING, prices(taste, wish.px, wish.pz * s, wish.income));
    else panel.read(`Best: ${words}`, prices(taste, has.px, has.pz * s, has.income));
    const key = `${taste} ${wish.pz} ${wish.income}`;
    if (over && steady && key !== curveFor) {
      curveFor = key;
      curve = demandCurve(TASTES[taste].pref, { px: 1, py: wish.pz * s, income: wish.income }, linspace(LIMITS.px[0], LIMITS.px[1], 80));
    }
    const spots = LEFT.filter((price) => marked.has(price)).map((price): [number, number] => [price, bestPlace(has.bend, { ...has, px: price }).x]);
    panel.chart(over ? curve : null, spots, best.x, has.px, part(TIMES.price, 0.8) > 0.02 ? 1 : 0, steady);
  });

  return {
    drag(dx, dy, at) {
      picked = null;
      if (!at) {
        // The arrow keys: left and right for the price of coffee, up and down for the money
        if (dx) { change({ px: Math.round((wish.px + Math.sign(dx) * 0.25) * 4) / 4 }); say(TURNED); }
        if (dy) { change({ income: wish.income + Math.sign(dy) * 2 }); say(MOVED); }
        return;
      }
      if (held === 'coffee') {
        change({ px: Math.round((wish.income / along(at, (s) => [s, 0])) * 20) / 20 });
        has.px = wish.px;
      } else if (held === 'other') {
        const s = stride();
        change({ pz: Math.round((wish.income / along(at, (v) => [0, v])) * s * 20) / 20 / s });
        has.pz = wish.pz;
      } else if (held === 'money') {
        const on = pathAt(at.x, at.y);
        change({ income: Math.round(wish.px * on[0] + wish.pz * on[1]) });
      } else {
        hand.yaw = clamp(hand.yaw - dx * 0.0032, [-0.5, 0.5]);
        hand.pitch = clamp(hand.pitch + dy * 0.0024, [-0.20, 0.45]);
      }
    },
    tap(x, y) {
      if (!pressed) {
        // From the keyboard: one basket after another, the best one first
        const s = stride();
        const tour: [number, number][] = [[best.x, best.z / s], [6, 6 / s], [14, 14 / s], [18, 4 / s], [4, 12 / s]];
        const [a, b] = tour[taps % tour.length];
        if (taps % tour.length) tell(Math.round(a), Math.round(b));
        else tell(a, b);
        return;
      }
      pressed = false;
      const on = basketAt(x, y);
      if (!on) { picked = null; finish(); say(INVITE); return; }
      tell(Math.round(on[0]), Math.round(on[1] / stride()));
    },
    dispose() {
      container.removeEventListener('pointerdown', down, true);
      container.removeEventListener('keydown', keys);
      panel.dispose();
      stage.dispose();
    },
  };
}

const TURNED = 'A new price for coffee swings the path about its other end. The golden terrace is the highest it can reach now.';
const MOVED = 'More or less money moves the whole path across the hill without turning it.';
