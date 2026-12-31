import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { FEWEST, longRun, LOTS, MOST } from '@/lib/auctions-and-market-design/flower-hall';
import { BACK, CELLS, FRONT, heightOf, layBed, shade, SOIL, tend, WIDTH } from './beds';
import { drawFigures } from './dial';
import { paintOf, paintPetals } from './petals';
import {
  DEVELOP_FRAGMENT, DIAL_FRAGMENT, FLAT_VERTEX, FLOOR_FRAGMENT, HALF_FRAGMENT, HALL_FRAGMENT, LAMP_FRAGMENT, LAMP_VERTEX, PLACE_VERTEX,
  PLANT_FRAGMENT, PLANT_SHADOW_VERTEX, PLANT_VERTEX, SHADOW_FRAGMENT, SOFT_FRAGMENT, SOLID_FRAGMENT, SOLID_SHADOW_VERTEX, SOLID_VERTEX,
} from './shaders';
import { CLOCKS, createShow } from './show';
import { clockStand, lamps, post, rail, thread, trolley, trough } from './solids';
import { Bunch, CLOSE, DISTANT, HERO, MIDDLE, type Tulip } from './tulips';
import { company, CUE, figure, HINT, history, invitation, outcome } from './words';

const NEAR = 0.4, FAR = 120;
/** Height of the bucket each lot stands in */
const RIM = 2.75;
/** How far the beds are from the middle of the aisle, the clock's place and size, and where a lot stops. A tall screen gets a narrower hall. */
const WIDE = { aisle: 3.45, clock: new THREE.Vector3(0.05, 4.7, -18), radius: 2.6, middle: 0.35, lot: [-1.5, -4.6] };
const TALL = { aisle: 2.1, clock: new THREE.Vector3(-0.08, 5.65, -10.5), radius: 1.95, middle: 0.40, lot: [-0.6, -1.8] };
/** Pixels of dragging for one more bidder */
const STRIDE = 30;

