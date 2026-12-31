import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { ALL_ALIKE, ALL_SORTED, choice, LONGEST, STRENGTHS } from '@/lib/lemons-and-signals/flock';
import { backScales, bandColour, bandwidth, longFeathers, MEAN_INDEX, peakWavelength, zoneAt, type Feather } from '@/lib/lemons-and-signals/train';
import { mulberry32 } from '@/lib/supply-and-demand/markets';
import { NAPE, shapeBird } from './bird';
import { COST, createPanel } from './panel';
import { BAKE_FRAGMENT, BAKE_VERTEX, HALF_WIDE, LUT, STEM_LONG } from './plume';
import { lagOf, place, type Hold } from './pose';
import {
  BIRD_FRAGMENT, BIRD_VERTEX, DRIFT_FRAGMENT, DRIFT_VERTEX, GROUND_BAKE, GROUND_FRAGMENT, HEDGE_BAKE, HEDGE_FRAGMENT, HERO_FRAGMENT, HERO_VERTEX,
  PLACE_VERTEX, TRAIN_FRAGMENT, TRAIN_VERTEX,
} from './shaders';
import { FOLDED, INVITE, INVITE_FLOCK, summary, tellBird, tellCost, TELL_BODY, tellZone, TIMES } from './words';

const FOV = 26;
/** Every bird has a short tail, this long beside a full train. A train shows beyond it by a length in proportion to the model’s. */
const TAIL = 0.32;
const STAR = STRENGTHS.length - 1;     // the strongest bird is the one we meet first
const HEDGE = { x: -7, y: -0.1, w: 12, h: 7, z: -1.7 };
const FLOOR = { x: -10.5, y: -1.8, w: 17, h: 6 };

/** Where the camera looks, how much it sees at that distance, and how far down it looks */
interface View { x: number; y: number; z: number; wide: number; tall: number; pitch: number }
const mixView = (a: View, b: View, t: number): View => {
  const m = (p: number, q: number) => p + (q - p) * t;
  return { x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), wide: a.wide * (b.wide / a.wide) ** t, tall: a.tall * (b.tall / a.tall) ** t, pitch: m(a.pitch, b.pitch) };
};

