import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { chooseSquares, estimate, LAKE_DEPTH, LAKE_WIDTH, makeLake, middleOf, SAMPLE_SIZES, squareAt, SQUARES, trueSpread, type Estimate } from '@/lib/statistics/flamingos';
import { mulberry32 } from '@/lib/statistics/random';
import { Formation, stepOf, type Bird, type Frame } from './formation';
import { createPanel } from './panel';
import { FLIER_FRAGMENT, FLIER_VERTEX, LINE_FRAGMENT, LINE_VERTEX, RING_FRAGMENT, RING_VERTEX, WADER_FRAGMENT, WADER_VERTEX, WATER_FRAGMENT, WATER_VERTEX } from './shaders';
import { flier, speck, wader } from './shapes';
import { depthTexture, litTexture, noiseTexture } from './textures';
import { chosen, CLEARED, handpicked, HUNDRED, INVITE, rough, sized, story, tellBird, TIMES, whole } from './words';

const FOV = 30;
/** Birds drawn with necks, bills and legs while the view is close to them */
const DETAILED = 640;
/** The next nearest, drawn more simply until the view is high */
const SIMPLER = 5200;
/** Where the opening begins */
const START = { x: -143, z: 80 };
/** The opening’s samples. Any seed gives a bell; these were picked for a clear one, with two first estimates that differ. */
const SEED = 4080;
/** Seconds between two samples while nobody touches anything */
const IDLE = 4;
const MOST_LINES = 110;

type Ink = [number, number, number];
const WHITE: Ink = [1.5, 1.6, 1.55];
const GOLD: Ink = [1.9, 1.25, 0.40];
const ROSE: Ink = [2.2, 0.35, 0.40];

interface View { x: number; z: number; far: number; pitch: number; yaw: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.05, radius: 0.3, threshold: 2.2 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = FOV;

  // ---- the lake, and what is known about it
  const lake = makeLake();
  const { counts, truth } = lake;
  const least = SAMPLE_SIZES[0];
  const spreads = new Map(SAMPLE_SIZES.map((n) => [n as number, trueSpread(counts, n)]));
  const spread = (n: number) => spreads.get(n)!;
  const scale = { lo: 11_000, hi: 73_000, truth };
  /** Columns are a third of a standard error wide, so that a bell of any width has as many */
  const bin = (n: number) => spread(n) / 3;
  const most = small ? 220 : 320;
  const usual = small ? 84 : 120;
  const rng = mulberry32(SEED);
  let each: number = least;
  const draw = () => estimate(counts, chooseSquares(rng, each));

  // ---- the view
  // On a phone the lake is turned, so that its long side runs up the screen
  const high: View = { x: 0, z: 0, far: 440, pitch: 1.08, yaw: small ? Math.PI / 2 : 0 };
  const close: View = { x: START.x, z: START.z, far: small ? 16 : 10.5, pitch: 0.50, yaw: high.yaw - 0.35 };
  const view: View = { ...(calm ? high : close) };
  const turned = { yaw: 0, pitch: 0, x: 0, z: 0 };
  const setCamera = (v: View) => {
    const [cp, sp] = [Math.cos(v.pitch), Math.sin(v.pitch)];
    camera.position.set(v.x + v.far * cp * Math.sin(v.yaw), v.far * sp, v.z + v.far * cp * Math.cos(v.yaw));
    camera.up.set(0, 1, 0);
    camera.lookAt(v.x, 0, v.z);
    camera.near = Math.max(0.3, v.far * 0.08);
    camera.far = v.far * 6 + 200;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector2();
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  /** What lies under a place on the screen, at some height over the lake */
  const under = (px: number, py: number, height = 0) => {
    spot.set((px / size.w) * 2 - 1, 1 - (py / size.h) * 2);
    ray.setFromCamera(spot, camera);
    level.constant = -height;
    return ray.ray.intersectPlane(level, new THREE.Vector3()) ?? new THREE.Vector3();
  };
  const onScreen = new THREE.Vector3();
  const seen = (p: THREE.Vector3): [number, number] => {
    onScreen.copy(p).project(camera);
    return [(onScreen.x * 0.5 + 0.5) * size.w, (0.5 - onScreen.y * 0.5) * size.h];
  };

  const frame: Frame = { base: new THREE.Vector3(), right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 0, -1), wide: 1, high: 1 };
  let pixels = 1;                         // to a metre, where the birds fly
  const measure = () => {
    high.far = small ? Math.max(700, (266 / 2 / Math.tan((FOV * Math.PI) / 360)) * (size.h / size.w)) : 520 * Math.max(1, 1.6 / (size.w / size.h));
    high.x = small ? 18 : 0;
    high.z = small ? 0 : 4;
    setCamera(high);
    const box = small
      ? { left: 22, right: size.w - 22, top: Math.max(250, size.h * 0.312), low: size.h - 268 }
      : { left: size.w * 0.5 - Math.min(size.w * 0.40, 640), right: size.w * 0.5 + Math.min(size.w * 0.40, 640), top: Math.max(236, size.h * 0.275), low: size.h - 176 };
    const height = high.far * (small ? 0.034 : 0.066);
    const [a, b] = [under(box.left, box.low, height), under(box.right, box.low, height)];
    frame.base.copy(a).add(b).multiplyScalar(0.5);
    frame.wide = a.distanceTo(b);
    pixels = (box.right - box.left) / frame.wide;
    frame.right.copy(b).sub(a).normalize();
    const tip = under(size.w / 2, box.top, height).sub(frame.base);
    frame.high = tip.length();
    frame.up.copy(tip).normalize();
    setCamera(view);
  };

