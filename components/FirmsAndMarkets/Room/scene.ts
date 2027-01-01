import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { cartelCheat, cournotEquilibrium, firmProfit, marketPrice } from '@/lib/firms-and-markets/oligopoly';
import {
  basinLevel, bestAnswer, crowd, duel, goldenBalls, jetHeight, MOST_SPRINGS, nextAnswer, overflow, priceAtLevel, profitOf, SPRING_MARKET, sum, totalAtLevel,
} from '@/lib/firms-and-markets/springs';
import { rainbowAngle, waterIndex } from '@/lib/waves/dispersion';
import { COSTS, createPanel } from './panel';
import {
  BALUSTER, balusters, cards, carried, clipped, costRing, floatShape, flowers, GAUGE, gauge, head, land, leaves, masonry, piers, PLAN, pointer, RUNNING, SPRINGS, stream, STRETCH,
  STUFF, town, trunks, turned, URN, woods,
} from './place';
import {
  FLOWER_FRAGMENT, FLOWER_VERTEX, HEDGE_FRAGMENT, LAND_FRAGMENT, LAND_VERTEX, LEAF_FRAGMENT, LEAF_VERTEX, SKY_FRAGMENT, SKY_VERTEX, STONE_FRAGMENT, STONE_VERTEX, TOWN_FRAGMENT,
  WOOD_FRAGMENT, WOOD_VERTEX,
} from './shaders';
import {
  BALL_FRAGMENT, BALL_VERTEX, BASIN_FRAGMENT, BASIN_VERTEX, DROP_FRAGMENT, DROP_VERTEX, FLAT_VERTEX, JET_FRAGMENT, JET_VERTEX, RIPPLE_FRAGMENT, SPRAY_FRAGMENT, STAIR_FRAGMENT, STAIR_VERTEX,
  STREAM_FRAGMENT,   VEIL_FRAGMENT, VEIL_VERTEX,
} from './waterShaders';
import { grainOf, sprays } from './textures';
import { aboutSpring, agreed, ALONE, ANSWERING, dearer, each, GAUGE_WORDS, INVITE, INVITE_TOUCH, kept, market, plate, price, settled, SETTLING, STAIR_WORDS, tempted, TIMES } from './words';