function colours() {
  const [w, h] = [84, 24];
  const data = new Uint16Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const spacing = LUT.from + ((i + 0.5) / w) * (LUT.to - LUT.from);
    const part = LUT.least + ((j + 0.5) / h) * (1 - LUT.least);
    const c = bandColour(spacing * part * 2 * MEAN_INDEX, bandwidth(spacing));
    for (let k = 0; k < 4; k++) data[(j * w + i) * 4 + k] = THREE.DataUtils.toHalfFloat(k < 3 ? c[k] : 1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 0.9 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.fov = FOV;
  camera.near = 0.2;
  camera.far = 60;
  renderer.setClearColor(0x000000, 0);

  // ---- pictures painted once
  const kept: { dispose(): void }[] = [];
  const paint = (w: number, h: number, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, turning = false) => {
    const target = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      wrapT: turning ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: 8,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: BAKE_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false }));
    quad.frustumCulled = false;
    const alone = new THREE.Scene().add(quad);
    renderer.setRenderTarget(target);
    renderer.render(alone, camera);
    renderer.setRenderTarget(null);
    quad.geometry.dispose();
    quad.material.dispose();
    kept.push(target);
    return target.texture;
  };
  const fine = small ? 512 : 1024;
  const plume = (kind: number, frame: THREE.Vector4, w: number, h: number, turning = false) =>
    paint(w, h, BAKE_FRAGMENT, { uKind: { value: kind }, uFrame: { value: frame }, uPixel: { value: frame.z / w } }, turning);
  const square = new THREE.Vector4(-HALF_WIDE, -HALF_WIDE, 2 * HALF_WIDE, 2 * HALF_WIDE);
  const lut = colours();
  kept.push(lut);
  const pictures = {
    uEye: { value: plume(0, square, fine, fine) },
    uFish: { value: plume(1, square, fine, fine) },
    uStem: { value: plume(2, new THREE.Vector4(-HALF_WIDE, 0, 2 * HALF_WIDE, STEM_LONG), fine / 2, fine / 2, true) },
  };
  const hedgeFrame = new THREE.Vector4(HEDGE.x, HEDGE.y, HEDGE.w, HEDGE.h);
  const floorFrame = new THREE.Vector4(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h);
  const hedgePaint = paint(small ? 2048 : 3072, small ? 1195 : 1792, HEDGE_BAKE, { uFrame: { value: hedgeFrame } });
  const floorPaint = paint(small ? 2048 : 3072, small ? 720 : 1080, GROUND_BAKE, { uFrame: { value: floorFrame } });

  // ---- what the shaders share
  const time = { value: 20 };
  const flip = { value: 1 };
  const day = { value: calm ? 1 : 0 };
  const sun = { value: new THREE.Vector3(-1.6, 2.4, 3) };
  const side = { value: new THREE.Vector3(-1.6, 2, 3) };     // the same from the middle of the view
  const stands = Array.from({ length: 7 }, () => new THREE.Vector4());
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  kept.push(mirror);
  const screen = { value: new THREE.Vector2(1, 1) };

  // ---- the garden
  const flatMaterial = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: PLACE_VERTEX, fragmentShader, uniforms: { uDay: day, uTime: time, uSun: side, uBirds: { value: stands }, ...uniforms } });
  const blur = { value: 0 };
  const row = { value: 0 };            // 1 when all seven are in view
  const hedge = new THREE.Mesh(new THREE.PlaneGeometry(HEDGE.w, HEDGE.h), flatMaterial(HEDGE_FRAGMENT, { uPaint: { value: hedgePaint }, uFrame: { value: hedgeFrame }, uSoft: blur, uRow: row }));
  hedge.position.set(HEDGE.x + HEDGE.w / 2, HEDGE.y + HEDGE.h / 2, HEDGE.z);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR.w, FLOOR.h), flatMaterial(GROUND_FRAGMENT, { uPaint: { value: floorPaint }, uFrame: { value: floorFrame }, uMirror: { value: mirror.texture }, uScreen: screen }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(FLOOR.x + FLOOR.w / 2, 0, FLOOR.y + FLOOR.h / 2);
  const rand = mulberry32(8);
  const motes = new THREE.InstancedBufferGeometry();
  const card = new THREE.PlaneGeometry(2, 2);
  motes.index = card.index;
  motes.setAttribute('position', card.getAttribute('position'));
  motes.instanceCount = small ? 60 : 130;
  motes.setAttribute('iSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: motes.instanceCount * 4 }, () => rand()), 4));
  const boxAt = { value: new THREE.Vector3(0, 1, 0.9) };
  const boxSize = { value: new THREE.Vector3(4, 2.4, 1.6) };
  const premultiplied = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const drift = new THREE.Mesh(motes, new THREE.ShaderMaterial({ vertexShader: DRIFT_VERTEX, fragmentShader: DRIFT_FRAGMENT, uniforms: { uTime: time, uDay: day, uBox: boxSize, uMid: boxAt }, ...premultiplied }));
  drift.frustumCulled = false;
  drift.renderOrder = 40;
  scene.add(hedge, floor, drift);

  // ---- the birds
  const long = longFeathers();
  // Within a rank the feathers lie over one another in no order, which shows when the train is folded
  for (let i = long.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [long[i], long[j]] = [long[j], long[i]]; }
  /** The feather in the folded train that the first one turns out to be */
  const landing = long.find((f) => f.kind === 'eye' && f.rank === 2 && Math.abs(f.angle - 1.35) < 0.1)!;
  const depth = (f: Feather) => (f.kind === 'fishtail' ? -2 : f.rank) + (f === landing ? 0.5 : 0);
  long.sort((a, b) => depth(a) - depth(b));
  const eyes = long.filter((f) => f.kind === 'eye');
  const strips = (list: Feather[], parts: number, sort?: number) => {
    const plane = new THREE.PlaneGeometry(2, 1, 2, parts).translate(0, 0.5, 0);
    const g = new THREE.InstancedBufferGeometry();
    g.index = plane.index;
    g.setAttribute('position', plane.getAttribute('position'));
    const kind = { eye: 0, fishtail: 1, scale: 2 };
    g.setAttribute('iFan', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((f) => [f.angle, f.reach, f.size, sort ?? kind[f.kind]])), 4));
    g.setAttribute('iSelf', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((f) => [lagOf(f), rand()])), 2));
    g.instanceCount = list.length;
    return g;
  };
  const trainShape = strips(long, small ? 18 : 28);
  const scaleShape = strips(backScales(), 5);
  const tailShape = strips(Array.from({ length: 15 }, (_, i): Feather => ({ kind: 'eye', angle: ((i * 8) % 15 - 7) * 0.175, reach: TAIL - 0.055, size: 0.046, rank: 0 })), 8, 3);
  const { body, head } = shapeBird(small);
  // Two staggered ranks in a shallow arc, the weaker four in front, so that each bird stands in a gap of the other rank
  const middle = small ? -1.12 : -1.25;
  const slot = (i: number) => {
    const k = i > 3 ? i - 5 : i - 1.5;
    return i > 3
      ? { x: middle * (1 - k), z: k * k * 0.05 - 0.05 }
      : { x: middle + k * (small ? 1.0 : 1.15), z: (small ? 1.9 : 1.65) + k * k * 0.10 };
  };

  const birds = STRENGTHS.map((_, i) => {
    const ripple = Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 9, 0));
    const u = {
      uHold: { value: new THREE.Vector4() }, uRipple: { value: ripple }, uLit: { value: 0 }, uPick: { value: 0 }, uSway: { value: new THREE.Vector2() }, uFar: row,
      uTime: time, uFlip: flip, uSun: sun, uLut: { value: lut }, ...pictures,
    };
    const skin = new THREE.ShaderMaterial({ vertexShader: BIRD_VERTEX, fragmentShader: BIRD_FRAGMENT, uniforms: u, side: THREE.DoubleSide, alphaToCoverage: true });
    const vane = new THREE.ShaderMaterial({ vertexShader: TRAIN_VERTEX, fragmentShader: TRAIN_FRAGMENT, uniforms: u, side: THREE.DoubleSide, ...premultiplied });
    const group = new THREE.Group();
    const [trunk, skull, train, scales] = [new THREE.Mesh(body, skin), new THREE.Mesh(head, skin), new THREE.Mesh(trainShape, vane), new THREE.Mesh(scaleShape, vane)];
    const tailed = new THREE.ShaderMaterial({ vertexShader: TRAIN_VERTEX, fragmentShader: TRAIN_FRAGMENT, uniforms: { ...u, uHold: { value: new THREE.Vector4(1, 1, 1, 0) } }, side: THREE.DoubleSide, ...premultiplied });
    const tail = new THREE.Mesh(tailShape, tailed);
    group.add(trunk, skull, tail, train, scales);
    group.traverse((o) => { o.frustumCulled = false; });
    const { x, z } = slot(i);
    // From the back of the garden to the front
    train.renderOrder = 10 + (i < 4 ? 21 : 0) + i * 3;
    tail.renderOrder = train.renderOrder - 1;
    scales.renderOrder = train.renderOrder + 1;
    scene.add(group);
    return { u, group, skull, tail, train, scales, x, z, alike: false, burst: 9, ripple, hold: { rise: 0, open: 0, size: i === STAR ? 1 : 0, shake: 0 } as Hold, yaw: 0, look: 0.9, turn: 0.9, next: 2 + i, lit: 0 };
  });
  const star = birds[STAR];

  // ---- one feather, very close
  const heroU = { uKind: { value: 0 }, uSeen: { value: 0 }, uBend: { value: 1 }, uLit: { value: 1 }, uSun: { value: new THREE.Vector3() }, uLut: { value: lut }, uTime: time };
  const hero = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * HALF_WIDE, 5.2, 10, 40).translate(0, -1.3, 0),
    new THREE.ShaderMaterial({ vertexShader: HERO_VERTEX, fragmentShader: HERO_FRAGMENT, uniforms: heroU, side: THREE.DoubleSide, ...premultiplied }),
  );
  hero.frustumCulled = false;
  hero.renderOrder = 60;
  scene.add(hero);

  // ---- what happens
  let clock = 0;
  let free = calm;
  let many = false;
  let folded = false;
  let cost = ALL_SORTED;
  let shown = cost;                   // the cost as the trains have it, which follows
  let picked = -1;
  let crowd = 0;                      // 0 for one bird, 1 for seven
  let entered = false;
  let turn = 0;
  let untold = 99;
  let quake = calm ? 0 : 3;           // seconds until he next rattles
  const light = { x: -0.62, y: 0.25, goalX: -0.62, goalY: 0.25 };

  const views = (): { shut: View; open: View; close: View; all: View } => (small ? {
    shut: { x: 0.42, y: 0.50, z: 0, wide: 1.95, tall: 1, pitch: 0.10 },
    open: { x: 0, y: 0.62, z: 0, wide: 2.12, tall: 1.9, pitch: 0.05 },
    close: { x: 0, y: 0.66, z: 0, wide: 1.75, tall: 1.7, pitch: 0.03 },
    all: { x: middle, y: 0.42, z: 0.9, wide: 4.85, tall: 3.4, pitch: 0.42 },
  } : {
    shut: { x: 0.40, y: 0.55, z: 0, wide: 2.4, tall: 1.5, pitch: 0.12 },
    open: { x: 0, y: 0.80, z: 0, wide: 2.45, tall: 1.74, pitch: 0.03 },
    close: { x: 0, y: 0.84, z: 0, wide: 2.1, tall: 1.46, pitch: 0.0 },
    all: { x: middle, y: 0.66, z: 0.8, wide: 6.3, tall: 3.7, pitch: 0.36 },
  });
  let opened = calm ? 1 : 0;          // how far the camera has gone from the folded bird to the open one
  let near = 0;

  const panel = createPanel(container, small, {
    cost(to) { begin(); go(true); picked = -1; cost = to; untold = 0.35; sync(); },
    fold() { begin(); foldTo(!folded); },
    flock() { begin(); go(!many); say(many ? INVITE_FLOCK : INVITE); sync(); },
  });
  const foldTo = (to: boolean) => { folded = to; say(folded ? FOLDED : INVITE); sync(); };
  const sync = () => panel.set(many, folded, cost);
  const go = (to: boolean) => { if (many === to) return; many = to; picked = -1; folded = false; };
  const begin = () => {
    if (free) return;
    free = true;
    many = false; folded = false; cost = ALL_SORTED;
    panel.show();
    sync();
  };
  if (calm) panel.show();
  sync();

  const spot = new THREE.Vector3();
  const project = (x: number, y: number, z: number): [number, number, number] => {
    spot.set(x, y, z).project(camera);
    return [(spot.x * 0.5 + 0.5) * size.w, (0.5 - spot.y * 0.5) * size.h, spot.z];
  };
  const world = (b: typeof star, p: [number, number, number]) => { const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)]; return [b.group.position.x + p[0] * c + p[2] * s, p[1], b.group.position.z - p[0] * s + p[2] * c] as const; };

  const look = (dt: number) => {
    const v = views();
    opened += ((folded || (!free && clock < TIMES.rise) ? 0 : 1) - opened) * (calm ? 1 : Math.min(1, dt * 1.5));
    const reaching = !free && clock > TIMES.rise + 1 && clock < TIMES.idea + 2;
    near += ((reaching ? 1 : 0) - near) * (calm ? 0 : Math.min(1, dt * 0.9));
    let view = mixView(v.shut, v.open, smooth(opened));
    view = mixView(view, v.close, smooth(near));
    view = mixView(view, v.all, smooth(crowd));
    const drawn = Math.max(view.tall, view.wide / (size.w / size.h));
    // On a tall screen the birds stand a little below the middle
    const lift = small ? drawn * mix(0.045, 0.02, crowd) : 0;
    const far = drawn / (2 * Math.tan((FOV * Math.PI) / 360));
    const breath = calm ? 0 : 0.012 * Math.sin(clock * 0.21);
    camera.position.set(view.x + breath * far, view.y + lift + Math.sin(view.pitch) * far, view.z + Math.cos(view.pitch) * far);
    camera.lookAt(view.x, view.y + lift, view.z);
    camera.updateMatrixWorld();
    blur.value = 2.2 * (1 - crowd);
    row.value = smooth(crowd);
    // The sun goes where it is sent, and drifts a little by itself
    if (!calm) light.goalX += dt * 0.012 * Math.cos(clock * 0.17);
    for (const k of ['x', 'y'] as const) { const g = k === 'x' ? light.goalX : light.goalY; light[k] += (g - light[k]) * (calm ? 1 : Math.min(1, dt * 5)); }
    const sweep = !free && clock < TIMES.bird + 1 ? 1.05 * Math.sin(-1.1 + clock * 0.42)
      // and once more over the whole train, while the words speak of its cost
      : !free && clock > TIMES.idea && clock < TIMES.flock ? 1.1 * Math.sin(Math.PI * smooth((clock - TIMES.idea) / (TIMES.flock - TIMES.idea))) : 0;
    const x = (light.x + sweep) * mix(2.6, 6, crowd);
    sun.value.set(view.x + x, 1.5 + light.y * 1.6, mix(2.5, 8, crowd));
    side.value.set(x / mix(1, 2, crowd), 1.5 + light.y * 1.6, 2.5);
    boxAt.value.set(view.x, 1, 0.7);
    boxSize.value.set(mix(3.4, 9, crowd), 2.6, 1.8);
  };
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;

  const story = () => {
    many = clock > TIMES.flock - 0.4 && clock < TIMES.people - 0.2;
    folded = clock < TIMES.rise;
    const fall = smooth((clock - TIMES.cheap - 0.4) / 5.0);
    cost = many ? Math.round((ALL_SORTED + (ALL_ALIKE - 0.1 - ALL_SORTED) * fall) / COST.step) * COST.step : ALL_SORTED;
    day.value = smooth((clock - TIMES.bird + 0.6) / 2.4);
    if (clock > TIMES.flock) panel.foot();
    if (clock > TIMES.over) begin();
  };

  const act = (dt: number) => {
    const step = (rate: number) => (calm ? 1 : Math.min(1, dt * rate));
    crowd += Math.sign((many ? 1 : 0) - crowd) * (calm ? 1 : Math.min(Math.abs((many ? 1 : 0) - crowd), dt / 2.2));
    shown += (cost - shown) * step(3);
    if (!calm) quake -= dt;
    if (quake < -2.4) quake = 7 + 5 * rand();
    birds.forEach((b, i) => {
      const main = i === STAR;
      const here = main ? 1 : smooth(crowd * 1.7 - 0.09 * (STAR - i));
      const own = choice(STRENGTHS[i], shown);
      const goal = own.train > 1e-6 ? TAIL + ((1 - TAIL) * own.train) / LONGEST : 0;
      const h = b.hold;
      h.size += ((main && !many ? 1 : goal) - h.size) * step(2.6);
      const up = main ? (folded ? 0 : 1) : (many && crowd > 0.3 && goal ? 1 : 0);
      // A bird that goes over to the full train closes it a little and throws it open, so that a wave runs through the ranks
      if (own.alike !== b.alike) { b.alike = own.alike; if (own.alike && many && !calm) { b.burst = 0; b.ripple[0].set(0, 0, -0.35, 1.1); } }
      b.burst += dt;
      const gather = b.burst < 1.5 ? Math.sin(Math.PI * smooth(b.burst / 1.5)) : 0;
      // He turns, lifts the train, and then opens it
      h.rise += Math.sign(up - h.rise) * (calm ? 1 : Math.min(Math.abs(up - h.rise), dt / 2.4));
      const wide = up && h.rise > 0.30 ? 1 : 0;
      h.open += Math.sign(wide - h.open) * (calm ? 1 : Math.min(Math.abs(wide - h.open), dt / (wide ? 3.4 : 1.5)));
      const rattling = calm ? 0 : smooth(h.open * 2 - 1) * Math.max(
        !free && main ? smooth(clock - TIMES.rise - 3.4) * (1 - smooth((clock - TIMES.idea + 0.6) / 1.5)) : 0,
        b.alike && many && shown < ALL_ALIKE + 0.02 ? smooth((b.burst - 1.2) / 0.5) * (1 - smooth((b.burst - 3.6) / 1.2)) : 0,
        quake < 0 && (main || i % 3 === Math.floor(clock / 9) % 3) ? 0.8 * Math.sin((Math.PI * -quake) / 2.4) : 0,
      );
      h.shake += (rattling - h.shake) * step(5);
      b.u.uHold.value.set(h.rise, h.open * (1 - 0.42 * gather), Math.max(0.02, h.size * mix(1, small ? 0.80 : 0.88, smooth(crowd))), h.shake);
      b.train.visible = b.scales.visible = h.size > 0.03;
      b.tail.visible = crowd > 0.2 && h.size < 0.5 && h.rise * h.open < 0.9;
      b.yaw = -1.42 * (1 - smooth(h.rise * 1.25));
      if (!main) b.yaw *= 0.4;
      b.group.visible = here > 0.01;
      b.group.position.set(b.x - (1 - here) * 1.4, 0, b.z);
      b.group.rotation.y = b.yaw;
      b.lit = here * (main ? day.value : 1);
      b.u.uLit.value = b.lit;
      b.u.uPick.value += ((i === picked ? 1 : 0) - b.u.uPick.value) * step(6);
      stands[i].set(b.group.position.x, b.z, h.size * smooth(h.open * 1.2), b.lit);
      for (const r of b.ripple) r.z += dt;
      // Small quick turns of the head, as birds make
      if (!calm && (b.next -= dt) < 0) { b.next = 1.4 + 3.6 * rand(); b.turn = (rand() < 0.5 ? -1 : 1) * (0.55 + 0.6 * rand()); }
      b.look += (b.turn - b.look) * step(7);
      const t = calm ? 0 : clock + i * 7;
      const sway: [number, number] = [0.010 * Math.sin(t * 0.7) + 0.008 * b.look, 0.008 * Math.sin(t * 1.1)];
      b.u.uSway.value.set(...sway);
      b.skull.position.set(NAPE[0] + sway[0], NAPE[1], NAPE[2] + sway[1]);
      b.skull.rotation.set(0.05 * Math.sin(t * 0.9), b.look * mix(0.35, 1, smooth(h.rise)), 0.05 * Math.sin(t * 0.53));
    });
  };

  const flyHero = () => {
    const seen = free ? 0 : 1 - smooth((clock - TIMES.bird - 1.5) / 0.8);
    hero.visible = seen > 0.003;
    if (!hero.visible) return;
    const t = smooth((clock - TIMES.bird + 0.5) / 2.7);
    const at = world(star, place(landing, lagOf(landing), landing.reach, star.hold));
    const back = world(star, place(landing, lagOf(landing), landing.reach - 0.1, star.hold));
    const [ex, ey] = project(...at);
    const [bx, by] = project(...back);
    const far = 2;
    const tall = 2 * far * Math.tan((FOV * Math.PI) / 360);
    const per = tall / size.h;                                    // world units in a pixel, at that distance
    const large = (small ? size.w * 0.50 : size.h * 0.43) * per;
    const little = landing.size * (far / camera.position.distanceTo(spot.set(...at)));
    const scale = large * (little / large) ** t;
    const x0 = size.w * 0.5, y0 = size.h * (small ? 0.60 : 0.66);
    const px = mix(x0, ex, t * t), py = mix(y0, ey, t * t);
    const angle = mix(-0.12, Math.atan2(-(ex - bx), by - ey), t);
    hero.position.set((px - size.w / 2) * per, (size.h / 2 - py) * per, -far).applyMatrix4(camera.matrixWorld);
    hero.quaternion.copy(camera.quaternion);
    hero.rotateZ(angle);
    if (!calm) { hero.rotateY(0.20 * Math.sin(clock * 0.45) * (1 - t)); hero.rotateX(-0.10); }
    hero.scale.setScalar(scale);
    // It hangs just before the camera, wherever that is, and the sun keeps its place beside it
    heroU.uSun.value.copy(hero.position).add(spot.set(side.value.x, 1.35 + light.y * 1.6, 1.25));
    heroU.uBend.value = 1 - 0.6 * t;
    heroU.uSeen.value = seen * smooth(clock / 1.6);
  };

  /** The colour that the turquoise ring of the top eye sends to us now */
  const topEye = eyes.find((f) => f.rank === 0 && Math.abs(f.angle) < 0.01)!;
  const wavelength = (spacing: number, f: Feather) => {
    const p = world(star, place(f, lagOf(f), f.reach, star.hold));
    const n = new THREE.Vector3(Math.sin(star.yaw), 0, Math.cos(star.yaw));
    const from = (q: THREE.Vector3) => { const d = q.clone().sub(spot.set(...p)).normalize().dot(n); return Math.sqrt(Math.max(0, 1 - d * d)); };
    return peakWavelength(spacing, from(sun.value), from(camera.position));
  };

  let since = 1;
  const readings = (dt: number) => {
    if (many) {
      panel.read(`A full train costs the weakest bird ${cost.toFixed(2)}`, summary(cost));
    } else if ((since += dt) > 0.15) {
      since = 0;
      const nm = wavelength(143, topEye);
      panel.read(`${eyes.length} eyes on ${long.length} long feathers`, folded ? 'The train is folded' : `Under this sun the turquoise peaks at ${Math.round(nm)} nm`);
    }
    birds.forEach((b, i) => {
      const [x, y] = project(b.group.position.x, 0, b.z + 0.12);
      // The feet of the back rank go out of sight behind a full train in front, and their labels with them
      const covered = i > 3 && i !== picked ? smooth((birds[i - 3].hold.size - 0.72) / 0.16) : 0;
      panel.tag(i, `${i === 0 && !small ? 'strength ' : ''}${STRENGTHS[i].toFixed(2)}`, x + (small ? 0 : [-30, 0, 0, 0, -16, 0, 26][i]), y + (small ? 2 : 6), smooth(crowd * 3 - 2) * (1 - covered), i === picked);
    });
  };

  const draw = () => {
    // First the birds upside down, for the wet stone
    const others = [hedge, floor, drift, hero];
    const was = others.map((o) => o.visible);
    for (const o of others) o.visible = false;
    flip.value = -1;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    flip.value = 1;
    others.forEach((o, i) => { o.visible = was[i]; });
  };

  stage.run((dt, now) => {
    clock = now;
    if (!calm) time.value = 20 + clock;
    if (!free) story();
    act(dt);
    look(dt);
    flyHero();
    readings(dt);
    if (untold < 90 && (untold -= dt) < 0) { untold = 99; if (many && picked < 0) say(tellCost(cost)); }
    if (day.value > 0.01) draw();
  }, () => {
    const ratio = stage.rows / size.h;
    screen.value.set(size.w * ratio, size.h * ratio);
    mirror.setSize(Math.ceil((size.w * ratio) / 2), Math.ceil((size.h * ratio) / 2));
  });

  // ---- the visitor
  const sunTo = (dx: number, dy: number) => {
    light.goalX = Math.max(-1.35, Math.min(1.35, light.goalX + dx));
    light.goalY = Math.max(-0.5, Math.min(1.1, light.goalY + dy));
  };
  const ring = (f: Feather) => {
    if (calm) return;
    const r = star.ripple.reduce((a, b) => (a.z > b.z ? a : b));
    r.set(Math.sin(f.angle) * f.reach, Math.cos(f.angle) * f.reach, 0, 1);
  };
  const touchEye = (f: Feather, x: number, y: number) => {
    ring(f);
    const zone = zoneAt(x, y);
    const spacing = zone?.spacing ?? 158;
    say(tellZone(zone, spacing, wavelength(spacing, f)));
  };
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.key === 'Escape') { begin(); if (picked < 0) go(false); picked = -1; say(many ? INVITE_FLOCK : INVITE); sync(); }
  };
  container.addEventListener('keydown', keys);

  return {
    drag(dx, dy, at) {
      const early = !free;
      begin();
      if (at) { sunTo((dx / size.w) * 2.6, (-dy / size.h) * 2); return; }
      if (dx) sunTo(-dx * 0.006, 0);
      else if (many) { picked = -1; cost = Math.round(Math.min(COST.most, Math.max(COST.least, cost + Math.sign(dy) * COST.step)) * 100) / 100; untold = 0.35; sync(); }
      else if (!early) foldTo(dy < 0);
    },
    tap(px, py) {
      const early = !free;
      begin();
      const stepping = entered;
      entered = false;
      if (early) { say(INVITE); return; }
      if (many) {
        let i = -1;
        if (stepping) i = turn++ % STRENGTHS.length;
        else {
          let best = small ? 52 : 95;
          birds.forEach((b, k) => { const [x, y] = project(b.group.position.x, 0.45, b.z); const d = Math.hypot(x - px, (y - py) * 0.7); if (d < best) { best = d; i = k; } });
        }
        picked = i === picked && !stepping ? -1 : i;
        say(picked < 0 ? INVITE_FLOCK : tellBird(picked, cost));
        return;
      }
      if (stepping) {
        const f = eyes[(turn * 37 + 10) % eyes.length];
        const [x, y] = [[0, 0], [0, 0.45], [0.27, 0], [0, 0.62]][turn++ % 4];
        touchEye(f, x, y);
        return;
      }
      const [hx, hy] = project(...world(star, [0, 0.5, 0.15]));
      const unit = size.h / Math.max(views().open.tall, views().open.wide / (size.w / size.h));
      if (Math.hypot((px - hx) / 0.13, (py - hy) / 0.27) < unit) { ring({ ...topEye, reach: 0.05 }); say(TELL_BODY); return; }
      // The eye under the finger. The ones drawn last lie on top.
      let found: { f: Feather; x: number; y: number } | null = null;
      for (const f of eyes) {
        const [ex, ey] = project(...world(star, place(f, lagOf(f), f.reach, star.hold)));
        const [bx, by] = project(...world(star, place(f, lagOf(f), f.reach - f.size, star.hold)));
        const [ux, uy] = [ex - bx, ey - by];
        const scale = Math.hypot(ux, uy);
        const [x, y] = [((px - ex) * -uy + (py - ey) * ux) / scale ** 2, ((px - ex) * ux + (py - ey) * uy) / scale ** 2];
        if (Math.hypot(x, y) < 1 && (!found || Math.hypot(x, y) < Math.hypot(found.x, found.y))) found = { f, x, y };
      }
      if (found) touchEye(found.f, found.x, found.y);
      else say(INVITE);
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      panel.dispose();
      for (const k of kept) k.dispose();
      card.dispose();
      stage.dispose();
    },
  };
}