  // ---- what the shaders share
  const noise = noiseTexture(renderer);
  const depth = depthTexture();
  const litMap = litTexture();
  const litData = litMap.image.data as Uint8Array;
  const lit = new Float32Array(SQUARES);
  const wanted = new Float32Array(SQUARES);
  const byte = { samples: 4, generateMipmaps: false } as const;
  const shade = new THREE.WebGLRenderTarget(4, 4, { ...byte, format: THREE.RedFormat });
  const mirror = new THREE.WebGLRenderTarget(4, 4, { ...byte, type: THREE.HalfFloatType });
  const air = {
    uTime: { value: 30 }, uNoise: { value: noise }, uLit: { value: litMap }, uDim: { value: 0 }, uFrame: { value: 0.5 }, uSwap: { value: 1 }, uScreen: { value: new THREE.Vector2(1, 1) },
    uClose: { value: 0 }, uGrow: { value: 1 }, uNear: { value: 0 }, uGrid: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) },
  };

  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT, depthWrite: false,
    uniforms: { ...air, uDepth: { value: depth }, uShade: { value: shade.texture }, uMirror: { value: mirror.texture }  },
  }));
  water.frustumCulled = false;
  water.renderOrder = -5;
  scene.add(water);
  const shadows = new THREE.Scene();
  const mirrored = new THREE.Scene();

  // ---- the standing birds. Those nearest to where the opening begins come last, and are drawn in detail while it lasts.
  const order = Array.from({ length: truth }, (_, i) => i);
  const [ahead, aside] = [[-Math.sin(close.yaw), -Math.cos(close.yaw)], [Math.cos(close.yaw), -Math.sin(close.yaw)]];
  const away = Float32Array.from(order, (i) => {
    const [x, z] = [lake.places[2 * i] - START.x, lake.places[2 * i + 1] - START.z];
    const [f, s] = [x * ahead[0] + z * ahead[1], x * aside[0] + z * aside[1]];
    // The view opens out ahead, so birds in front count as nearer
    return Math.hypot(f > 0 ? f * 0.5 : f * 1.6, s);
  });
  order.sort((a, b) => away[b] - away[a]);
  const own = mulberry32(77);
  const facts = new Float32Array(truth * 4);
  order.forEach((i, k) => {
    // Neighbours mostly look the same way
    const [x, z] = [lake.places[2 * i], lake.places[2 * i + 1]];
    const turn = 0.5 + 2.2 * Math.sin(x / 41 + 1.3 * Math.sin(z / 33)) + (own() - 0.5) * 1.9 + (own() < 0.25 ? Math.PI : 0);
    facts.set([x, z, turn, Math.min(own(), 0.9999) + (!calm && k >= truth - DETAILED - SIMPLER ? 2 : 0)], k * 4);
  });
  const crowd = (shape: THREE.BufferGeometry, data: Float32Array) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = shape.index;
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    g.setAttribute('iBird', new THREE.InstancedBufferAttribute(data, 4));
    g.instanceCount = data.length / 4;
    return g;
  };
  const plain = { vertexShader: WADER_VERTEX, fragmentShader: WADER_FRAGMENT, uniforms: air, side: THREE.DoubleSide };
  const darkens = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false } as const;
  const [body, bodyNear] = [{}, { DETAIL: 1 }].map((defines) => new THREE.ShaderMaterial({ ...plain, defines }));
  const [cast, castNear] = [{}, { DETAIL: 1 }].map((defines) => new THREE.ShaderMaterial({ ...plain, ...darkens, defines: { ...defines, SHADOW: 1 } }));
  const image = new THREE.ShaderMaterial({ ...plain, defines: { MIRROR: 1, DETAIL: 1 } });
  const place = (to: THREE.Scene | THREE.Group, g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    to.add(mesh);
    return mesh;
  };
  const many = crowd(speck(), facts);
  place(scene, many, body);
  place(shadows, many, cast);
  const nearest = (begin_: number, end: number, fine: boolean) => [false, true].map((feeding) => {
    // Two in three have their heads down
    const some: number[] = [];
    for (let k = begin_; k < end; k++) if ((k % 3 !== 0) === feeding) some.push(...facts.subarray(k * 4, k * 4 + 4));
    return crowd(wader(feeding, fine), Float32Array.from(some));
  });
  const detail = calm ? [] : nearest(truth - DETAILED, truth, true);
  const middle = calm ? [] : nearest(truth - DETAILED - SIMPLER, truth - DETAILED, false);
  const nearby = detail.flatMap((g) => [place(scene, g, bodyNear), place(shadows, g, castNear), place(mirrored, g, image)]);
  nearby.push(...middle.flatMap((g) => [place(scene, g, bodyNear), place(shadows, g, castNear)]));
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  if (!calm) {
    const square = new THREE.PlaneGeometry(2, 2);
    const rings = place(scene, crowd(square, facts.slice(-160 * 4)), new THREE.ShaderMaterial({ vertexShader: RING_VERTEX, fragmentShader: RING_FRAGMENT, uniforms: air, side: THREE.DoubleSide, ...over }));
    rings.renderOrder = -4;
    nearby.push(rings);
  }

  // ---- the birds in the air
  const formation = new Formation(scale, most);
  const room = most + 260;
  const wings = new THREE.InstancedBufferGeometry();
  const shape = flier();
  wings.index = shape.index;
  for (const [name, a] of Object.entries(shape.attributes)) wings.setAttribute(name, a);
  const [iPlace, iTurn, iMark] = [4, 4, 3].map((w) => new THREE.InstancedBufferAttribute(new Float32Array(room * w), w).setUsage(THREE.DynamicDrawUsage));
  wings.setAttribute('iPlace', iPlace);
  wings.setAttribute('iTurn', iTurn);
  wings.setAttribute('iMark', iMark);
  const aloft = { vertexShader: FLIER_VERTEX, fragmentShader: FLIER_FRAGMENT, uniforms: air, side: THREE.DoubleSide };
  place(scene, wings, new THREE.ShaderMaterial(aloft));
  place(shadows, wings, new THREE.ShaderMaterial({ ...aloft, ...darkens, defines: { SHADOW: 1 } }));

  // ---- lines in the air
  const threads = new THREE.InstancedBufferGeometry();
  const strip = new THREE.PlaneGeometry(2, 2);
  threads.index = strip.index;
  threads.setAttribute('position', strip.getAttribute('position'));
  const sets = [['iFrom', 3], ['iTo', 3], ['iInk', 4], ['iWide', 1]].map(([name, w]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST_LINES * (w as number)), w as number).setUsage(THREE.DynamicDrawUsage);
    threads.setAttribute(name as string, a);
    return a;
  });
  const lines = place(scene, threads, new THREE.ShaderMaterial({ vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, uniforms: air, side: THREE.DoubleSide, ...over }));
  lines.renderOrder = -1;
  let drawn = 0;
  const [from, to] = [new THREE.Vector3(), new THREE.Vector3()];
  /** A place in the frame: a number of birds across it, and a share of its height, a little below the birds */
  const inFrame = (total: number, y: number, out: THREE.Vector3) => out.copy(frame.base).addScaledVector(frame.right, formation.across(total) * frame.wide).addScaledVector(frame.up, y * frame.high).setY(frame.base.y * 0.72);
  const line = (x1: number, y1: number, x2: number, y2: number, ink: Ink, alpha: number, wide: number) => {
    inFrame(x1, y1, from);
    inFrame(x2, y2, to);
    stretch(ink, alpha, wide);
  };
  /** Draws what lies between `from` and `to` */
  const stretch = (ink: Ink, alpha: number, wide: number) => {
    if (alpha < 0.004 || drawn >= MOST_LINES) return;
    [[from.x, from.y, from.z], [to.x, to.y, to.z], [...ink, alpha], [wide]].forEach((v, i) => (sets[i].array as Float32Array).set(v, drawn * sets[i].itemSize));
    drawn++;
  };

  // ---- what happens
  let clock = 0;
  let free = calm;
  let latest: Estimate | null = null;
  let picked: Bird | null = null;
  let mine: number[] | null = null;       // squares chosen by hand, or null while the bell is shown
  let waiting = 0;                        // samples still to be drawn
  let pace = 0;                           // seconds to the next one
  let gap = 0.05;
  let quiet = 0;
  let shownFor = 0;                       // seconds the numbers in the squares stay
  let relit = 0;
  const show = { axis: calm ? 1 : 0, truth: calm ? 1 : 0, bell: calm ? 1 : 0, range: calm ? 1 : 0, dim: 0, frame: 0.5, grid: 0 };

  const light = (squares: readonly number[], numbers: number) => {
    wanted.fill(0);
    for (const k of squares) wanted[k] = 1;
    shownFor = numbers;
  };
  const send = (e: Estimate, landed = calm) => {
    latest = e;
    return formation.add(e, bin(e.squares.length), own(), landed);
  };

  const [first, second] = [draw(), draw()];
  let last = first;
  const lineUp: Estimate[] = [];
  for (let k = 2; k < usual; k++) lineUp.push(draw());
  if (lineUp.length) last = lineUp[lineUp.length - 1];
  const told = story(first, second, last, truth);
  let line_ = 0;
  let acts = 0;
  let sentOut = 0;
  /** The opening, one step at a time */
  const ACTS: [number, () => void][] = [
    [TIMES.choose + 2.6, () => light(first.squares, 9)],
    [TIMES.sum + 2.6, () => send(first)],
    [TIMES.again, () => light(second.squares, 5)],
    [TIMES.again + 1.4, () => send(second)],
  ];
  const fill = (landed: boolean) => {
    if (!formation.birds.length || landed) { send(first, landed); send(second, landed); }
    while (sentOut < lineUp.length) send(lineUp[sentOut++], landed);
    latest = last;
  };
  if (calm) { fill(true); light(last.squares, 0); lit.set(wanted); }

  /** The visitor has touched something: the opening is over */
  const begin = () => {
    quiet = 0;
    if (free) return;
    free = true;
    if (sentOut < lineUp.length) {
      // What was still to come arrives at once, but not all in one moment
      const rest = lineUp.slice(sentOut);
      sentOut = lineUp.length;
      if (!formation.birds.length) { send(first); send(second); }
      rest.forEach((e, k) => { const b = send(e); b.age = -k * 0.018; });
      latest = last;
      light(last.squares, 0);
    }
    panel.show();
  };

  const back = () => {
    if (!mine) return;
    mine = null;
    turned.x = turned.z = 0;
    if (latest) light(latest.squares, 0);
  };

  const controls = {
    size(n: number) {
      begin();
      back();
      each = n;
      picked = null;
      formation.clear(calm);
      const e = Array.from({ length: usual }, draw);
      e.forEach((one, k) => { const b = send(one); if (!calm) b.age = -k * 0.016; });
      light(e[e.length - 1].squares, 0);
      say(sized(n, least, spread(n) / spread(least)));
    },
    choose() {
      begin();
      back();
      const e = draw();
      picked = send(e);
      light(e.squares, 7);
      say(chosen(e, truth));
    },
    hundred() {
      begin();
      back();
      picked = null;
      if (calm) { for (let k = 0; k < 100; k++) send(draw()); light(latest!.squares, 0); } else { waiting = Math.min(300, waiting + 100); gap = 0.035; }
      say(HUNDRED);
    },
  };
  const panel = createPanel(container, small, controls);
  if (calm) panel.show();

  const happen = (dt: number) => {
    if (!free) {
      while (line_ < told.length && clock >= told[line_][0]) say(told[line_++][1]);
      while (acts < ACTS.length && clock >= ACTS[acts][0]) ACTS[acts++][1]();
      // Slowly at first, then quicker and quicker
      const u = (clock - TIMES.many) / (TIMES.range - TIMES.many - 3);
      const due = Math.floor(lineUp.length * Math.min(1, Math.max(0, u)) ** 2.1);
      while (sentOut < due) { send(lineUp[sentOut++]); if (clock - relit > 0.9) { relit = clock; light(latest!.squares, 0); } }
      if (sentOut === lineUp.length && latest !== null && relit < 1e6) { relit = 1e6; light(last.squares, 0); }
      if (clock > TIMES.over) { free = true; panel.show(); say(INVITE); }
    } else if (!calm) {
      quiet += dt;
      if (waiting > 0) {
        for (pace -= dt; pace <= 0 && waiting > 0; pace += gap) { send(draw()); waiting--; }
        relit += dt;
        if (relit > 0.9 || !waiting) { relit = 0; light(latest!.squares, 0); }
      } else if (!mine && quiet > 9) {
        // It goes on by itself: a new sample now and then, and the oldest bird flies on
        for (pace -= dt; pace <= 0; pace += IDLE) {
          picked = null;
          if (formation.staying().length >= usual) { const old = formation.staying()[0]; old.gone = 0; }
          const e = draw();
          send(e);
          light(e.squares, 0);
        }
      }
    }
    shownFor -= dt;
    if (calm) { formation.away = mine ? 1 : 0; } else formation.away += ((mine ? 1 : 0) - formation.away) * (1 - Math.exp(-dt * 1.7));
    const pull = (now: number, goal: number, rate: number) => (calm ? goal : now + (goal - now) * Math.min(1, dt * rate));
    const bell = mine ? 0 : 1;
    show.axis = pull(show.axis, bell * (free || clock > TIMES.sum + 2.4 ? 1 : 0), 1.8);
    show.truth = pull(show.truth, bell * (free || clock > TIMES.bell ? 1 : 0), 1.6);
    show.bell = pull(show.bell, bell * (free || clock > TIMES.bell + 1.6 ? 1 : 0), 0.9);
    // At rest the squares step back, so that the birds are what is seen
    show.frame = pull(show.frame, shownFor > 0 || mine || (!free && clock < TIMES.many) ? 1 : 0.42, 1.8);
    show.range = pull(show.range, bell * (free || clock > TIMES.range + 1.4 ? 1 : 0), 1.8);
    show.grid = pull(show.grid, mine || (!free && clock > TIMES.choose + 0.8 && clock < TIMES.sum + 1.6) ? 1 : 0, 1.6);
    show.dim = pull(show.dim, (!free && clock > TIMES.choose + 2.2 && clock < TIMES.many) || shownFor > 0 ? 1 : mine ? 0.4 : 0, 1.6);
    let changed = false;
    for (let k = 0; k < SQUARES; k++) {
      if (lit[k] === wanted[k]) continue;
      lit[k] += (wanted[k] - lit[k]) * (calm ? 1 : Math.min(1, dt * (wanted[k] ? 4.5 : 2.8)));
      if (Math.abs(lit[k] - wanted[k]) < 0.01) lit[k] = wanted[k];
      litData[k] = Math.round(lit[k] * 255);
      changed = true;
    }
    if (changed || calm) { for (let k = 0; k < SQUARES; k++) litData[k] = Math.round(lit[k] * 255); litMap.needsUpdate = true; }
  };

  const look = (dt: number) => {
    // Rising, every second takes the view about the same number of times further away
    const t = calm || free ? 1 : Math.min(1, Math.max(0, (clock - TIMES.rise + 0.4) / (TIMES.choose - TIMES.rise + 0.6)));
    const e = smooth(t);
    const goal: View = {
      far: close.far * (high.far / close.far) ** e, pitch: close.pitch + (high.pitch - close.pitch) * smooth(t * 1.5),
      yaw: close.yaw + (high.yaw - close.yaw) * e, x: 0, z: 0,
    };
    const shift = (goal.far - close.far) / (high.far - close.far);
    goal.x = close.x + (high.x - close.x) * shift;
    goal.z = close.z + (high.z - close.z) * shift;
    if (!free) {
      // Hardly moving at first, so that the birds can be watched
      goal.yaw += 0.05 * Math.sin(clock * 0.25) * (1 - e);
      goal.far -= 0.16 * Math.min(clock, 6) * (1 - e);
    } else {
      if (!calm && quiet > 20) for (const k of ['yaw', 'pitch', 'x', 'z'] as const) turned[k] *= Math.exp(-dt * 0.5);
      goal.yaw += turned.yaw + (calm ? 0 : 0.012 * Math.sin(clock * 0.11));
      goal.pitch += turned.pitch;
      goal.x += turned.x;
      goal.z += turned.z;
    }
    const f = calm || !free ? 1 : 1 - Math.exp(-dt * 4);
    for (const k of ['x', 'z', 'far', 'pitch', 'yaw'] as const) view[k] += (goal[k] - view[k]) * f;
    setCamera(view);
    // One by one, not all at once, the detailed birds give way to plain ones
    const swap = calm ? 1 : smooth(Math.log(view.far / 95) / Math.log(3));
    air.uSwap.value = swap;
    for (const m of nearby) m.visible = swap < 1;
    many.instanceCount = swap > 0 ? truth : truth - DETAILED - SIMPLER;
    air.uClose.value = 1 - smooth((view.far - 40) / 45);
    air.uNear.value = 1 - smooth((view.far - 30) / 60);
    air.uGrow.value = 1 + (small ? 0.9 : 0.75) * smooth(Math.log(Math.max(1, view.far / 60)) / Math.log(high.far / 60));
    air.uDim.value = show.dim;
    air.uGrid.value = show.grid;
    air.uFrame.value = show.frame;
  };

  const lay = () => {
    drawn = 0;
    const a = show.axis;
    const ticks = small ? [20, 40, 60] : [20, 30, 40, 50, 60, 70];
    const pixel = 1 / (size.h * 0.5);
    const thick = small ? 0.65 : 1;
    if (a > 0.004) line(scale.lo - 600, 0, scale.hi + 600, 0, WHITE, a * 0.85, 1.4);
    for (const k of ticks) line(k * 1000, 0, k * 1000, -7 * pixel, WHITE, a * 0.85, 1.4);
    // The bell that theory gives for this many birds
    const stay = formation.staying();
    const n = stay.length;
    if (n && show.bell > 0.004) {
      const se = spread(each);
      const column = (bin(each) / (scale.hi - scale.lo)) * frame.wide;
      const tall = new Map<number, number>();
      for (const b of stay) tall.set(b.column, (tall.get(b.column) ?? 0) + 1);
      const step = stepOf(column, Math.max(...tall.values()), frame) / frame.high;
      const curve = (z: number) => (n * bin(each) / se) * 0.398942 * Math.exp(-0.5 * z * z) * step;
      const parts = 60;
      const [lo, hi] = [Math.max(-3.4, (scale.lo - truth) / se), Math.min(3.4, (scale.hi - truth) / se)];
      const z = (k: number) => lo + ((hi - lo) * k) / parts;
      for (let k = 0; k < parts * Math.min(1, show.bell * 1.05); k++) line(truth + z(k) * se, curve(z(k)), truth + z(k + 1) * se, curve(z(k + 1)), WHITE, show.bell * 0.9, thick * 1.25);
    }
    line(truth, small ? -0.10 : -0.085, truth, 1.0, GOLD, show.truth, thick * 1.7);
    const e = picked?.estimate ?? latest;
    const y = small ? -0.10 : -0.085;
    if (e && show.range > 0.004) {
      const ink = e.lo <= truth && truth <= e.hi ? WHITE : ROSE;
      const held = (x: number) => Math.max(scale.lo - 2500, Math.min(scale.hi + 2500, x));
      line(held(e.lo), y, held(e.hi), y, ink, show.range, thick * 2.6);
      // An end that is off the scale has no stop
      for (const end of [e.lo, e.hi]) if (held(end) === end) line(end, y - 7 * pixel, end, y + 7 * pixel, ink, show.range, 2);
      line(e.total, y - 5 * pixel, e.total, y + 5 * pixel, ink, show.range, 7);
    }
    if (picked && picked.age > picked.takes && show.axis > 0.5) {
      // A ring round the bird whose sample is lit
      const round = (k: number, out: THREE.Vector3) => out.copy(picked!.at).addScaledVector(frame.right, Math.cos((k * Math.PI) / 12) * picked!.size * 0.92).addScaledVector(frame.up, Math.sin((k * Math.PI) / 12) * picked!.size * 0.92);
      for (let k = 0; k < 24; k++) { round(k, from); round(k + 1, to); stretch(GOLD, 1, thick * 2); }
    }
    threads.instanceCount = drawn;
    lines.visible = drawn > 0;
    for (const s of sets) s.needsUpdate = true;

    const spotOf = (total: number, high_: number) => seen(inFrame(total, high_, from));
    for (const k of ticks) {
      const [x, y2] = spotOf(k * 1000, 0);
      panel.tag(`t${k}`, `${k},000`, x, y2 + (small ? 14 : 17), a);
    }
    const [tx, ty] = spotOf(truth, 1);
    panel.tag('truth', `true count ${whole(truth)}`, tx, ty - 16, show.truth, 'rgb(255 224 146)', small ? 0.92 : 1.05, true);
  };
  const narrow = () => (small ? 9 : 16) / pixels;

  /** The count in each square that is lit, unless a flying bird is in front of it */
  const numbers = () => {
    // The scale and the range have a band to themselves
    const floor = seen(inFrame(truth, 0, from))[1];
    const [tipX, tipY] = seen(inFrame(truth, 1, from));
    const now = new Set(shownFor > 0 || mine ? mine ?? [...wanted.keys()].filter((k) => wanted[k]) : []);
    for (const k of now) if (!used.has(k)) used.set(k, 0);
    const birds = used.size && show.axis > 0.05 ? formation.birds.map((b) => seen(b.at)) : [];
    let turn = 0;
    for (const [k, a] of used) {
      const [x, z] = middleOf(k);
      const [px, py] = seen(from.set(x, 0, z));
      const hidden = !mine && birds.some(([bx, by]) => Math.abs(bx - px) < 26 && Math.abs(by - py) < 20);
      // Nor behind the words above and below, or the true count
      const clear = !(show.truth > 0.05 && Math.abs(px - tipX) < 94 && Math.abs(py - tipY + 16) < 24) && py > (small ? 250 : 222) && py < size.h - (small ? 215 : 96) && !(show.axis > 0.05 && Math.abs(py - floor - 18) < (small ? 32 : 36));
      const goal = now.has(k) && !hidden && clear ? smooth((lit[k] - 0.3 - 0.02 * (turn++ % 20)) * 3) : 0;
      const b = calm ? goal : a + (goal - a) * 0.12;
      used.set(k, b);
      panel.tag(`n${k}`, `${counts[k]}`, px, py, b, 'rgb(255 255 255)', small ? 0.78 : 1);
      if (!now.has(k) && b < 0.01) used.delete(k);
    }
  };
  const used = new Map<number, number>();

  const readings = () => {
    if (mine) {
      const e = mine.length ? estimate(counts, mine) : null;
      panel.read(e ? `Your squares say ${whole(e.total)} birds` : 'No squares chosen yet', small ? `The true count is ${whole(truth)}` : `The true count is ${whole(truth)}. Chance did not choose these, so there is no range.`);
      return;
    }
    const e = picked?.estimate ?? latest;
    if (!e) return;
    const stay = formation.staying();
    const caught = stay.filter((b) => b.estimate.lo <= truth && truth <= b.estimate.hi).length;
    panel.read(`This sample says ${rough(e.total)} birds`, small ? `Range ${rough(e.lo)} to ${rough(e.hi)}. ${caught} of ${stay.length} catch the truth.` : `Range ${rough(e.lo)} to ${rough(e.hi)}. So far ${caught} of ${stay.length} ranges catch the truth.`);
  };

  const paint = (scene_: THREE.Scene, onto: THREE.WebGLRenderTarget) => {
    renderer.setRenderTarget(onto);
    renderer.clear();
    renderer.render(scene_, camera);
  };
  let read = 0;
  stage.run((dt, time) => {
    clock = time;
    if (!calm) air.uTime.value = 30 + clock;
    happen(dt);
    look(dt);
    wings.instanceCount = formation.step(dt, clock, frame, calm, iPlace.array as Float32Array, iTurn.array as Float32Array, iMark.array as Float32Array, picked, narrow());
    for (const a of [iPlace, iTurn, iMark]) a.needsUpdate = true;
    lay();
    numbers();
    if ((read -= dt) <= 0) { read = 0.15; readings(); }
    renderer.setClearColor(0x000000, 0);
    paint(shadows, shade);
    if (air.uClose.value > 0) paint(mirrored, mirror);
    renderer.setRenderTarget(null);
  }, () => {
    measure();
    const ratio = stage.rows / size.h;
    const [w, h] = [Math.ceil(size.w * ratio), Math.ceil(size.h * ratio)];
    shade.setSize(w, h);
    mirror.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    air.uScreen.value.set(w, h);
    air.uSize.value.set(size.w, size.h);
  });

  // ---- the visitor
  let entered = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.key === 'Escape') { begin(); back(); picked = null; quiet = 0; Object.assign(turned, { yaw: 0, pitch: 0, x: 0, z: 0 }); say(INVITE); }
  };
  container.addEventListener('keydown', keys);

  return {
    drag(dx, dy, at) {
      begin();
      const wide = size.w;
      if (mine && at) {
        // With the bell out of the way, a drag moves the lake along under the finger
        const [a, b] = [under(at.x - dx, at.y - dy), under(at.x, at.y)];
        turned.x = Math.max(-LAKE_WIDTH / 2, Math.min(LAKE_WIDTH / 2, turned.x + a.x - b.x));
        turned.z = Math.max(-LAKE_DEPTH / 2, Math.min(LAKE_DEPTH / 2, turned.z + a.z - b.z));
        return;
      }
      turned.yaw = Math.max(-0.75, Math.min(0.75, turned.yaw - (dx / wide) * 1.6));
      turned.pitch = Math.max(-0.42, Math.min(0.40, turned.pitch + (dy / size.h) * 1.2));
    },
    tap(px, py) {
      const early = !free;
      begin();
      if (entered) { entered = false; controls.choose(); return; }
      if (early) { say(INVITE); return; }
      if (!mine) {
        let [best, near] = [null as Bird | null, small ? 20 : 24];
        for (const b of formation.staying()) {
          if (b.age < b.takes) continue;
          const [x, y] = seen(b.at);
          const d = Math.hypot(x - px, y - py);
          if (d < near) { near = d; best = b; }
        }
        if (best) {
          picked = best;
          light(best.estimate.squares, 8);
          say(tellBird(best.estimate, truth));
          return;
        }
      }
      const p = under(px, py);
      const k = squareAt(p.x, p.z);
      if (k < 0) { say(mine ? CLEARED : INVITE); return; }
      picked = null;
      waiting = 0;
      mine = mine?.includes(k) ? mine.filter((s) => s !== k) : [...(mine ?? []), k];
      light(mine, 0);
      say(mine.length ? handpicked(estimate(counts, mine), truth) : CLEARED);
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      panel.dispose();
      for (const t of [noise, depth, litMap, shade, mirror]) t.dispose();
      for (const s of [shadows, mirrored]) s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      stage.dispose();
    },
  };
}