const REST = 12;
/** The sun stands behind the eye and to its left, so that the bow falls on the right, where the spray is */
const SUN = new THREE.Vector3(-0.80, 0.50, 0.50).normalize();
/** What the only owner tries in the opening: seconds, and barrels a day */
const TRIES: [number, number][] = [[0, 8], [TIMES.own + 1.2, 8], [TIMES.own + 4.2, 22], [TIMES.gold - 0.8, 22], [TIMES.gold + 2.2, 56], [TIMES.gold + 3.0, 56], [TIMES.gold + 5.0, 40]];
const MOST = 66;
const GREEN = 'rgb(150 236 200)';
const GILT = 'rgb(255 222 150)';
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const stage = createStage(container, {
    calm, glow: 0, samples: 4,
    bloom: { strength: 0.16, radius: 0.5, threshold: 1.5 },
    sharpness: { max: small ? 2 : 1.5, min: 0.75 },
  });
  if (!stage) return null;
  const { scene, camera, renderer, size } = stage;
  camera.near = 0.3;
  camera.far = 1200;

  // ---- pictures that other pictures are made from
  const grain = grainOf();
  const spray = sprays();
  const half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
  const POND = small ? 384 : 512;
  let ponds = [0, 1].map(() => new THREE.WebGLRenderTarget(POND, POND, half));
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const shade = new THREE.WebGLRenderTarget(small ? 1536 : 2048, small ? 1536 : 2048, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });

  const bows = [650, 535, 450].map((nm) => THREE.MathUtils.radToDeg(rainbowAngle(waterIndex(nm), 1)));
  const jets = Array.from({ length: MOST_SPRINGS }, (_, i) => new THREE.Vector3(SPRINGS[i][0], SPRINGS[i][1], 0));
  const shared = {
    uTime: { value: 0 }, uPass: { value: 0 }, uDay: { value: calm ? 1 : 0 }, uLevel: { value: 0 }, uSun: { value: SUN }, uPixel: { value: 0.001 }, uRows: { value: 1 },
    uShadeView: { value: new THREE.Matrix4() }, uShade: { value: shade.texture }, uNoise: { value: grain }, uUnproject: { value: new THREE.Matrix4() },
    uJet: { value: jets }, uCount: { value: 0 }, uRuns: { value: 0 }, uFoot: { value: 0 }, uSpray: { value: new THREE.Vector2() },
    uPond: { value: ponds[0].texture }, uMirror: { value: mirror.texture }, uView: { value: new THREE.Vector2() }, uStep: { value: new THREE.Vector2(1 / POND, 1 / POND) },
    uBow: { value: new THREE.Vector4(...bows, THREE.MathUtils.radToDeg(rainbowAngle(waterIndex(560), 2))) }, uLeaves: { value: spray }, uBeat: { value: 0 },
  };
  const stuff = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, ...more, uniforms: shared });
  const add = <T extends THREE.Mesh>(mesh: T, order = 0) => {
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  const many = (shape: THREE.BufferGeometry, material: THREE.ShaderMaterial, count: number, order = 0) => add(new THREE.InstancedMesh(shape, material, count), order);
  const pose = new THREE.Object3D();
  const put = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, turn = 0, scale = 1) => {
    pose.position.set(x, y, z);
    pose.rotation.set(0, turn, 0);
    pose.scale.setScalar(scale);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };

  // ---- land, stone and trees
  const stone = stuff(STONE_VERTEX, STONE_FRAGMENT);
  const screen = new THREE.BufferGeometry();
  screen.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const backdrop = add(new THREE.Mesh(screen, stuff(SKY_VERTEX, SKY_FRAGMENT, { depthWrite: false })), 3);
  add(new THREE.Mesh(land(), stuff(LAND_VERTEX, LAND_FRAGMENT)), 2);
  add(new THREE.Mesh(masonry(), stone));
  const places = balusters();
  const row = many(turned(BALUSTER, 10, STUFF.carved), stone, places.length);
  places.forEach(([x, z], i) => put(row, i, x, 0, z));
  const urns = many(turned(URN, 28, STUFF.carved, 14, 0.04), stone, piers().length);
  piers().forEach(([x, z], i) => put(urns, i, x, 0, z));
  const heads = many(head(), stone, MOST_SPRINGS);
  add(new THREE.Mesh(gauge(), stone)).position.set(GAUGE.x, 0, GAUGE.z);
  const hand_ = add(new THREE.Mesh(pointer(), stone));
  const ring = add(new THREE.Mesh(costRing(), stone));
  const ball = add(new THREE.Mesh(floatShape(), stone));
  const chains = many(new THREE.CylinderGeometry(0.007, 0.007, 1, 5).translate(0, 0.5, 0), stone, 2);
  chains.geometry.setAttribute('aFace', new THREE.Float32BufferAttribute(Array.from({ length: chains.geometry.getAttribute('position').count }, () => [0, 0, STUFF.gold]).flat(), 3));
  add(new THREE.Mesh(trunks(), stone));
  add(new THREE.Mesh(leaves(small ? 1000 : 1900), stuff(LEAF_VERTEX, LEAF_FRAGMENT, { alphaToCoverage: true })), 1);
  const wood = add(new THREE.Mesh(woods(small ? 1500 : 2600), stuff(WOOD_VERTEX, WOOD_FRAGMENT, { alphaToCoverage: true })), 1);
  add(new THREE.Mesh(clipped(), stuff(STONE_VERTEX, HEDGE_FRAGMENT)));
  add(new THREE.Mesh(stream(), stuff(STONE_VERTEX, STREAM_FRAGMENT)), 2);
  add(new THREE.Mesh(town(), stuff(STONE_VERTEX, TOWN_FRAGMENT)));
  add(new THREE.Mesh(flowers(), stuff(FLOWER_VERTEX, FLOWER_FRAGMENT)));

  // ---- water
  const clear = { transparent: true, depthWrite: false } as const;
  const sheet = new THREE.CircleGeometry(5.95, 120).rotateX(-Math.PI / 2).scale(STRETCH, 1, 1);
  const wet: THREE.Object3D[] = [
    add(new THREE.Mesh(sheet, stuff(BASIN_VERTEX, BASIN_FRAGMENT)), 2),
    add(new THREE.Mesh(carried(RUNNING, PLAN.spill - PLAN.half - 0.02, PLAN.spill + PLAN.half + 0.02, 110, 0, true), stuff(STAIR_VERTEX, STAIR_FRAGMENT, clear)), 4),
    many(new THREE.CylinderGeometry(1, 1, 1, 40, 8, true).translate(0, 0.5, 0), stuff(VEIL_VERTEX, VEIL_FRAGMENT, clear), MOST_SPRINGS, 5),
    add(new THREE.Mesh(cards(MOST_SPRINGS), stuff(JET_VERTEX, JET_FRAGMENT, clear)), 6),
  ];
  // The golden balls round each spring lie in a spiral, the first of them nearest to it
  const BALLS = 320;
  const ballShape = cards(BALLS);
  const ballAt = new THREE.InstancedBufferAttribute(new Float32Array(BALLS * 4), 4).setUsage(THREE.DynamicDrawUsage);
  ballShape.setAttribute('aBall', ballAt);
  const balls = add(new THREE.Mesh(ballShape, stuff(BALL_VERTEX, BALL_FRAGMENT, { transparent: true })), 3);
  wet.push(balls);
  const fine = [
    add(new THREE.Mesh(cards(small ? 4500 : 9000), stuff(DROP_VERTEX, DROP_FRAGMENT, clear)), 7),
    add(new THREE.Mesh(screen, stuff(SKY_VERTEX, SPRAY_FRAGMENT, { ...clear, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })), 8),
  ];
  wet.push(...fine);

  const flatScene = new THREE.Scene();
  const ripple = new THREE.Mesh(screen, stuff(FLAT_VERTEX, RIPPLE_FRAGMENT, { depthTest: false, depthWrite: false }));
  ripple.frustumCulled = false;
  flatScene.add(ripple);
  const flatEye = new THREE.Camera();
  const into = (to: THREE.WebGLRenderTarget | null, what: THREE.Scene, eye: THREE.Camera) => { renderer.setRenderTarget(to); renderer.render(what, eye); renderer.setRenderTarget(null); };
  const stir = () => {
    shared.uBeat.value++;
    shared.uPond.value = ponds[0].texture;
    into(ponds[1], flatScene, flatEye);
    ponds = [ponds[1], ponds[0]];
    shared.uPond.value = ponds[0].texture;
  };

  // The sun's own view of everything that stands still, taken once
  const sunEye = new THREE.OrthographicCamera(-25, 25, 25, -25, 1, 120);
  sunEye.position.copy(SUN).multiplyScalar(60);
  sunEye.lookAt(0, 0, 0);
  sunEye.updateMatrixWorld();
  shared.uShadeView.value.multiplyMatrices(sunEye.projectionMatrix, sunEye.matrixWorldInverse);
  const look2 = new THREE.PerspectiveCamera();
  look2.matrixAutoUpdate = look2.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4();
  let lit = false;
  const castShade = () => {
    lit = true;
    const moving = [...wet, heads, hand_, ball, chains, backdrop, wood];
    for (const o of moving) o.visible = false;
    shared.uPass.value = 2;
    // A picture cannot be read while it is drawn
    shared.uShade.value = grain;
    renderer.setClearColor(0xffffff, 1);
    into(shade, scene, sunEye);
    shared.uShade.value = shade.texture;
    renderer.setClearColor(0x000000, 1);
    shared.uPass.value = 0;
    for (const o of moving) o.visible = true;
  };
  const reflectAll = () => {
    const level = shared.uLevel.value;
    flip.set(1, 0, 0, 0, 0, -1, 0, 2 * level, 0, 0, 1, 0, 0, 0, 0, 1);
    look2.projectionMatrix.copy(camera.projectionMatrix);
    look2.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    look2.matrixWorld.multiplyMatrices(flip, camera.matrixWorld);
    look2.matrixWorldInverse.copy(look2.matrixWorld).invert();
    shared.uUnproject.value.multiplyMatrices(look2.matrixWorld, look2.projectionMatrixInverse);
    for (const o of fine) o.visible = false;
    shared.uPass.value = 1;
    into(mirror, scene, look2);
    shared.uPass.value = 0;
    for (const o of fine) o.visible = true;
  };

  // ---- what the owners do
  const m = { ...SPRING_MARKET };
  let amounts = calm ? Array.from({ length: REST }, () => cournotEquilibrium(m, REST).perFirm) : [TRIES[0][1]];
  const drawn = jets.map((_, i) => amounts[i] ?? 0);
  let level = basinLevel(sum(amounts));
  let wanted = amounts.length;
  let mine = -1; // the visitor's own spring
  let held = -1; // that spring, while it keeps to its amount
  let pact: { at: number; broken: boolean } | null = null;
  let last = 0;
  let due = 0;
  let since = 0; // when the owners began to answer
  /** What to say when the owners have settled */
  let news: (() => string) | null = null;
  const script = [
    ...duel(m, TIMES.second + 0.9, 0.78, 9),
    ...crowd(m, [cournotEquilibrium(m, 2).perFirm, cournotEquilibrium(m, 2).perFirm], REST, TIMES.more + 0.5, TIMES.share - 0.6),
  ];
  let played = 0;
  let clock = 0;
  let over = calm;
  let settledIn = calm ? 1 : 0;
  let foot = calm ? 60 : 0;
  let taps = 0;
  let pressed = false;
  let grabbed = -1;
  let finger = touch;
  const hand = { yaw: 0, pitch: 0 };
  const turn = { yaw: 0, pitch: 0 };
  let tallest = Math.max(...drawn);
  const risen = jets.map((_, i) => (i < amounts.length ? 1 : 0));

  const invite = touch ? INVITE_TOUCH : INVITE;
  const tellPanel = () => panel.set(wanted, m.c, pact !== null);
  const finish = () => {
    if (over) return;
    over = true;
    played = script.length;
    // If the opening is cut short, the picture goes on from where it would have ended
    amounts = Array.from({ length: REST }, () => cournotEquilibrium(m, REST).perFirm);
    wanted = REST;
    tellPanel();
    panel.show();
    if (touch) say(invite);
  };
  const leavePact = () => { pact = null; };
  const settle = () => {
    finish();
    leavePact();
    held = -1;
    news = () => settled(amounts.length, sum(amounts));
    say(SETTLING);
    tellPanel();
  };
  const open = (to: number) => {
    finish();
    leavePact();
    wanted = clamp(Math.round(to), 1, MOST_SPRINGS);
    held = -1;
    if (mine >= wanted) mine = -1;
    news = () => settled(amounts.length, sum(amounts));
    tellPanel();
  };
  const tempt = () => {
    const n = amounts.length;
    const who = mine >= 0 ? mine : Math.min(n - 1, 3);
    const { quota, quotaProfit, cheatQuantity, cheatProfit } = cartelCheat(m, n);
    mine = who;
    amounts[who] = cheatQuantity;
    pact!.broken = true;
    say(tempted(quota, quotaProfit, cheatQuantity, cheatProfit));
  };
  const agree = () => {
    finish();
    // Pressed again, it shows the temptation at once. With reduced motion that is the only way to it.
    if (pact && !pact.broken) { tempt(); return; }
    while (amounts.length < wanted) amounts.push(0);
    amounts.length = wanted;
    news = null;
    held = -1;
    const n = amounts.length;
    if (n === 1) { amounts[0] = bestAnswer(m, amounts, 0); say(ALONE); return; }
    const { quota, quotaProfit } = cartelCheat(m, n);
    amounts = amounts.map(() => quota);
    pact = { at: clock, broken: false };
    say(agreed(n, n * quota, quotaProfit, cournotEquilibrium(m, n).profitPerFirm));
    tellPanel();
  };
  const panel = createPanel(container, small, {
    springs: open,
    cost: (to) => {
      const before = m.c;
      finish();
      leavePact();
      m.c = clamp(to, ...COSTS);
      held = -1;
      if (m.c !== before) say(dearer(m.c > before));
      news = null;
      tellPanel();
    },
    settle,
    agree,
  });
  tellPanel();
  if (calm) { panel.show(); if (touch) say(invite); }

  /** The visitor sets the amount of one spring, and keeps to it */
  const pump = (i: number, to: number) => {
    finish();
    leavePact();
    mine = held = i;
    amounts[i] = clamp(to, 0, MOST);
    due = Math.max(due, clock + 0.15);
    since = Math.max(since, clock - 1);
    const n = amounts.length;
    say(ANSWERING);
    news = () => kept(amounts[i], profitOf(m, amounts, i), n > 1 ? (sum(amounts) - amounts[i]) / (n - 1) : 0, cournotEquilibrium(m, n).profitPerFirm, n);
    tellPanel();
  };
  const owners = () => {
    if (!over) return;
    if (pact) {
      if (!pact.broken && !calm && clock - pact.at > 7) tempt();
      return;
    }
    if (calm) {
      // Nothing moves by itself, so the answers are worked out at once
      while (amounts.length < wanted) amounts.push(0);
      amounts.length = wanted;
      for (let next = nextAnswer(m, amounts, last, held, 1e-4); next; next = nextAnswer(m, amounts, last, held, 1e-4)) amounts[(last = next.owner)] = next.amount;
      if (news) { say(news()); news = null; }
      return;
    }
    const n = amounts.length;
    if (n !== wanted) {
      if (clock < due) return;
      due = clock + 0.13;
      since = clock;
      if (n > wanted) { amounts.pop(); last = 0; return; }
      // A newcomer starts with the best answer to those already there, and then everybody answers once
      amounts.push(0);
      for (let i = n; i < 2 * n + 1; i++) amounts[i % (n + 1)] = bestAnswer(m, amounts, i % (n + 1));
      return;
    }
    // Slowly enough to be followed at first. Many owners need hundreds of turns, so the turns come faster and faster.
    while (clock >= due) {
      const next = nextAnswer(m, amounts, Math.min(last, n - 1), held);
      if (!next) {
        due = clock;
        since = clock;
        if (news && grabbed < 0) { say(news()); news = null; }
        return;
      }
      amounts[(last = next.owner)] = next.amount;
      due = Math.max(due, clock - 0.05) + (1.3 / n) * Math.exp(-Math.min(0.9, 0.04 * n) * (clock - since));
    }
  };

  // ---- places on the screen
  const p = new THREE.Vector3();
  const seenAt = (x: number, y: number, z: number) => {
    p.set(x, y, z).project(camera);
    return { x: (p.x + 1) * 0.5 * size.w, y: (1 - p.y) * 0.5 * size.h, ahead: p.z < 1 };
  };
  const near = (x: number, y: number, a: { x: number; y: number }, b: { x: number; y: number }) => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / Math.max(dx * dx + dy * dy, 1), 0, 1);
    return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
  };
  const jetAt = (x: number, y: number, reach: number) => {
    let found = -1;
    let least = reach;
    for (let i = 0; i < amounts.length; i++) {
      const [a, b] = SPRINGS[i];
      const d = near(x, y, seenAt(a, 0.9, b), seenAt(a, PLAN.mouth + jetHeight(drawn[i]), b));
      if (d < least) { least = d; found = i; }
    }
    return found;
  };
  const gaugeTop = GAUGE.zero + 100 * GAUGE.each + 0.5;
  const down = (e: PointerEvent) => {
    pressed = true;
    finger = e.pointerType === 'touch';
    const box = container.getBoundingClientRect();
    grabbed = over ? jetAt(e.clientX - box.left, e.clientY - box.top, e.pointerType === 'touch' ? 30 : 24) : -1;
  };
  const up = () => { grabbed = -1; };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    mine = held = -1;
    hand.yaw = hand.pitch = 0;
    settle();
    say(invite);
    news = null;
  };
  container.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  container.addEventListener('keydown', keys);

  const tellSpring = (i: number) => {
    finish();
    news = null;
    mine = i;
    const rivals = sum(amounts) - amounts[i];
    const best = bestAnswer(m, amounts, i);
    say(aboutSpring(amounts[i], marketPrice(m, sum(amounts)), profitOf(m, amounts, i), best, firmProfit(m, best, rivals)));
  };

  // ---- the eye
  const from = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const look = () => {
    const tall = size.w / size.h < 0.8;
    const t = over ? 1 : smooth((clock - TIMES.swing) / 7.5);
    if (over) settledIn = Math.min(1, settledIn + 0.01);
    const sway = calm ? 0 : Math.sin(clock * 0.09) * 0.02;
    const back = tall ? 40 : 26.5 * Math.max(1, 1.5 / (size.w / size.h));
    const yaw = mix(2.27, tall ? -0.5 : -0.08, t) + turn.yaw + sway;
    const pitch = mix(-0.03, tall ? 0.31 : 0.27, t) + turn.pitch;
    const [jx, jz] = SPRINGS[0];
    camera.fov = mix(44, 46, t);
    camera.updateProjectionMatrix();
    const stand = (more: number) => {
      aim.set(mix(jx, tall ? 0.7 : 1.1, t), mix(2.4, tall ? 0 : 2.6, t) + more * 0.32, mix(jz, -0.4, t));
      from.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(mix(5.2, back, t) + more);
      camera.position.copy(from).add(aim);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      // Nothing tall may stand behind the words: not the highest jet with its label, nor the tip of the gauge
      const [words, tip] = [245, mix(-size.h, 212, smooth((t - 0.15) / 0.35))];
      const top = seenAt(GAUGE.x, gaugeTop, GAUGE.z);
      return (!top.ahead || top.y > tip) && SPRINGS.every(([x, z], i) => drawn[i] === 0 || seenAt(x, PLAN.mouth + jetHeight(Math.min(drawn[i], tallest)), z).y > words);
    };
    if (!stand(0)) {
      let [a, b] = [0, 60];
      for (let i = 0; i < 16; i++) { const half = (a + b) / 2; if (stand(half)) b = half; else a = half; }
      stand(b);
    }
    shared.uRows.value = stage.rows;
    shared.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / stage.rows;
  };

  let beat = 0;
  stage.run((dt, time) => {
    clock = time;
    shared.uTime.value = calm ? 7.3 : time;

    // ---- amounts
    if (!over && clock < TIMES.second) {
      const i = Math.max(1, TRIES.findIndex(([at]) => at > clock));
      const [[a, u], [b, v]] = clock >= TRIES[TRIES.length - 1][0] ? [TRIES[TRIES.length - 1], TRIES[TRIES.length - 1]] : [TRIES[i - 1], TRIES[i]];
      amounts[0] = mix(u, v, b > a ? smooth((clock - a) / (b - a)) : 1);
    }
    for (; !over && played < script.length && script[played].at <= clock; played++) {
      const { owner, amount } = script[played];
      while (amounts.length <= owner) amounts.push(0);
      amounts[owner] = amount;
      wanted = amounts.length;
    }
    if (!over && clock >= TIMES.over) finish();
    owners();

    // ---- water follows: jets quickly, and the basin after them
    const quick = calm ? 1 : 1 - Math.exp(-dt * 6.5);
    for (let i = 0; i < MOST_SPRINGS; i++) {
      drawn[i] += ((amounts[i] ?? 0) - drawn[i]) * (i === grabbed ? 1 : quick);
      if (drawn[i] < 0.02 && i >= amounts.length) drawn[i] = 0;
    }
    const total = sum(drawn);
    level += (basinLevel(total) - level) * (calm ? 1 : 1 - Math.exp(-dt * 2.6));
    const now = priceAtLevel(m, level);
    let count = MOST_SPRINGS;
    while (count > 0 && drawn[count - 1] === 0) count--;
    jets.forEach((j, i) => { j.z = jetHeight(drawn[i]); });
    // The stone head of a spring comes up when it opens
    for (let i = 0; i < MOST_SPRINGS; i++) {
      risen[i] += ((i < amounts.length ? 1 : 0) - risen[i]) * (calm ? 1 : 1 - Math.exp(-dt * 8));
      put(heads, i, SPRINGS[i][0], -2 * (1 - risen[i]), SPRINGS[i][1], i * 1.3);
    }
    let used = 0;
    const BIG = small ? 0.095 : 0.082;
    for (let i = 0; i < count; i++) {
      const golden = goldenBalls(firmProfit(m, drawn[i], total - drawn[i]));
      for (let b = 0; b < golden && used < BALLS; b++, used++) {
        const far = Math.sqrt(0.56 + b * 0.0215 + 0.02 * Math.sin(b * 7.1));
        const way = b * 2.39996 + i * 1.9 + shared.uTime.value * 0.05 * (i % 2 ? 1 : -1);
        ballAt.setXYZW(used, SPRINGS[i][0] + far * Math.cos(way), SPRINGS[i][1] + far * Math.sin(way), BIG * Math.cbrt(Math.min(1, golden - b)), b);
      }
    }
    for (let b = used; b < BALLS; b++) ballAt.setZ(b, 0);
    ballAt.needsUpdate = true;
    const runs = overflow(totalAtLevel(level));
    shared.uCount.value = count;
    shared.uLevel.value = level;
    shared.uRuns.value = runs;
    foot = calm ? (runs > 0 ? 60 : 0) : runs > 0.02 ? Math.min(60, foot + dt * 2.6) : 0;
    shared.uFoot.value = foot;
    shared.uSpray.value.set(0.25 + Math.min(1, total / 75) * 0.5, Math.min(1, runs / 4) * smooth(foot / 5));
    shared.uDay.value = over ? 1 : mix(0, 1, smooth((clock - 6) / 32));
    tallest += (Math.max(...drawn) - tallest) * (calm ? 1 : 1 - Math.exp(-dt * 2.2));

    // ---- the gauge
    const y = GAUGE.zero + now * GAUGE.each;
    const wheel = GAUGE.zero + 100 * GAUGE.each + 0.08;
    hand_.position.set(GAUGE.x, y, GAUGE.z);
    ring.position.set(GAUGE.x, GAUGE.zero + m.c * GAUGE.each, GAUGE.z);
    ball.position.set(GAUGE.x + 0.62, level + 0.03, GAUGE.z);
    for (const [i, x, low] of [[0, GAUGE.x + 0.30, y], [1, GAUGE.x - 0.30, y]] as const) {
      pose.position.set(x, low, GAUGE.z);
      pose.rotation.set(0, 0, 0);
      pose.scale.set(1, Math.max(0.01, wheel - low), 1);
      pose.updateMatrix();
      chains.setMatrixAt(i, pose.matrix);
    }
    chains.instanceMatrix.needsUpdate = true;

    // ---- the eye, and the pictures behind the picture
    const k = calm ? 1 : 1 - Math.exp(-dt * 5);
    turn.yaw += (hand.yaw - turn.yaw) * k;
    turn.pitch += (hand.pitch - turn.pitch) * k;
    look();
    if (!lit) castShade();
    if (calm) { if (shared.uBeat.value < 260) for (let i = 0; i < 20; i++) stir(); }
    else for (beat = Math.min(beat + dt * 60, 3); beat >= 1; beat--) stir();
    renderer.getDrawingBufferSize(shared.uView.value);
    const [w, h] = [shared.uView.value.x, shared.uView.value.y].map((v) => Math.max(4, Math.round(v * 0.6)));
    if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h);
    reflectAll();
    shared.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);

    // ---- words on the picture
    const told = over ? 1 : smooth((clock - TIMES.own - 1.5) / 1.2);
    const mark = seenAt(GAUGE.x, y, GAUGE.z);
    const low = seenAt(GAUGE.x, GAUGE.zero + m.c * GAUGE.each, GAUGE.z);
    const named = over ? mine : clock > TIMES.gold && clock < TIMES.second ? 0 : -1;
    // Side by side on a wide picture. On a narrow one they stand one above the other, away from the spring that has a label.
    const way = named >= 0 && SPRINGS[named][0] > GAUGE.x ? -1 : 1;
    panel.tag('price', `price ${price(now)}`, mark.x + (small ? 14 * way : 20), mark.y - (small ? 14 : 0), mark.ahead ? told : 0, small ? way : 1, GILT);
    panel.tag('cost', `cost ${price(m.c)}`, low.x + (small ? 14 * way : -20), low.y + (small ? 14 : 0), low.ahead ? (over ? 1 : smooth((clock - TIMES.gold - 0.5) / 1)) : 0, small ? way : -1, GREEN);
    if (named >= 0 && named < count) {
      const [a, b] = SPRINGS[named];
      const q = seenAt(a, PLAN.mouth + jetHeight(drawn[named]) * 1.03, b);
      const wide = small ? 88 : 115;
      panel.tag('jet', plate(drawn[named], firmProfit(m, drawn[named], total - drawn[named])), clamp(q.x, wide, size.w - wide), Math.max(q.y - 22, size.h * 0.27), 1, 0, GILT);
    } else panel.tag('jet', '', 0, 0, 0, 0, GILT);
    const sold = sum(amounts);
    panel.read(market(amounts.length, sold, marketPrice(m, sold)), each(amounts, amounts.map((_, i) => profitOf(m, amounts, i)), mine < amounts.length ? mine : -1));
  });

  return {
    drag(dx, dy, at) {
      if (!at) {
        // The arrow keys: left and right for the number of springs, up and down for your own
        if (dx) open(wanted - Math.sign(dx));
        if (dy) { const i = mine >= 0 ? mine : 0; pump(i, Math.round(amounts[i]) + Math.sign(dy)); }
        return;
      }
      if (grabbed >= 0 && grabbed < amounts.length) {
        // As far as the finger moves, the top of the jet moves too
        const [a, b] = SPRINGS[grabbed];
        const metre = Math.abs(seenAt(a, 2, b).y - seenAt(a, 3, b).y);
        pump(grabbed, amounts[grabbed] + ((finger ? dx * 0.7 : -dy) / metre) / jetHeight(1));
        return;
      }
      hand.yaw = clamp(hand.yaw - dx * 0.0032, -0.62, 0.62);
      hand.pitch = clamp(hand.pitch + dy * 0.0024, -0.09, 0.5);
    },
    tap(x, y) {
      if (!pressed) {
        // From the keyboard: the gauge, and then one spring after another
        const i = taps++ % (amounts.length + 1);
        if (i === 0) { finish(); mine = -1; news = null; say(GAUGE_WORDS); } else tellSpring(i - 1);
        return;
      }
      pressed = false;
      if (!over) { finish(); say(invite); return; }
      const i = jetAt(x, y, 30);
      const g = near(x, y, seenAt(GAUGE.x, 1.2, GAUGE.z), seenAt(GAUGE.x, gaugeTop, GAUGE.z));
      finish();
      news = null;
      if (g < 26 && (i < 0 || g < 12)) { say(GAUGE_WORDS); return; }
      if (i >= 0) { tellSpring(i); return; }
      mine = held;
      const a = [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].map((t) => PLAN.spill + t).some((t) => [6.5, 7.5, 8.5, 9.5].some((r) => {
        const q = seenAt(STRETCH * r * Math.sin(t), 1.2 - (r - 6.5) * 0.55, -r * Math.cos(t));
        return Math.hypot(q.x - x, q.y - y) < size.w * 0.06;
      }));
      say(a ? STAIR_WORDS : invite);
    },
    dispose() {
      container.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      container.removeEventListener('keydown', keys);
      panel.dispose();
      for (const t of [...ponds, mirror, shade, grain, spray]) t.dispose();
      (ripple.material as THREE.Material).dispose();
      stage.dispose();
    },
  };
}
