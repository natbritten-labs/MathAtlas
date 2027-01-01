import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import type { Gauss } from '@/lib/number-systems/bases';
import { copyColour, extent, leafAt, leafPlace, rowOf, RULES, type SheetBase, surveySheet } from '@/lib/number-systems/leaf';
import { type Arrow, clamp, copyFlight, EXAMPLE, EXAMPLE_PLACE, film, type Flight, leafFlight, lesson, pathOf } from './course';
import { createPanel, INKED, NAMED } from './panel';
import {
  ARROWS, FLAME_FRAGMENT, FLAME_VERTEX, FLECK_FRAGMENT, FLECK_VERTEX, FOIL_BAKE, PLAIN_VERTEX, SCENE_FRAGMENT, SCENE_VERTEX, THING_FRAGMENT, THING_VERTEX,
} from './shaders';
import { candle, vase } from './things';
import { ALONE, BASES, copied, counted, digitsOf, found, foundSay, INVITE, nobody, ROUND, RUNNING, SLIDE, STILL, stepped, TIMES } from './words';

const FOV = 28;
const TAN = Math.tan((FOV * Math.PI) / 360);
const WORTHS = ['1', 'i − 1', '(i − 1)²', '(i − 1)³'];

/** A screen of six panels, or of four for a narrow window. One panel is 1 wide. */
function furniture(small: boolean) {
  const most: Record<SheetBase, number> = { two: 6, minustwo: 6, dragon: 14, five: 5 };
  const tall = small ? 1.66 : 1.37;
  return { most, panels: small ? 4 : 6, tall, lean: 0.235, cell: small ? 3.94 / 232 : 2.68 / 185, ground: -tall - 0.015, wall: -1.55, rise: 0.55 };
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.55, threshold: 1.1 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  camera.fov = FOV;
  const { most, panels, tall, lean, cell, ground, wall, rise } = furniture(small);
  const flat = Math.sqrt(1 - lean * lean);
  const home = most.dragon;

  // ---- what never changes: foil, furniture, light
  const foil = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
  {
    const bake = screenFiller(new THREE.ShaderMaterial({ vertexShader: PLAIN_VERTEX, fragmentShader: FOIL_BAKE, depthTest: false }));
    bake.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const one = new THREE.Scene();
    one.add(bake);
    renderer.setRenderTarget(foil);
    renderer.render(one, camera);
    renderer.setRenderTarget(null);
    bake.geometry.dispose();
    (bake.material as THREE.Material).dispose();
  }
  const candleAt = new THREE.Vector3(small ? -1.72 : -3.08, ground, small ? 0.8 : 0.95);
  const vaseAt = new THREE.Vector3(small ? 1.62 : 3.08, ground, 0.85);
  const candleTop = small ? 0.72 : 1.02;
  const shared = {
    uLamp: { value: new THREE.Vector3() }, uFlame: { value: new THREE.Vector3(candleAt.x, ground + candleTop, candleAt.z) }, uGlow: { value: new THREE.Vector2(1, 1) },
    uEye: { value: new THREE.Vector3() }, uTime: { value: 0 },
  };
  const cols = Math.ceil(panels / cell) + 3, lines = Math.ceil((2 * tall) / cell) + 3;
  const sheetData = new Float32Array(4 * cols * lines);
  const sheet = new THREE.DataTexture(sheetData, cols, lines, THREE.RGBAFormat, THREE.FloatType);
  const own = {
    ...shared, uPixel: { value: 0.001 }, uHush: { value: 0 }, uUnproject: { value: new THREE.Matrix4() }, uScreen: { value: new THREE.Vector4(panels, tall, flat, lean) }, uRoom: { value: new THREE.Vector2(ground, wall) },
    uFoil: { value: foil.texture }, uSheet: { value: sheet }, uWindow: { value: new THREE.Vector4(0, 0, cols, lines) }, uCentre: { value: new THREE.Vector3(0, 0, cell) },
    uLaid: { value: new THREE.Vector4(0, 1, 0, 0) }, uHome: { value: home }, uFly: { value: new THREE.Vector4(0, 0, -1, -1) }, uDrift: { value: new THREE.Vector4() }, uPivot: { value: new THREE.Vector2() },
    uArrow: { value: Array.from({ length: ARROWS }, () => new THREE.Vector4()) }, uInk: { value: new Array<number>(ARROWS).fill(0) }, uArrows: { value: 0 }, uRing: { value: new THREE.Vector4() },
    uVase: { value: new THREE.Vector3(vaseAt.x, vaseAt.z, 0.30) },
  };
  const filler = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCENE_VERTEX, fragmentShader: SCENE_FRAGMENT, uniforms: own, depthTest: false, depthWrite: false }));
  filler.renderOrder = -2;
  scene.add(filler);

  const place = (geometry: THREE.BufferGeometry) => {
    for (const image of [1, 0]) {
      const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: THING_VERTEX, fragmentShader: THING_FRAGMENT, uniforms: { ...shared, uMirror: { value: new THREE.Vector2(image, ground) } }, side: THREE.DoubleSide, transparent: image > 0 }));
      mesh.frustumCulled = false;
      mesh.renderOrder = image ? -1 : 0;
      scene.add(mesh);
    }
  };
  place(vase([vaseAt.x, vaseAt.y, vaseAt.z], small ? 0.62 : 0.86, -0.75));
  place(candle([candleAt.x, candleAt.y, candleAt.z], candleTop));
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: FLAME_VERTEX, fragmentShader: FLAME_FRAGMENT, uniforms: { ...shared, uSize: { value: new THREE.Vector2(0.36, 0.36) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  flame.position.copy(shared.uFlame.value);
  flame.renderOrder = 2;
  scene.add(flame);
  const flecks = new THREE.BufferGeometry();
  const count = small ? 24 : 44;
  flecks.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * count), 3));
  flecks.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: 3 * count }, (_, i) => ((Math.floor(i / 3) + 1) * [0.819172513, 0.671043606, 0.549700477][i % 3]) % 1), 3));
  const fleckOwn = { ...shared, uRows: { value: 1 }, uWide: { value: 0.013 }, uShow: { value: 0 }, uBox: { value: new THREE.Vector3(small ? 4 : 7, 3.4, 1.6) } };
  const air = new THREE.Points(flecks, new THREE.ShaderMaterial({ vertexShader: FLECK_VERTEX, fragmentShader: FLECK_FRAGMENT, uniforms: fleckOwn, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  air.frustumCulled = false;
  air.renderOrder = 3;
  scene.add(air);

  // ---- the sheet: which number lies where
  let base: SheetBase = 'dragon';
  let centre: Gauss = [0, 0];
  let numbers = new Int32Array(0);
  /** Rows of leaves along a line look best in the middle of one panel */
  const middleOf = (of: SheetBase): Gauss => {
    const [l, r, b, t] = extent(of, most[of]);
    const line = of === 'two' || of === 'minustwo';
    return [(l + r) / 2 - (line ? 0.5 / cell : 0), (b + t) / 2];
  };
  const survey = () => {
    centre = middleOf(base);
    const corner: Gauss = [Math.floor(centre[0] - cols / 2) + 1, Math.floor(centre[1] - lines / 2) + 1];
    numbers = Int32Array.from(surveySheet(base, ...corner, cols, lines));
    own.uWindow.value.set(...corner, cols, lines);
    own.uCentre.value.set(...centre, cell);
  };
  /** Note for every place how many digits its number has, and which copy of the shape it belongs to */
  let arranged = '';
  const arrange = (digits: number) => {
    const name = `${base} ${digits}`;
    if (name === arranged) return;
    arranged = name;
    const { digits: of } = RULES[base];
    const whole = of ** digits;
    const [l, r, b, t] = extent(base, digits);
    const copies = new Map<number, { colour: number; far: number }>();
    for (const n of numbers) {
      const m = Math.floor(n / whole);
      if (m < 1 || copies.has(m)) continue;
      const [x, y] = leafPlace(base, m * whole);
      // Measured on the sheet, so that the nearest come first
      copies.set(m, { colour: copyColour(base, m), far: Math.hypot(x / (r - l + 4), y / (t - b + 4)) });
    }
    const order = [...copies.keys()].sort((p, q) => copies.get(p)!.far - copies.get(q)!.far);
    const ring = new Map(order.map((m, i) => [m, Math.floor((4 * i) / order.length)]));
    numbers.forEach((n, k) => {
      const m = n < 0 ? 0 : Math.floor(n / whole);
      sheetData[4 * k] = n;
      sheetData[4 * k + 1] = n > 0 ? rowOf(base, n).length : 1;
      sheetData[4 * k + 2] = m ? copies.get(m)!.colour : 0;
      sheetData[4 * k + 3] = m ? ring.get(m)! : 9;
    });
    sheet.needsUpdate = true;
  };
  survey();
  arrange(home);

  const world = (at: Gauss): THREE.Vector3 => {
    const u = clamp((at[0] - centre[0]) * cell, -panels / 2, panels / 2), v = (at[1] - centre[1]) * cell;
    const t = u + panels / 2, i = Math.min(panels - 1, Math.floor(t));
    return new THREE.Vector3(u * flat, v, lean * (i % 2 ? 0.5 - (t - i) : t - i - 0.5));
  };
  const onScreen = (p: THREE.Vector3) => { const v = p.clone().project(camera); return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h }; };

  // ---- what is shown now
  let free = calm;
  let clock = 0;
  const now = { digits: calm ? home : 2, count: calm ? 2 ** home : 0, goal: 2 ** home, flight: null as Flight | null, rings: calm ? 4 : 0, dark: calm ? 1 : 0, show: 1, sum: 0 };
  const want = { around: false, running: false, next: null as SheetBase | null };
  const light = { x: 0, y: 0, toX: 0, toY: 0 };
  let pick: { n: number; at: Gauss; path: Arrow[]; drawn: number } | null = null;
  const unit = () => RULES[base].digits;
  const digitsNow = () => Math.max(1, rowOf(base, Math.max(now.count, 1) - 1).length);
  const full = () => now.count === unit() ** digitsNow() || now.count === 1;

  const drop = () => { now.flight = null; };
  /** Take the shapes round the first one away: they belong to one number of digits */
  const clear = () => { now.rings = 0; now.dark = 0; want.around = false; if (now.flight && now.flight.ring >= 0) drop(); };
  const setCount = (n: number) => { now.count = n; if (now.goal < n) now.goal = n; };

  const advance = (dt: number) => {
    const limit = unit() ** most[base];
    if (want.next) {
      now.show = calm ? 0 : Math.max(0, now.show - dt * 3);
      if (now.show > 0) return;
      base = want.next;
      want.next = null;
      survey();
      arrange(most[base]);
      clear();
      drop();
      now.count = 1;
      now.goal = unit() ** most[base];
    }
    now.show = calm ? 1 : Math.min(1, now.show + dt * 3);
    if (calm) { now.count = now.goal; drop(); }
    if (now.flight) {
      const big = Math.sqrt(now.flight.high - now.flight.low);
      const long = now.flight.ring >= 0 ? 1.1 : now.flight.sway ? 0.8 : clamp(0.62 + big / 150, 0.62, 1.7);
      now.flight.done += dt / long;
      if (now.flight.done >= 1) {
        if (now.flight.ring >= 0) now.rings = now.flight.ring + 1;
        else setCount(now.flight.high);
        drop();
      }
      return;
    }
    if (want.running) {
      now.sum += dt * Math.max(2.5, now.count * 0.42);
      const add = Math.floor(now.sum);
      now.sum -= add;
      if (add === 1 && now.count < 24) now.flight = { ...leafFlight(now.count, 0, cell), done: 0.35 };
      else setCount(Math.min(limit, now.count + add));
      if (now.count >= limit) want.running = false;
      now.goal = now.count;
      return;
    }
    if (now.count < now.goal) {
      const top = unit() ** digitsNow();
      if (now.count === 1 || now.count % (top / unit()) === 0) {
        const c = copyFlight(base, now.count, 0, cell, rise);
        if (c.high <= now.goal) { now.flight = c; return; }
      }
      setCount(Math.min(now.goal, top, now.count + Math.max(1, Math.ceil((top / 0.8) * dt))));
      return;
    }
    if (full()) {
      if (now.rings > 0 || want.around) arrange(digitsNow());
      if (want.around) {
        if (calm) now.rings = 4;
        else if (now.rings < 4) { now.flight = { low: 0, high: 0, ring: now.rings, from: [0, 0], rise: rise * 0.7, sway: 0, done: 0 }; return; }
      }
      const to = want.around ? 0 : 1;
      now.dark = calm ? to : now.dark + clamp(to - now.dark, -dt * 0.9, dt * 0.9);
    }
  };

  // ---- where the eye is
  const sway = { azim: 0, elev: 0 };
  const box = (k: number) => {
    const low = Math.floor(k), t = k - low;
    const [a, b] = [extent(base, Math.max(1, low)), extent(base, Math.max(1, Math.min(low + 1, most[base])))];
    return a.map((v, i) => v + (b[i] - v) * smooth(t));
  };
  const frame = () => {
    const wide = size.w / size.h;
    const [l, r, b, t] = box(now.digits);
    // The words keep their size in a low window, so the screen makes room for them
    const clear = clamp(1 - 345 / size.h, 0.3, 0.585);
    const roomy = small ? 1.10 : 1.0;
    const near = Math.max(((t - b + 1.3) * cell * roomy) / ((small ? 0.44 : Math.min(0.545, clear)) * 2 * TAN), ((r - l + 1.5) * cell * roomy) / ((small ? 0.90 : 0.74) * 2 * TAN * wide));
    const line = base === 'two' || base === 'minustwo';
    const wholeScreen = small ? (panels * flat) / (0.965 * 2 * TAN * wide) : Math.max((2 * tall) / (clear * 2 * TAN), (panels * flat + 0.9) / (0.97 * 2 * TAN * wide));
    const pull = base === 'five' ? 0.8 : 1.6;
    const back = line ? 0 : smooth((now.digits - (most[base] - pull)) / pull);
    const far = Math.exp(Math.log(Math.min(near, wholeScreen)) * (1 - back) + Math.log(wholeScreen) * back);
    const look = world([(l + r) / 2, (b + t) / 2]).multiplyScalar(1 - back);
    const idle = calm ? 0 : Math.sin(clock * 0.09 + 0.6);
    const glide = free ? 0 : 0.20 * (smooth((clock - TIMES.copy) / 6) - smooth((clock - TIMES.grand - 1) / 9));
    sway.azim = (small ? 0.05 : 0.09) * idle - 0.02 + glide + light.x * 0.10;
    sway.elev = 0.055 + (1 - back) * 0.05 + light.y * 0.03;
    camera.position.set(look.x + far * Math.sin(sway.azim) * Math.cos(sway.elev), look.y + far * Math.sin(sway.elev), look.z + far * Math.cos(sway.azim) * Math.cos(sway.elev));
    camera.near = Math.max(0.01, far * 0.1);
    camera.far = far * 4 + 10;
    camera.lookAt(look);
    const down = small ? -0.06 : 32 / size.h;
    camera.setViewOffset(size.w, size.h, 0, -size.h * down, size.w, size.h);
    camera.updateMatrixWorld();
    return far;
  };

  const matrix = new THREE.Matrix4();
  const showFlight = (f: Flight | null) => {
    if (!f) { own.uFly.value.set(0, 0, -1, -1); return; }
    const t = clamp(f.done, 0, 1);
    const move = 1 - smooth(f.sway ? t * 1.04 : clamp((t - 0.12) / 0.80, 0, 1));
    const high = f.sway ? (1 - smooth(t)) * f.rise : f.ring >= 0 ? f.rise * (1 - smooth(t)) : f.rise * Math.sin(Math.PI * Math.pow(smooth(t), 0.9));
    const stir = f.sway ? Math.sin(t * 7.5) * (1 - t) : 0;
    own.uFly.value.set(f.low, f.high, Math.max(0, high), f.ring >= 0 ? f.ring : -1);
    own.uDrift.value.set(f.from[0] * move + stir * 0.35, f.from[1] * move, stir * 0.5, f.sway ? (1 - t) * 0.9 : Math.sin(Math.PI * t));
    const at = f.sway ? leafPlace(base, f.low) : [0, 0];
    own.uPivot.value.set(at[0], at[1]);
  };
  const ink = (arrows: Arrow[]) => {
    own.uArrows.value = Math.min(arrows.length, ARROWS);
    arrows.slice(0, ARROWS).forEach((a, i) => { own.uArrow.value[i].set(...a.from, ...a.to); own.uInk.value[i] = a.ink; });
  };

  const draw = (dt: number) => {
    const far = frame();
    shared.uEye.value.copy(camera.position);
    shared.uTime.value = calm ? 4 : clock;
    own.uPixel.value = (2 * TAN) / stage.rows;
    own.uUnproject.value.copy(camera.projectionMatrix).multiply(matrix.copy(camera.matrixWorldInverse).setPosition(0, 0, 0)).invert();
    // The light wanders from side to side, and a little up and down
    const drift = calm ? -0.62 : Math.sin(clock * 0.13 - 0.9);
    // Close to the leaves it stays where their wrinkles catch it
    const early = base === 'dragon' ? 1 - smooth((now.digits - 9.5) / 3) : base === 'five' ? 1 - smooth((now.digits - 3) / 1.6) : 1;
    own.uHush.value = early * clamp(now.rings, 0, 1);
    shared.uLamp.value.set((-0.9 + 1.6 * drift) * (1 - early) + early * (-0.95 + 0.35 * Math.sin(clock * 0.55)) + light.x * 2.6, 0.55 + 0.25 * Math.sin(clock * 0.09) + light.y * 1.2, 2.5);
    const flicker = calm ? 1 : 1 + 0.05 * Math.sin(clock * 7.3) * Math.sin(clock * 3.1) + 0.03 * Math.sin(clock * 13.7);
    shared.uGlow.value.set((9.5 - 1.5 * early) * now.show + 0.02, 1.25 * flicker);
    own.uLaid.value.set(now.count, full() && now.goal <= now.count ? unit() ** digitsNow() : 1e9, now.rings, now.dark);
    own.uHome.value = most[base];
    if (!free) own.uLaid.value.y = 2 ** home;
    showFlight(now.flight);
    fleckOwn.uRows.value = stage.rows / (2 * TAN);
    fleckOwn.uShow.value = smooth((now.digits - home + 2.5) / 2) * (base === 'dragon' || base === 'five' ? 1 : 0);

    const px = (size.h / (2 * TAN * far)) * cell; // how large a leaf looks
    if (free) {
      if (pick) {
        pick.drawn = calm ? 99 : pick.drawn + dt * Math.max(4.5, pick.path.length / 1.6);
        pick.path.forEach((a, i) => { a.ink = smooth(pick!.drawn - i); });
        ink(pick.path);
        own.uRing.value.set(...pick.at, clamp(pick.drawn - pick.path.length + 1, 0, 1), px > 30 ? px * 0.30 * (stage.rows / size.h) : 9 * (stage.rows / size.h));
      } else { own.uArrows.value = 0; own.uRing.value.z = 0; }
      for (let i = 0; i < NAMED; i++) panel.name(i, '', 0, 0, 0);
    } else {
      const seen = lesson(clock);
      ink(seen.arrows);
      own.uRing.value.set(...EXAMPLE_PLACE, seen.ring, px * 0.30 * (stage.rows / size.h));
      seen.names.forEach(({ at, seen: clear_ }, i) => { const p = onScreen(world(at)); panel.name(i, WORTHS[i], p.x, p.y, clear_); });
    }
    // Words on the leaves make room for the arrows
    const aside = free ? 0 : smooth((clock - TIMES.place - 2.4) / 0.8) * (1 - smooth((clock - TIMES.copy + 0.8) / 0.7));
    const inked = smooth((px - 46) / 24) * (1 - aside);
    for (let n = 0; n < INKED; n++) {
      const lies = n < now.count && inked > 0 && now.show > 0.9;
      if (!lies) { panel.ink(n, '', 0, 0, 1, 0); continue; }
      const at = leafPlace(base, n);
      const words = digitsOf(base, n);
      const p = onScreen(world([at[0], at[1] - 0.24]));
      panel.ink(n, words, p.x, p.y, Math.min(px * 0.20, (px * 1.25) / Math.max(words.length, 3)), inked * 0.92);
    }
  };

  const tell = () => {
    if (free) {
      panel.set({ base: want.next ?? base, digits: digitsNow(), most: most[want.next ?? base], running: want.running, around: want.around });
      if (pick) panel.read(...found(base, pick.n, pick.at), true);
      else panel.read(...counted(base, now.count, digitsNow(), full()), true);
      return;
    }
    const t = clock;
    if (t > TIMES.rule && t < TIMES.copy - 0.3) panel.read(digitsOf('dragon', EXAMPLE), '(i − 1)³ + (i − 1)² + 1 = 3', true);
    else if (t > TIMES.copy) panel.read(...counted('dragon', now.count, digitsNow(), full()), true);
    else panel.read('', '', false);
  };

  // ---- the visitor
  const begin = () => {
    if (free) return;
    const early = clock < TIMES.round;
    free = true;
    say(INVITE);
    now.goal = 2 ** home;
    if (early) { clear(); if (now.count < 1) { now.count = 1; drop(); } if (now.flight?.sway) drop(); } else if (now.rings < 4) { now.rings = 4; drop(); }
    panel.show();
    panel.dim(1);
  };
  const forget = () => { pick = null; };
  /** Finish at once what is still in the air */
  const settle = () => { if (now.flight && now.flight.ring < 0) setCount(now.flight.high); drop(); };
  const goTo = (n: number) => { settle(); want.running = false; clear(); forget(); if (n < now.count) { now.count = n; } now.goal = n; };
  const choose = (n: number, at: Gauss) => {
    pick = { n, at, path: pathOf(base, n), drawn: 0 };
    say(foundSay(base, n, n < now.count));
  };
  const panel = createPanel(container, small, {
    base(to) { begin(); want.running = false; forget(); if (to !== base || now.goal !== unit() ** most[base]) want.next = to; say(BASES.find((b) => b.id === to)!.say); },
    digits(to) { begin(); goTo(unit() ** to); say(SLIDE(to, unit() ** to)); },
    step(by) {
      begin();
      const n = clamp(now.count + by, 1, unit() ** most[base]);
      if (n === now.count) return;
      goTo(by > 0 ? now.count : n);
      if (by > 0) { if (calm) { now.count = now.goal = n; } else { now.goal = n; now.flight = leafFlight(n - 1, 0, cell); } }
      say(stepped(base, n));
    },
    run() {
      begin();
      if (want.running) { want.running = false; now.goal = now.count; return; }
      const fresh = now.count >= unit() ** most[base];
      goTo(fresh ? 1 : now.count);
      if (calm) { now.count = now.goal = Math.min(unit() ** most[base], now.count * 2); say(stepped(base, now.count)); return; }
      want.running = true;
      now.sum = 0;
      say(RUNNING);
    },
    copy() {
      begin();
      settle();
      const top = unit() ** digitsNow();
      const whole = full();
      const limit = unit() ** most[base];
      // When the sheet is full, take the last digit away first and lay it again
      goTo(whole && now.count >= limit ? limit / unit() : now.count);
      now.goal = whole ? Math.min(limit, now.count * unit()) : top;
      say(copied(base));
    },
    around() {
      begin();
      want.running = false;
      if (now.goal === now.count && !full()) now.goal = unit() ** digitsNow();
      want.around = !want.around;
      say(want.around ? ROUND[base] : ALONE);
    },
  });
  if (calm) { panel.show(); panel.dim(1); say(STILL); }

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (!free && clock > TIMES.over + 0.7) begin();
    const soft = calm ? 1 : 1 - Math.exp(-dt * 5);
    light.x += (light.toX - light.x) * soft;
    light.y += (light.toY - light.y) * soft;
    if (free) {
      advance(dt);
      const to = Math.min(most[base], Math.max(1, digitsNow() + (now.flight && now.flight.ring < 0 && !now.flight.sway ? 1 : 0)));
      now.digits = calm ? to : now.digits + (to - now.digits) * (1 - Math.exp(-dt * 2.6));
    } else {
      const s = film(clock, home, cell, rise);
      [now.count, now.flight, now.digits, now.rings, now.dark] = [s.count, s.flight, s.digits, s.rings, s.dark];
      panel.dim((clock - TIMES.rule) / 1.5);
    }
    draw(dt);
    tell();
  });

  /** The place on the sheet under the finger */
  const under = (x: number, y: number): Gauss | null => {
    const ray = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    for (let i = 0; i < panels; i++) {
      const way = i % 2 ? -1 : 1;
      const face = new THREE.Vector3(-lean * way, 0, flat);
      const foot = new THREE.Vector3((i - panels / 2) * flat, 0, -0.5 * lean * way);
      const p = ray.clone().multiplyScalar(foot.sub(camera.position).dot(face) / ray.dot(face)).add(camera.position);
      const u = p.x / flat;
      if (u < i - panels / 2 || u > i + 1 - panels / 2 || Math.abs(p.y) > tall) continue;
      return [Math.round(u / cell + centre[0]) + 0, Math.round(p.y / cell + centre[1]) + 0];
    }
    return null;
  };
  let entered = false;
  let walk = 0;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const by = e.key === '+' || e.key === '=' ? 1 : e.key === '-' ? -1 : 0;
    if (!by) return;
    begin();
    const to = clamp(digitsNow() + by, 1, most[base]);
    goTo(unit() ** to);
    say(SLIDE(to, unit() ** to));
  };
  const point = () => { entered = false; };
  container.addEventListener('pointerdown', point);
  container.addEventListener('keydown', keys);

  return {
    drag(dx, dy) {
      begin();
      light.toX = clamp(light.toX + (dx / size.w) * 2.4, -1, 1);
      light.toY = clamp(light.toY - (dy / size.h) * 2.4, -1, 1);
    },
    tap(x, y) {
      begin();
      if (want.next) return;
      if (entered) {
        // The keyboard walks through the leaves in long steps that never settle into a pattern
        entered = false;
        walk = (walk + 0.6180339887) % 1;
        const n = Math.floor(walk * now.count);
        choose(n, leafPlace(base, n));
        return;
      }
      const at = under(x, y);
      if (!at) { forget(); say(INVITE); return; }
      const n = leafAt(base, ...at);
      if (n < 0) { forget(); say(nobody(base)); return; }
      choose(n, at);
    },
    hover(at) { container.style.cursor = at && free && under(at.x, at.y) ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('pointerdown', point);
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      foil.dispose();
      sheet.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