/** Where the camera stands and looks, the angle it takes in up the picture, what is sharp, how much the rest is blurred, and the light */
interface View { eye: [number, number, number]; at: [number, number, number]; angle: number; sharp: [number, number]; blur: [number, number]; pool: number; rest: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.06, radius: 0.35, threshold: 0.95 }, sharpness: { max: 1.5, min: 0.7 }, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer } = stage;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const tall = window.innerHeight > window.innerWidth;
  const { aisle: AISLE, clock: CLOCK, radius: RADIUS, middle: meeting, lot: [lotX, lotZ] } = tall ? TALL : WIDE;

  const show = createShow(calm);
  const beds = [layBed(0, AISLE), layBed(1, AISLE)];
  const field = new Float32Array(CELLS);
  // The places where single sales are planted: near the front, where they can be seen
  const nearby = beds.map((stems) => stems.map((t, i) => ({ t, i })).filter(({ t }) => t.column > 0 && t.column < 5 && t.z < 0.5 && t.z > -6).map(({ i }) => i));

  const lotTulip: Tulip = {
    x: lotX, z: lotZ, foot: RIM - 0.3, head: 4.75, turn: 0.5, open: 0.34, size: 1.12, seed: 0.37, paint: 0, ruffle: 0.1, point: 0.15,
    leanX: -0.10, leanZ: 0.12, crowd: 0, bright: 1,
  };
  let lotKind = 0;
  /** The flower on its way to a bed */
  let flying: { bed: number; slot: number; t: number; from: Tulip } | null = null;
  const flyer: Tulip = { ...lotTulip };

  // ---- pictures drawn on the way to the final one
  const target = (w: number, h: number, options: THREE.RenderTargetOptions) => new THREE.WebGLRenderTarget(w, h, options);
  const cells = small ? 2048 : 4096;
  const shadow = target(cells, cells, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(cells, cells, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  // Compared as it is read, so that neighbouring cells blend
  const depths = shadow.depthTexture!;
  depths.compareFunction = THREE.LessEqualCompare;
  depths.minFilter = depths.magFilter = THREE.LinearFilter;
  const mirror = target(4, 4, { type: THREE.HalfFloatType });
  const sharp = target(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const half = target(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const soft = target(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const petals = paintPetals(renderer, small);
  const figures = drawFigures(small ? 1024 : 2048);

  const camera = new THREE.PerspectiveCamera(38, 1, NEAR, FAR);
  const sunCamera = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 90);
  const SUN = new THREE.Vector3(-0.42, 0.70, -0.62).normalize();
  const light = {
    uSun: { value: SUN }, uPool: { value: new THREE.Vector4(0, -4, 20, 0.05) }, uShadow: { value: depths }, uToSun: { value: new THREE.Matrix4() }, uSoftness: { value: 0.0012 },
  };
  const uEye = { value: new THREE.Vector3() };
  const uFlip = { value: 1 };
  const uClock = { value: 0 };
  const uCells = { value: new THREE.Vector2(4, 4) };

  const plain = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
  };
  const world = new THREE.Scene();
  const below = new THREE.Scene();
  const dark = new THREE.Scene();

  // ---- flowers
  const hero = new Bunch(HERO, 2);
  const close = new Bunch(CLOSE, small ? 90 : 240);
  const middle = new Bunch(MIDDLE, small ? 500 : 950);
  const distant = new Bunch(DISTANT, 2 * LOTS + 40);
  const mirrored = new Bunch(MIDDLE, 760);
  const plantMaterial = new THREE.ShaderMaterial({
    vertexShader: PLANT_VERTEX, fragmentShader: PLANT_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...light, uEye, uFlip, uClock, uPetals: { value: petals.texture } },
  });
  const plantShadow = new THREE.ShaderMaterial({ vertexShader: PLANT_SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT, side: THREE.DoubleSide, uniforms: { uClock } });
  for (const bunch of [hero, close, middle, distant]) {
    world.add(plain(bunch.geometry, plantMaterial));
    dark.add(plain(bunch.geometry, plantShadow));
  }
  below.add(plain(mirrored.geometry, plantMaterial));

  // ---- zinc, iron and brass
  const solidMaterial = new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...light, uEye, uFlip } });
  const solidShadow = new THREE.ShaderMaterial({ vertexShader: SOLID_SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT, side: THREE.DoubleSide });
  /** A thing drawn in the hall, in its reflection and in the shadows, all moved together */
  const thing = (geometry: THREE.BufferGeometry) => {
    const copies = [plain(geometry, solidMaterial), plain(geometry, solidMaterial), plain(geometry, solidShadow)];
    [world, below, dark].forEach((scene, i) => scene.add(copies[i]));
    return { put: (x: number, y: number, z: number) => copies.forEach((c) => c.position.set(x, y, z)), stretch: (high: number) => copies.forEach((c) => c.scale.setY(high)) };
  };
  for (const side of [-1, 1]) thing(trough(side, AISLE, WIDTH, FRONT, BACK, SOIL + 0.14));
  const carts = [thing(trolley(RIM)), thing(trolley(RIM))];
  thing(clockStand(RADIUS, CLOCK.y)).put(CLOCK.x, 0, CLOCK.z);
  const rails = CLOCKS.map(() => thing(rail(FRONT, BACK)));
  thing(lamps(AISLE + 1.3));
  // From each rail a level thread runs to a post in the aisle, where a step between the two is easy to see
  const threadZ = lotZ - 1.1;
  const stand = thing(post());
  stand.put(meeting, 0, threadZ);
  const threads = [-1, 1].map((side) => thing(thread(side, AISLE - 0.42 - side * meeting)));

  // ---- the clock
  const uBids = { value: Array.from({ length: MOST }, () => new THREE.Vector4()) };
  const dial = { uEye, uFlip, uFigures: { value: figures }, uPrice: { value: 1 }, uBids, uPlan: { value: 0 }, uFlash: { value: 0 }, uDialLight: { value: 1 } };
  const dialMaterial = new THREE.ShaderMaterial({ vertexShader: PLACE_VERTEX, fragmentShader: DIAL_FRAGMENT, side: THREE.DoubleSide, uniforms: dial });
  const face = new THREE.PlaneGeometry(2.2 * RADIUS, 2.2 * RADIUS);
  for (const scene of [world, below]) {
    const mesh = plain(face, dialMaterial);
    mesh.position.copy(CLOCK);
    scene.add(mesh);
  }

  // ---- the hall, its floor, and the bidders' lamps
  const floor = plain(new THREE.PlaneGeometry(160, 160), new THREE.ShaderMaterial({
    vertexShader: PLACE_VERTEX, fragmentShader: FLOOR_FRAGMENT, uniforms: { ...light, uEye, uFlip, uClock, uCells, uMirror: { value: mirror.texture } },
  }));
  floor.rotation.x = -Math.PI / 2;
  world.add(floor);
  const wall = new THREE.PlaneGeometry(220, 60);
  const wallMaterial = new THREE.ShaderMaterial({ vertexShader: PLACE_VERTEX, fragmentShader: HALL_FRAGMENT, side: THREE.DoubleSide, uniforms: { uFlip } });
  for (const scene of [world, below]) {
    const mesh = plain(wall, wallMaterial);
    mesh.position.set(0, 30, -62);
    scene.add(mesh);
  }
  const lampPlaces = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const lampGeometry = new THREE.InstancedBufferGeometry();
  lampGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  lampGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  lampGeometry.setAttribute('aLamp', lampPlaces);
  lampGeometry.instanceCount = MOST;
  const lampMaterial = new THREE.ShaderMaterial({
    vertexShader: LAMP_VERTEX, fragmentShader: LAMP_FRAGMENT, uniforms: { uFlip, uSpread: { value: 0.75 } }, side: THREE.DoubleSide,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  for (const scene of [world, below]) scene.add(plain(lampGeometry, lampMaterial));
  // Two tiers of desks across the far end. The first four stand well apart.
  const desks = [-0.62, 0.50, -0.30, 0.82, -0.86, 0.30, 0.66, -0.46, 0.98, -0.74, -1.0, 0.42].map((s, i) => ({
    x: s * (tall ? 7.5 : 21), y: 6.7 + (i % 3) * 0.6, z: -46 + (i % 2) * 3, burn: 0,
  }));

  // ---- the lens, and the last copy
  const lens = {
    uSharp: { value: sharp.texture }, uDepth: { value: sharp.depthTexture }, uRange: { value: new THREE.Vector2(NEAR, FAR) },
    uFocus: { value: new THREE.Vector4(5, 8, 0.01, 0.01) }, uAspect: { value: 1 }, uHalf: { value: half.texture }, uRows: { value: 4 },
  };
  const flat = (fragmentShader: string, uniforms: THREE.ShaderMaterialParameters['uniforms']) =>
    screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false }));
  const halver = new THREE.Scene().add(flat(HALF_FRAGMENT, lens));
  const softener = new THREE.Scene().add(flat(SOFT_FRAGMENT, lens));
  const developed = { ...lens, uSoft: { value: soft.texture }, uShow: { value: 0 } };
  stage.scene.add(flat(DEVELOP_FRAGMENT, developed));

  // ---- words and buttons
  const shadeBox = document.createElement('div');
  shadeBox.setAttribute('aria-hidden', 'true');
  shadeBox.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(38rem,100vw) 9rem at 50% max(7.2rem,calc(7.5svh + 3rem)),rgb(4 5 12/.82),rgb(4 5 12/.66) 45%,rgb(4 5 12/.3) 74%,transparent)';
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:0;padding:2.6rem 0 4.1rem;background:radial-gradient(min(27rem,100vw) 7rem at 50% 58%,rgb(4 5 12/.86),rgb(4 5 12/.68) 52%,transparent);display:grid;justify-items:center;gap:.5rem;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.88);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'padding:0 1rem;text-align:center;text-wrap:balance;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;transition:opacity 1.2s;opacity:0;visibility:hidden';
  const button = (text: string, press: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = `pointer-events:auto;cursor:pointer;border-radius:99px;padding:.32rem ${small ? 0.7 : 0.95}rem;background:rgb(4 5 12/.6);border:1px solid rgb(255 255 255/.18);font:inherit;font-size:.95rem;color:inherit;transition:border-color .4s`;
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', press);
    row.append(b);
    return b;
  };
  const kinds = CLOCKS.map((clock) => button(clock === 'falling' ? 'Falling price' : 'Rising price', () => {
    show.skip();
    show.choose(clock);
    if (!show.bidding || calm) tell(clock === 'falling' ? 'The next flower is sold by a falling price. The first to stop the clock buys it, and pays what the hand shows.' : 'The next flower is sold by a rising price. Bidders drop out, and the last one left pays the price at which the clock stops.', 9);
  }));
  button(small ? 'Sell 2,000 more' : 'Sell 2,000 more flowers', () => {
    show.skip();
    show.again();
    tell(`Two thousand new sales, with new values for every bidder. In the long run both beds average ${figure(longRun(show.bidders))}.`, 12);
  });
  panel.append(readout, row);
  container.append(shadeBox, panel);

  let now = calm ? 1e3 : 0;
  let hint = 0;
  const tell = (line: string, long: number) => { say(line); hint = now + long; };
  let read = 0;
  const report = () => {
    if (now - read < 0.12 && !calm) return;
    read = now;
    const [a, b] = show.averages();
    const n = Math.min(show.sold(0), LOTS).toLocaleString('en-GB');
    readout.textContent = show.sold(0)
      ? `${small ? '' : `${n} sold each way. `}Average price: ${(100 * a).toFixed(1)} falling, ${(100 * b).toFixed(1)} rising`
      : '';
    kinds.forEach((k, i) => {
      const on = CLOCKS[i] === show.kind;
      k.setAttribute('aria-pressed', String(on));
      k.style.borderColor = on ? 'rgb(255 205 130/.8)' : 'rgb(255 255 255/.18)';
    });
  };

  show.onLot = (lot) => {
    if (lot.yours) tell(invitation(lot.clock, lot.values[0], lot.values.length), 40);
    else if (hint > now + 20) { hint = 0; say(HINT); }
    lotKind++;
  };
  show.onSold = (lot, verdict) => {
    if (verdict) tell(outcome(lot.clock, lot.values[0], verdict, lot.values.length), 10.5);
  };

  // ---- the camera
  const VIEWS: [number, View][] = tall ? [
    [0, { eye: [-0.48, 5.1, lotZ + 6.1], at: [-0.42, 5.05, lotZ], angle: 44, sharp: [4.6, 6.4], blur: [0.007, 0.012], pool: 5, rest: 0.09 }],
    [8, { eye: [0, 5.2, lotZ + 6.4], at: [0.05, 5.1, lotZ], angle: 44, sharp: [5.2, 8.4], blur: [0.006, 0.012], pool: 6, rest: 0.09 }],
    [CUE.lamps + 1, { eye: [0.1, 5.7, lotZ + 7.6], at: [0.15, 5.3, CLOCK.z], angle: 44, sharp: [5.5, 18], blur: [0.006, 0.012], pool: 7, rest: 0.09 }],
    [CUE.beds - 1, { eye: [0.1, 5.8, lotZ + 8], at: [0.15, 5.3, CLOCK.z], angle: 44, sharp: [5.5, 18], blur: [0.006, 0.012], pool: 8, rest: 0.09 }],
    [CUE.beds + 4, { eye: [0, 7.7, 7.4], at: [0, 3.5, CLOCK.z], angle: 56, sharp: [7.5, 24], blur: [0.005, 0.010], pool: 24, rest: 0.05 }],
  ] : [
    [0, { eye: [lotX + 0.75, 5.0, 0.6], at: [lotX + 1.05, 4.92, -4.6], angle: 32, sharp: [4.6, 6.4], blur: [0.010, 0.014], pool: 5, rest: 0.09 }],
    [8, { eye: [lotX + 0.95, 5.1, 1.5], at: [lotX + 1.25, 5.0, -4.6], angle: 33, sharp: [5.2, 7.6], blur: [0.008, 0.012], pool: 6, rest: 0.09 }],
    [CUE.lamps + 1, { eye: [0.5, 5.7, 1.2], at: [0.6, 4.75, -18], angle: 34, sharp: [4.5, 23], blur: [0.007, 0.012], pool: 7, rest: 0.09 }],
    [CUE.beds - 1, { eye: [0.5, 5.8, 1.6], at: [0.6, 4.75, -18], angle: 34, sharp: [4.5, 23], blur: [0.007, 0.012], pool: 8, rest: 0.09 }],
    [CUE.beds + 4, { eye: [0.0, 6.5, 8.0], at: [0.0, 3.6, -8], angle: 38, sharp: [9.5, 28], blur: [0.007, 0.012], pool: 24, rest: 0.05 }],
  ];
  const HOME = VIEWS.length - 1;
  let shot = calm ? VIEWS[HOME][0] : 0;
  const glance = { x: 0, goal: 0, y: 0, up: 0 };
  const mix = (p: number, q: number, s: number) => p + (q - p) * s;
  const centre = new THREE.Vector3();
  const aim = (dt: number) => {
    let i = 0;
    while (i < HOME - 1 && shot > VIEWS[i + 1][0]) i++;
    const [[t0, a], [t1, b]] = [VIEWS[i], VIEWS[i + 1]];
    const s = smooth((shot - t0) / (t1 - t0));
    const home = smooth((shot - CUE.beds) / 5);
    const ease = calm ? 1 : 1 - Math.exp(-dt * 3);
    glance.x += (glance.goal - glance.x) * ease;
    glance.y += (glance.up - glance.y) * ease;
    const drift = calm ? 0 : Math.sin(now * 0.13) * 0.45 * home;
    camera.position.set(mix(a.eye[0], b.eye[0], s) + drift + glance.x, mix(a.eye[1], b.eye[1], s) + glance.y * home + (calm ? 0 : 0.14 * home * Math.sin(now * 0.09)), mix(a.eye[2], b.eye[2], s));
    camera.fov = mix(a.angle, b.angle, s);
    camera.lookAt(mix(a.at[0], b.at[0], s) + (drift + glance.x) * 0.35, mix(a.at[1], b.at[1], s), mix(a.at[2], b.at[2], s));
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // The picture sits a little low, clear of the words
    camera.projectionMatrix.elements[9] = tall ? 0.06 : 0.12;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    uEye.value.copy(camera.position);
    lens.uFocus.value.set(mix(a.sharp[0], b.sharp[0], s), mix(a.sharp[1], b.sharp[1], s), mix(a.blur[0], b.blur[0], s), mix(a.blur[1], b.blur[1], s));

    const pool = mix(a.pool, b.pool, s);
    light.uPool.value.set(mix(lotX, 0, home), mix(lotZ, -3.5, home), pool, mix(a.rest, b.rest, s));
    // The shadow picture covers only as much of the hall as is lit
    const wide = Math.min(21, pool * 1.35);
    centre.set(mix(lotX, 0, home), 2.5, mix(lotZ - 1, -9, home));
    sunCamera.left = sunCamera.bottom = -wide;
    sunCamera.right = sunCamera.top = wide;
    sunCamera.position.copy(centre).addScaledVector(SUN, 45);
    sunCamera.lookAt(centre);
    sunCamera.updateMatrixWorld();
    sunCamera.updateProjectionMatrix();
    // No wider than the samples can cover without gaps
    light.uSoftness.value = Math.min(0.10 / (2 * wide), 20 / cells);
    light.uToSun.value.multiplyMatrices(sunCamera.projectionMatrix, sunCamera.matrixWorldInverse);
  };

  // ---- laying everything out
  const place = (t: Tulip, one = false) => {
    const d = Math.hypot(t.x - uEye.value.x, t.head - uEye.value.y, t.z - uEye.value.z);
    const [cx, cz] = [t.x - uEye.value.x, t.z - uEye.value.z];
    camera.getWorldDirection(centre);
    const ahead = cx * centre.x + cz * centre.z;
    // Behind the visitor nothing is drawn
    if (ahead < -0.5) return;
    const rows = (t.size * stage.size.h) / (2 * d * Math.tan((camera.fov * Math.PI) / 360));
    if (one) hero.add(t);
    else if (rows > (small ? 70 : 78) && close.count < close.room) close.add(t);
    else if (rows > 26 && middle.count < middle.room) middle.add(t);
    else distant.add(t);
    if (Math.abs(t.x) < AISLE + 3.2 && t.z > -30) mirrored.add(t);
  };
  let rolling = 0;
  const layAll = (dt: number) => {
    for (const bunch of [hero, close, middle, distant, mirrored]) bunch.count = 0;
    // A new flower rolls in from the dark while the empty trolley goes on towards the visitor
    const coming = show.phase === 'roll' && !show.story ? 1 - (1 - smooth(show.since / 2.7)) ** 1.5 : 1;
    rolling = calm ? 1 : coming;
    const z = lotZ - (1 - rolling) * 30;
    carts[0].put(lotX, 0, z);
    carts[1].put(lotX, rolling < 1 ? 0 : -20, lotZ + rolling * 14);
    lotTulip.z = z;
    const spec = lotKind % 6;
    lotTulip.paint = paintOf((['crimsonFlame', 'violetFlame', 'rose', 'scarletFlame', 'lilac', 'strawFlame'] as const)[spec]);
    lotTulip.seed = 0.37 + lotKind * 0.137;
    lotTulip.ruffle = spec === 3 ? 0.7 : 0.1;
    lotTulip.point = 0.15;
    // The opened flower is lifted out a moment after it is sold
    if (show.phase === 'sold' && !flying && !show.story && !calm && show.since > 1.7 && show.since < 1.9) {
      flying = { ...show.plant(nearby), t: 0, from: { ...lotTulip } };
    }
    const gone = show.phase === 'sold' && !show.story && !calm && show.since > 1.7;
    if (!gone) place(lotTulip, true);
    if (flying) {
      flying.t += dt / 2.6;
      const stem = beds[flying.bed][flying.slot];
      const s = smooth(flying.t);
      const to = heightOf(show.sales[flying.bed][flying.slot].price);
      Object.assign(flyer, flying.from);
      const up = 4 * s * (1 - s) * 2.0;
      flyer.x = mix(flying.from.x, stem.x, s);
      flyer.z = mix(flying.from.z, stem.z, s);
      flyer.head = mix(flying.from.head, to, s) + up;
      flyer.foot = mix(flying.from.foot, SOIL, s) + up;
      flyer.size = mix(flying.from.size, stem.size, s);
      if (flying.t >= 1) {
        Object.assign(stem, flyer, { x: stem.x, z: stem.z, full: flyer.open, foot: SOIL, head: to });
        flying = null;
      } else place(flyer, true);
    }
    beds.forEach((stems, b) => {
      tend(stems, (i) => show.sales[b][i].price, show.sold(b), calm ? 1 : 1 - Math.exp(-dt * 4.5));
      shade(stems, field);
      for (let i = 0; i < stems.length; i++) if (!flying || flying.bed !== b || flying.slot !== i) place(stems[i]);
    });
    for (const bunch of [hero, close, middle, distant, mirrored]) bunch.send();
  };

  const levels = [0, 0];
  const furnish = (dt: number) => {
    const ease = calm ? 1 : 1 - Math.exp(-dt * 2.5);
    show.averages().forEach((average, b) => {
      const up = show.sold(b) && (!show.story || now > CUE.rails - 1.5) ? 1 : 0;
      levels[b] += ((up ? heightOf(average) : 0) - levels[b]) * ease;
      rails[b].put((b ? 1 : -1) * (AISLE - 0.42), levels[b], 0);
      threads[b].put(meeting, levels[b] > 0.5 ? levels[b] : -20, threadZ);
    });
    stand.stretch(Math.max(0.01, Math.max(...levels) + 0.10));
    // Lights on the dial: everybody's in the opening and when you look on, and only yours while you bid
    const { lot, phase, story } = show;
    const open = story ? now > CUE.lamps : !lot.yours || phase === 'sold';
    const n = lot.values.length;
    const plan = lot.clock === 'falling' && (story ? now > CUE.plan : open) ? 1 : 0;
    dial.uPlan.value += (plan - dial.uPlan.value) * (calm ? 1 : 1 - Math.exp(-dt * 2));
    uBids.value.forEach((v, i) => {
      const yours = lot.yours && i === 0;
      let lit = i < n && (open || yours) ? 1 : 0;
      if (story && lit) lit = smooth((now - CUE.lamps - i * 0.55) / 0.5);
      // On a rising clock those who have dropped out go dim
      if (i < n && lot.clock === 'rising' && phase !== 'roll' && lot.values[i] < show.price - 1e-9 && !yours) lit *= 0.35;
      if (phase === 'roll' && !story) lit *= smooth((show.since - 0.8) / 0.8);
      v.z += (lit - v.z) * (calm ? 1 : 1 - Math.exp(-dt * 9));
      if (i < n) {
        v.x = lot.values[i];
        v.y = lot.clock === 'falling' ? lot.values[i] * (1 - 1 / n) : lot.values[i];
        v.w = yours ? 1 : 0;
      }
    });
    dial.uPrice.value = show.price;
    dial.uFlash.value = calm ? 0 : phase === 'sold' ? 0.9 * Math.exp(-show.since * 2.2) : 0;
    desks.forEach((d, i) => {
      const seat = lot.yours ? i + 1 : i;
      let burn = seat < n ? (show.story && now < CUE.beds ? 0.75 : 1.5) : 0;
      if (phase === 'sold' && seat === lot.winner) burn = 3.4;
      if (lot.clock === 'rising' && phase !== 'roll' && seat < n && lot.values[seat] < show.price) burn = 0.10;
      d.burn += (burn - d.burn) * (calm ? 1 : 1 - Math.exp(-dt * 6));
      lampPlaces.setXYZW(i, d.x, d.y, d.z, d.burn);
    });
    lampPlaces.needsUpdate = true;
  };

  const paint = (scene: THREE.Scene, by: THREE.Camera, on: THREE.WebGLRenderTarget) => {
    renderer.setRenderTarget(on);
    renderer.clear();
    renderer.render(scene, by);
  };
  const paintAll = () => {
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setClearColor(0, 1);
    paint(dark, sunCamera, shadow);
    uFlip.value = -1;
    paint(below, camera, mirror);
    uFlip.value = 1;
    paint(world, camera, sharp);
    paint(halver, camera, half);
    paint(softener, camera, soft);
    renderer.setRenderTarget(null);
    renderer.autoClear = clear;
  };

  /** The flower of a bed under a place on the screen */
  const spot = new THREE.Vector3();
  const under = (x: number, y: number): [number, number] | null => {
    let best: [number, number] | null = null;
    let nearest = Infinity;
    beds.forEach((stems, b) => stems.forEach((t, i) => {
      if (t.sold < 1) return;
      const d = spot.set(t.x, t.head, t.z).distanceTo(camera.position);
      if (d >= nearest || spot.project(camera).z > 1) return;
      const reach = (0.5 * t.size * stage.size.h) / (2 * d * Math.tan((camera.fov * Math.PI) / 360));
      const off = Math.hypot((spot.x * 0.5 + 0.5) * stage.size.w - x, (0.5 - spot.y * 0.5) * stage.size.h - y);
      if (off < Math.max(reach, 7)) { best = [b, i]; nearest = d; }
    }));
    return best;
  };

  let crowdGoal = show.bidders;
  /** The flower the visitor asked about, which is lit a little more than the others */
  let asked: Tulip | null = null;
  const ask = ([bed, i]: [number, number], long: number) => {
    if (asked) asked.bright = 1;
    asked = beds[bed][i];
    const { values, price } = show.sales[bed][i];
    tell(history(CLOCKS[bed], values, price), long);
  };

  stage.run((dt, clock) => {
    now = clock;
    const step = calm ? 0 : dt;
    show.step(step);
    if (show.story) shot = Math.min(VIEWS[HOME][0], clock);
    else shot = Math.min(VIEWS[HOME][0], shot + dt * Math.max(1, (VIEWS[HOME][0] - shot) * 0.9));
    const hand = calm || !show.story;
    panel.style.opacity = show.sold(0) ? '1' : '0';
    row.style.visibility = hand ? 'visible' : 'hidden';
    row.style.opacity = hand ? '1' : '0';
    if (hint && clock > hint) { hint = 0; say(HINT); if (asked) asked.bright = 1; asked = null; }
    if (asked) asked.bright += (1.9 - asked.bright) * (calm ? 1 : 1 - Math.exp(-dt * 6));
    if (!calm) uClock.value = clock;
    aim(step);
    layAll(step);
    furnish(step);
    report();
    developed.uShow.value = calm ? 1 : smooth(clock / 1.8);
    dial.uDialLight.value = 1;
    paintAll();
  }, () => {
    const canvas = renderer.domElement;
    const [w, h] = [canvas.width, canvas.height];
    sharp.setSize(w, h);
    mirror.setSize(Math.ceil(w * 0.6), Math.ceil(h * 0.6));
    for (const t of [half, soft]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    uCells.value.set(w, h);
    lens.uRows.value = h;
    camera.aspect = lens.uAspect.value = w / h;
  });

  return {
    drag(dx, dy) {
      show.skip();
      glance.up = Math.min(3, Math.max(-2, glance.up + dy * 0.012));
      crowdGoal = Math.min(MOST, Math.max(FEWEST, crowdGoal + dx / STRIDE));
      const n = Math.round(crowdGoal);
      if (n === show.bidders) return;
      show.invite(n);
      tell(company(n, longRun(n)), 10);
    },
    tap(x, y) {
      if (calm) {
        const found = under(x, y);
        if (found) ask(found, 12);
        else show.instant();
        return;
      }
      const early = show.story;
      show.skip();
      if (show.press()) return;
      if (show.lot.yours && show.phase !== 'sold') { tell(invitation(show.lot.clock, show.lot.values[0], show.lot.values.length), 40); return; }
      const found = early ? null : under(x, y);
      if (found) {
        ask(found, 9);
        return;
      }
      show.begin();
    },
    dispose() {
      for (const el of [shadeBox, panel]) el.remove();
      for (const t of [shadow, mirror, sharp, half, soft]) { t.depthTexture?.dispose(); t.dispose(); }
      for (const scene of [world, below, dark, halver, softener]) scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      petals.dispose();
      figures.dispose();
      stage.dispose();
    },
  };
}
