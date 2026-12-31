import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { joining } from '@/lib/thermo/snow-entropy';
import { climateAt, DRIEST, fold, ICE, MOISTEST, SnowCrystal } from '@/lib/thermo/snow-growth';
import { COPY_FRAGMENT, KEEP_FRAGMENT, PAST_FRAGMENT, ROOM_FRAGMENT, SHEET_FRAGMENT, SPECK_FRAGMENT, SPECK_VERTEX } from './shaders';
import { ARMS, GROWN_AT, HEAT, TOUCH_HINT } from './words';

/** Size of a cell in the scene */
const CELL = 0.01;
/** Pixels of ice per CSS pixel, where the device can */
const FINEST = 2;
/** Milliseconds of each picture that the growth may take */
const BUDGET = 4.5;
/** Cells that an arm grows in a second, after the opening */
const PACE = 13;
/** Seconds that a finished crystal stays */
const REST = 18;
/** Cells from the middle that the picture always holds, so that a new crystal starts out small */
const CLOSEST = 34;
/** The control leaves out −10 °C to −3 °C, where real crystals are columns and needles that a flat model cannot draw */
const GAP = { cold: -10, warm: -3 };
const COLDEST = -20;
const WARMEST = 3;

interface Weather { from: number; celsius: number; excess: number }
const openingWeather = (size: number): Weather[] => [
  { from: 0, celsius: -19, excess: 0.23 }, { from: 44, celsius: -15, excess: 0.2 }, { from: size * 0.72, celsius: -19, excess: 0.23 },
];

const pick = (a: number, b: number) => a + (b - a) * Math.random();
/** Air that changes three or four times while a crystal falls through it */
function chance(size: number): Weather[] {
  const plates = (): number => (Math.random() < 0.5 ? pick(-20, -18.8) : pick(-11, -10));
  const list = [{ from: 0, celsius: plates(), excess: pick(0.18, 0.28) }];
  let branching = true;
  for (let from = pick(16, 62); from < size * 0.85; from += pick(35, 110)) {
    list.push(branching ? { from, celsius: pick(-16, -14), excess: pick(0.13, 0.28) } : { from, celsius: plates(), excess: pick(0.2, 0.3) });
    branching = !branching;
  }
  return list;
}

const signed = (v: number, digits: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(digits)}`;
const degrees = (c: number) => `${Math.round(c) < 0 ? '−' : ''}${Math.abs(Math.round(c))} °C`;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.45, threshold: 0.75 }, sharpness: { max: 1.75, min: 0.7 }, glow: 0.12,
  });
  if (!stage) return null;
  const { renderer, camera, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  const GROWN = small ? 190 : 255;
  const reach = Math.round(GROWN * 1.6);
  const fine = small ? 1024 : 1536;

  // ---- the ice: a sheet with its thickness and slope, and what froze when
  const sheet = new THREE.WebGLRenderTarget(fine, fine, {
    count: 2, type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  let crystal = new SnowCrystal(reach, climateAt(-19, 0.23));
  const { width, height } = crystal;
  const looks = new Float32Array(width * height * 4);
  const depth = new Uint8Array(width * height);
  const cells = new THREE.DataTexture(looks, width, height, THREE.RGBAFormat, THREE.FloatType);
  const span = { value: 20 };
  const paper = new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: SHEET_FRAGMENT, glslVersion: THREE.GLSL3, depthTest: false,
    uniforms: { uSpan: span, uAspect: { value: 1 }, uCells: { value: cells }, uReach: { value: reach }, uNow: { value: 0 }, uFade: { value: 100 }, uMarks: { value: new THREE.Vector4() }, uDeep: { value: 7 }, uRise: { value: 3.6 } },
  });
  const easel = new THREE.Scene();
  easel.add(screenFiller(paper));

  // What is behind the crystal, to be seen through it
  const behind = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const backstage = new THREE.Scene();
  const lamp = { value: new THREE.Vector2() };
  const mirror = { uMirror: { value: new THREE.Vector3() }, uAcross: { value: new THREE.Vector3() } };
  const uniforms = {
    uSheet: { value: sheet.textures[0] }, uStory: { value: sheet.textures[1] }, uBehind: { value: behind.texture }, uBack: { value: 1 }, uFull: { value: 0 }, uSweep: { value: new THREE.Vector2() }, uSpan: span, uLamp: lamp, ...mirror,
    uAspect: { value: 1 }, uLook: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3() }, uTan: { value: 0.3 }, uShift: { value: 0 },
    uTexel: { value: 0.1 }, uPixel: { value: 1 }, uShow: { value: 0 }, uRing: { value: 0 }, uRingLight: { value: 0 }, uDrop: { value: 0 }, uWarm: { value: 1 },
  };
  const booth = new THREE.Scene();
  booth.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: ROOM_FRAGMENT, uniforms, depthTest: false })));
  const finer = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const copy = { uFine: { value: finer.texture }, uAspect: uniforms.uAspect, uStep: { value: new THREE.Vector2() } };
  const flat = { depthTest: false, depthWrite: false, transparent: true } as const;
  const show = (object: THREE.Object3D, order: number) => { object.frustumCulled = false; object.renderOrder = order; stage.scene.add(object); };
  show(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: COPY_FRAGMENT, uniforms: copy, ...flat, transparent: false })), 0);

  // ---- the crystal before this one, on its way out
  const kept = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const album = new THREE.Scene();
  album.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: KEEP_FRAGMENT, uniforms: { uFine: copy.uFine, uAspect: uniforms.uAspect }, depthTest: false })));
  const past = { uKept: { value: kept.texture }, uFrom: { value: new THREE.Vector2() }, uGone: { value: 1 }, uAspect: uniforms.uAspect };
  const leaving = screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: PAST_FRAGMENT, uniforms: past, ...flat,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  leaving.visible = false;
  show(leaving, 1);
  const place = new THREE.Vector3();

  // ---- water molecules and warmth near the ice, and ice dust far behind
  const lens = { uFocus: { value: 5 }, uSharp: { value: 1 }, uBlur: { value: 16 }, uSide: { value: 1 } };
  const specks = (count: number, uniforms_: typeof lens) => {
    const [at, look] = [new Float32Array(count * 3), new Float32Array(count * 4)];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aLook', new THREE.BufferAttribute(look, 4).setUsage(THREE.DynamicDrawUsage));
    const seenAs = (uniforms__: typeof lens) => new THREE.Points(geometry, new THREE.ShaderMaterial({
      vertexShader: SPECK_VERTEX, fragmentShader: SPECK_FRAGMENT, uniforms: uniforms__, ...flat, blending: THREE.AdditiveBlending,
    }));
    const points = seenAs(uniforms_);
    return { at, look, points, seenAs, changed() { geometry.attributes.position.needsUpdate = geometry.attributes.aLook.needsUpdate = true; } };
  };
  const DUST = small ? 26 : 84;
  const dust = specks(DUST, { uFocus: { value: 1 }, uSharp: lens.uSharp, uBlur: { value: small ? 20 : 34 }, uSide: { value: 0 } });
  const seeds = Array.from({ length: DUST }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  dust.points.frustumCulled = false;
  backstage.add(dust.points);
  const COUNT = small ? 1000 : 2400;
  const air = specks(COUNT, lens);
  const speed = new Float32Array(COUNT * 3);
  const age = new Float32Array(COUNT);
  const life = new Float32Array(COUNT);
  const warm = new Uint8Array(COUNT);
  show(air.points, 3);
  const farAir = air.seenAs({ ...lens, uSide: { value: -1 } });
  farAir.frustumCulled = false;
  backstage.add(farAir);

  let shown = CLOSEST; // cells from the middle that the picture has to hold
  const wander = (i: number, fresh: boolean) => {
    const [turn, far] = [Math.random() * 2 * Math.PI, Math.sqrt(Math.random()) * 2.5 * shown];
    air.at.set([Math.cos(turn) * far * CELL, Math.sin(turn) * far * 0.8 * CELL, pick(-1, 1) * Math.abs(pick(-1, 1)) * 0.75 * shown * CELL], i * 3);
    speed.fill(0, i * 3, i * 3 + 3);
    warm[i] = 0;
    life[i] = pick(4, 9);
    age[i] = fresh ? pick(0, life[i]) : 0;
  };
  for (let i = 0; i < COUNT; i++) wander(i, true);
  let nextWarm = 0;
  /** Heat leaves from here */
  const release = (x: number, y: number, z: number, i = nextWarm++ % COUNT) => {
    const push = shown * CELL * 0.16;
    const away = Math.hypot(x, y) || 1;
    air.at.set([x, y, z], i * 3);
    speed.set([(x / away) * push + pick(-1, 1) * push, (y / away) * push + pick(-1, 1) * push, pick(-1, 1) * push * 1.4], i * 3);
    warm[i] = 1;
    age[i] = 0;
    life[i] = pick(1.8, 3.6);
  };
  /** The cell of the wedge under a place on the crystal's plane */
  const cellAt = (x: number, y: number) => {
    const r = (y / CELL) * 1.1547005;
    const [q0, r0] = [Math.round(x / CELL - r / 2), Math.round(r)];
    const [q, w] = fold(q0, r0);
    return q + w > reach ? -1 : crystal.at(q, w);
  };
  const drift = (dt: number) => {
    const kick = shown * CELL * 0.3 * Math.sqrt(dt);
    const calmer = Math.exp(-dt * 1.6);
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3;
      age[i] += dt;
      if (age[i] > life[i]) wander(i, false);
      for (let j = 0; j < 3; j++) {
        speed[k + j] = speed[k + j] * calmer + pick(-1, 1) * kick;
        air.at[k + j] += speed[k + j] * dt;
      }
      if (!warm[i] && growing && Math.abs(air.at[k + 2]) < 0.05 * shown * CELL) {
        const c = cellAt(air.at[k], air.at[k + 1]);
        if (c >= 0 && crystal.kind[c] === ICE) release(air.at[k], air.at[k + 1], air.at[k + 2], i);
      }
      const t = age[i] / life[i];
      const bright = Math.min(1, t * 8) * (1 - t);
      const own = 0.35 + 0.65 * ((i * 0.618034) % 1) ** 2;
      const w = warm[i] ? bright * (0.5 + 0.9 * uniforms.uWarm.value) : 0;
      if (warm[i]) air.look.set([1.9 * w, 0.95 * w * (1 - 0.55 * t), 0.22 * w, small ? 1.8 : 2.4], i * 4);
      else air.look.set([0.42 * bright * own, 0.66 * bright * own, 1.05 * bright * own, 1.5 + own], i * 4);
    }
    air.changed();
  };

  // ---- the words under the picture
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  // In the corner on a wide screen, and in the middle on a narrow one
  const corner = !small && container.clientWidth > container.clientHeight * 1.2;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${corner
    ? 'radial-gradient(22rem 13rem at 5rem calc(100% - 4rem),rgb(4 5 12/.7),rgb(4 5 12/.45) 50%,transparent)'
    : 'radial-gradient(96vw 10rem at 50% calc(100% - 5rem),rgb(4 5 12/.75),rgb(4 5 12/.5) 55%,transparent)'}`;
  const panel = document.createElement('div');
  panel.style.cssText = `position:absolute;${corner ? 'left:4.6rem;bottom:1.5rem;align-items:flex-start' : 'left:0;right:0;bottom:4.2rem;align-items:center'};display:flex;flex-direction:column;pointer-events:none;font:italic 1rem/1.45 Georgia,serif;color:rgb(255 255 255/.85);text-shadow:0 0 6px rgb(4 5 12),0 0 14px rgb(4 5 12);font-variant-numeric:tabular-nums;white-space:pre-line;transition:opacity 1.5s;opacity:0`;
  const readout = document.createElement('div');
  const ledger = document.createElement('div');
  ledger.style.cssText = `font-size:.9rem;color:rgb(255 255 255/.62);text-align:${corner ? 'left' : 'center'}`;
  readout.style.textAlign = ledger.style.textAlign;
  panel.append(readout, ledger);
  if (touch) {
    // Fingers that move up and down scroll the page, so there the moisture has buttons
    const pair = document.createElement('div');
    pair.style.cssText = 'display:flex;gap:.6rem;margin-top:.3rem';
    for (const [text, by] of [['Drier', -0.07], ['Moister', 0.07]] as const) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.4rem 1rem;background:rgb(4 5 12/.5);border:1px solid rgb(255 255 255/.18);font:inherit;font-size:.95rem;color:rgb(255 255 255/.8)';
      for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
      b.addEventListener('click', () => steer(0, by));
      pair.append(b);
    }
    panel.append(pair);
  }
  container.append(shade, panel);
  const write = (to: HTMLElement, text: string) => { if (to.textContent !== text) to.textContent = text; };

  // ---- the weather, the growth, and what becomes of a crystal
  let plan = openingWeather(GROWN);
  let celsius = plan[0].celsius;
  let excess = plan[0].excess;
  let wanted: { track: number; excess: number } | null = null; // what the visitor asked for
  const toTrack = (c: number) => (c <= GAP.cold ? c : c - (GAP.warm - GAP.cold));
  const fromTrack = (t: number) => (t <= GAP.cold ? t : t + (GAP.warm - GAP.cold));
  let history: [number, number][] = [[0, celsius]]; // step, and the temperature from then on
  let phases = [Math.random(), Math.random(), Math.random()];
  let growing = false;
  let opened = calm; // the opening is over, or the visitor has taken over
  let idle = 0; // seconds since it was full grown
  let later = 0; // steps that would have been taken since then, for the warmth to fade by
  let steady = 40; // steps for an arm to grow by one cell, lately
  let owed = 0;
  let water = 0; // meltwater, as mass in the model
  let drop = 0; // radius of the drop
  let ring = 0; // seconds the outline still shows
  let touched = -1e3;
  let now = 0;
  let taps = 0;
  let skipped = false;
  let hinted = false;
  let changed = false; // the visitor has moved the air since this crystal began
  let stale = true;
  let pictured = 0; // radius of the crystal in the picture
  let pending = false; // with reduced motion: the next one is being worked out
  let thawed = false;

  const draw = () => {
    const { kind, ice, film, joined, line, climate } = crystal;
    // A young plate has narrow sloping rims. Later the wide arms need to be round all the way in.
    const full = smooth((crystal.radius - 60) / (GROWN * 0.55));
    const deepest = 7 + 7 * full;
    crystal.depths(depth, Math.ceil(deepest));
    paper.uniforms.uDeep.value = deepest;
    paper.uniforms.uRise.value = 3.6 + 2.8 * full;
    uniforms.uFull.value = full;
    const most = Math.min(reach, crystal.radius + 3);
    looks.fill(0);
    for (let r = 0; 2 * r <= most; r++) for (let q = r; q + r <= most; q++) {
      const i = crystal.at(q, r);
      const solid = kind[i] === ICE;
      // A cell about to join shows a little already, so that the edge moves smoothly
      looks[i * 4] = solid ? 1 + Math.min(depth[i], deepest) : Math.min(0.4, (0.4 * film[i]) / climate.beta);
      looks[i * 4 + 1] = solid ? ice[i] : 0.5;
      looks[i * 4 + 2] = solid ? joined[i] : crystal.steps;
      looks[i * 4 + 3] = solid ? line[i] : crystal.radius;
    }
    cells.needsUpdate = true;
    pictured = crystal.radius;
    span.value = crystal.radius * 1.28 + 14;
    paper.uniforms.uNow.value = crystal.steps + later;
    renderer.setRenderTarget(sheet);
    renderer.render(easel, camera);
    renderer.setRenderTarget(null);
  };
  const mark = () => paper.uniforms.uMarks.value.set(pick(5, 10), pick(17, 26), pick(1.2, 3.2), pick(0, 6));
  mark();
  /** Let the present crystal go, and begin another at a place on the plane, in cells from the middle of this one */
  const sow = (x = 0, y = 0) => {
    if (!calm && crystal.radius + drop > 4) {
      kept.setSize(finer.width >> 1, finer.height >> 1);
      renderer.setRenderTarget(kept);
      renderer.render(album, camera);
      renderer.setRenderTarget(null);
      spot.copy(place).project(camera);
      past.uFrom.value.set(spot.x * camera.aspect, spot.y);
      past.uGone.value = 0;
    }
    mark();
    place.set(place.x - x * CELL, place.y - y * CELL, 0);
    crystal = new SnowCrystal(reach, climateAt(celsius, excess));
    if (!wanted) { plan = chance(GROWN); [celsius, excess] = [plan[0].celsius, plan[0].excess]; }
    history = [[0, celsius]];
    phases = phases.map(Math.random);
    idle = later = owed = water = drop = 0;
    steady = 40;
    ring = 0;
    stale = !calm;
    changed = false;
    if (calm) finish();
  };
  /**
   * With reduced motion a crystal is there all at once. It takes a few seconds to work out, a little
   * for each picture, and meanwhile the one before it stays, or at first a young plate.
   */
  function finish() {
    if (pictured < 4) {
      grow(1, 1e9, 40);
      settle();
    }
    pending = true;
  }
  /** Show the crystal as it now is, and the air round it */
  function settle() {
    draw();
    shown = holds();
    growing = true;
    for (let i = 0; i < COUNT; i++) wander(i, true);
    for (let i = 0; i < 40; i++) drift(1 / 30);
  }
  const holds = () => Math.max(CLOSEST, pictured * (1 + 0.22 * smooth(1 - pictured / GROWN)), drop * 2.6);
  const settleWeather = (dt: number) => {
    let [c, m] = [celsius, excess];
    if (wanted) {
      [c, m] = [fromTrack(wanted.track), wanted.excess];
      // No air is quite steady, so the same settings never give the same crystal
      if (c < -1) {
        const wave = (k: number) => Math.sin(crystal.radius / (14 + 9 * phases[k]) + 40 * phases[k + 1]);
        c = Math.max(c < GAP.warm - 1 ? COLDEST : GAP.warm, Math.min(c < GAP.warm - 1 ? GAP.cold : -0.5, c + 0.9 * wave(0)));
        m = Math.max(DRIEST, m + 0.035 * wave(1));
      }
    }
    else for (const w of plan) if (crystal.radius >= w.from) [c, m] = [w.celsius, w.excess];
    // Across the gap in the control there is nothing to pass through
    const ease = calm || (c > GAP.cold) !== (celsius > GAP.cold) ? 1 : Math.min(1, dt * 3);
    celsius += (c - celsius) * ease;
    excess += (m - excess) * ease;
    if (Math.abs(celsius - history[history.length - 1][1]) > 0.4) history.push([crystal.steps, celsius]);
    if (celsius < 0) crystal.setClimate(climateAt(celsius, excess));
  };
  /** Take steps until an arm has grown by so many cells, or the time for this picture is up */
  function grow(by: number, budget = BUDGET, until = GROWN) {
    owed = Math.min(owed + by * steady, steady * 4 + 40);
    const start = performance.now();
    while ((calm || owed >= 1) && crystal.radius < until && performance.now() - start < budget) {
      const before = crystal.radius;
      if (calm && !wanted) settleWeather(1);
      crystal.step();
      owed--;
      since++;
      if (crystal.radius > before) { steady += (Math.min(260, since) - steady) * 0.25; since = 0; }
    }
    if (!calm) stale = true;
  }
  let since = 0;
  function steer(warmer: number, moister: number) {
    if (!wanted) wanted = { track: toTrack(celsius), excess };
    const before = wanted.track;
    wanted.track = Math.min(toTrack(WARMEST), Math.max(COLDEST, wanted.track + warmer));
    wanted.excess = Math.min(MOISTEST, Math.max(DRIEST, wanted.excess + moister));
    touched = now;
    opened = true;
    changed = true;
    if (!skipped && before <= GAP.cold !== wanted.track <= GAP.cold) {
      skipped = true;
      say('From −10 to −3 °C this jumps, because there most real snow grows as columns and needles, and this model is flat.');
    } else if (fromTrack(before) <= 0 !== fromTrack(wanted.track) <= 0) {
      say(fromTrack(wanted.track) > 0
        ? 'Above 0 °C, ice in moist air melts. It takes heat back in, thin branches first, and surface tension pulls the water into a drop.'
        : 'Back below 0 °C. In clouds, many snow crystals begin like this, as a tiny droplet that freezes.');
    }
    if (calm) settleWeather(1);
  }

  // ---- standing in front of it
  const pose = { a: 0, e: 1.0, away: 60, shift: 0.2 };
  const leaned = new THREE.Vector2();
  const lean = new THREE.Vector2();
  const spot = new THREE.Vector3();
  const stand = (dt: number, clock: number) => {
    const tall = size.w < size.h * 0.9;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const ease = calm ? 1 : Math.min(1, dt * 1.6);
    const closer = Math.exp(Math.log(holds() / shown) * ease);
    shown *= closer;
    // Coming closer must not push a new crystal out of the picture, so the way to it shrinks as well
    place.multiplyScalar(calm ? 0 : closer * Math.exp(-dt * 0.9));
    lean.lerp(leaned, calm ? 0 : Math.min(1, dt * 3));
    const e = (tall ? 1.1 : 0.80) + (calm ? 0 : 0.10 * Math.sin(clock * 0.13) + 0.22 * smooth(1 - clock / 22));
    const a = (tall ? Math.PI / 6 : 0) + (calm ? 0.09 : 0.13 * Math.sin(clock * 0.09 + 0.6)) * (tall ? 0.3 : 1) + lean.x * 0.05;
    // Fit the nearest and the farthest tips between the words above and below
    const [top, bottom, across] = tall ? [0.46, -0.66, 0.89] : [0.40, -0.84, 0.88];
    const [front, side] = tall ? [1, 0.87] : [0.87, 1];
    const [up, deep] = [front * shown * Math.sin(e), front * shown * Math.cos(e)];
    let away = (side * shown) / (tan * camera.aspect * across);
    for (let i = 0; i < 6; i++) {
      const seen = up / ((away - deep) * tan) + up / ((away + deep) * tan);
      if (seen > top - bottom) away = deep * 0.4 + (away - deep * 0.4) * (seen / (top - bottom));
    }
    const low = up / ((away - deep) * tan);
    const high = up / ((away + deep) * tan);
    pose.e = e;
    pose.a = a;
    pose.away = away;
    // Centred in what is free, and never under the words
    pose.shift = -((top + bottom) / 2 + (low - high) / 2);
    const far = away * CELL;
    camera.position.set(Math.sin(a) * Math.cos(e) * far, -Math.cos(a) * Math.cos(e) * far, Math.sin(e) * far);
    mirror.uMirror.value.copy(camera.position).normalize().multiply(spot.set(-1, -1, 1));
    camera.position.add(place);
    camera.up.set(0, 0, 1);
    camera.lookAt(place);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = pose.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    mirror.uAcross.value.setFromMatrixColumn(camera.matrixWorld, 0);
    lamp.value.set(lean.x * 0.10 + (calm ? 0 : 0.05 * Math.sin(clock * 0.21)), -lean.y * 0.08 + (calm ? 0 : 0.04 * Math.sin(clock * 0.17)));
    uniforms.uShift.value = pose.shift;
    uniforms.uTan.value = tan;
    uniforms.uAspect.value = size.w / size.h;
    uniforms.uLook.value.setFromMatrix4(camera.matrixWorld);
    uniforms.uEye.value.copy(camera.position).divideScalar(CELL);
    uniforms.uTexel.value = (2 * span.value) / fine;
    const ratio = stage.rows / size.h;
    const full = Math.min(window.devicePixelRatio || 1, 1.75);
    const rows = Math.round(ratio < full * 0.99 || small ? stage.rows : size.h * Math.max(ratio, FINEST));
    const columns = Math.round((rows * size.w) / size.h);
    if (finer.height !== rows || finer.width !== columns) finer.setSize(columns, rows);
    if (behind.height !== Math.round(stage.rows)) behind.setSize(Math.round(size.w * ratio), Math.round(stage.rows));
    copy.uStep.value.set(0.25 / (size.w * ratio), 0.25 / stage.rows);
    uniforms.uBack.value = 0.45 * shown;
    const turn = calm ? 0.45 : clock * 0.23 + 0.6;
    uniforms.uSweep.value.set(Math.cos(turn), Math.sin(turn));
    uniforms.uPixel.value = (2 * tan * away) / rows;
    lens.uFocus.value = far;
    lens.uSharp.value = ratio;
    // The dust hangs in front of the camera, however far that has moved away
    dust.points.matrixAutoUpdate = false;
    dust.points.matrix.copy(camera.matrixWorld);
    dust.points.matrixWorldNeedsUpdate = true;
    for (let i = 0; i < DUST; i++) {
      const [x, y, z, s] = seeds[i];
      const near = s > 0.8;
      const deep_ = near ? 0.95 + 0.15 * z : 1.6 + 5 * z;
      const fall = (((y - (calm ? 0 : clock * (0.006 + 0.010 * s))) % 1) + 1) % 1;
      const wide = deep_ * tan * camera.aspect;
      dust.at.set([(2 * x - 1) * wide * 1.1 + Math.sin(clock * 0.1 + s * 40) * 0.05, ((2 * fall - 1) * 1.15 + pose.shift) * deep_ * tan, -deep_], i * 3);
      // Most are far out of focus and faint, and a few are small and sharp
      const b = (0.05 + 0.5 * ((s * 7.3) % 1) ** 3) * (near ? 0.5 : 1);
      dust.look.set([(0.16 + 0.4 * x * x) * b, 0.42 * b, 1.0 * b, near ? 1.1 : 2 + 9 * ((s * 13.7) % 1) ** 2], i * 4);
    }
    dust.changed();
  };

  if (calm) finish();

  stage.run((real, clock) => {
    const dt = Math.max(0, real); // the first may be a little early
    now = clock;
    if (clock > GROWN_AT + 2) {
      opened = true;
      // The words on the page speak of a mouse
      if (touch && !hinted && touched < 0) say(TOUCH_HINT);
      hinted = true;
    }
    if (!calm) settleWeather(dt);
    const melting = celsius > 0;
    if (melting) pending = false;
    // Once the hand has come to rest, with reduced motion
    else if (calm && changed && now - touched > 0.4) sow();
    if (pending) {
      grow(1, 9);
      // Very dry air grows no more than a small plate in the time there is
      if (crystal.radius >= GROWN || crystal.steps > 14_000) { pending = false; settle(); }
    }
    growing = !melting && crystal.radius < GROWN && clock > 2;
    if (!calm && growing) {
      // The plate, then the arms, in time with the words
      const pace = opened ? PACE : clock < ARMS ? 3.4 : Math.max(6, (GROWN - crystal.radius) / Math.max(2, GROWN_AT - clock));
      grow(pace * dt);
      paper.uniforms.uFade.value = Math.max(12, Math.min(pace * 0.7, 7) * steady * 0.55);
    } else if (!calm && !melting) {
      idle += dt;
      later += PACE * steady * dt;
      if (idle < 5) stale = true;
      if (idle > REST && now - touched > 12) { wanted = null; sow(); }
      // A finished crystal has no more room to grow, so new air needs a new one
      else if (changed && now - touched > 0.9) { say('This one was full grown. A new crystal starts in the air you chose.'); sow(); }
    }
    if (melting) thawed = true;
    if (melting && crystal.kind[crystal.at(0, 0)] === ICE) {
      water += crystal.thaw(calm ? 1.1 : dt * 0.11);
      later += 60;
      stale = true;
      // Ice that is melting gives out no light of its own
      crystal.fresh.length = 0;
    }
    if (!melting && water > 0) {
      // Growth begins again, in air that has moved on
      if (thawed) { crystal.renew(); steady = 40; since = 0; thawed = false; }
      // The drop freezes: what is left of it is the speck for the next crystal
      water = calm ? 0 : Math.max(0, water * Math.exp(-dt * 2.2) - 1);
      if (crystal.kind[crystal.at(0, 0)] !== ICE) { const left = water; sow(); water = left; }
    }
    // A cell's worth of ice in the model is drawn about four cells thick
    const wantedDrop = water > 0 ? ((3 * water * 3.5) / (4 * Math.PI)) ** (1 / 3) : 0;
    drop += (wantedDrop - drop) * (calm ? 1 : Math.min(1, dt * 4));
    uniforms.uDrop.value = drop > 0.6 ? drop * (1 + (calm ? 0 : 0.012 * Math.sin(clock * 5))) : 0;
    if (stale) { draw(); stale = false; }

    const { fresh } = crystal;
    if (!calm && growing) for (let n = Math.min(fresh.length, small ? 1 : 3); n > 0; n--) {
      const i = fresh[Math.floor(Math.random() * fresh.length)];
      const [q, r] = crystal.placeOf(i);
      const turn = (Math.floor(Math.random() * 6) * Math.PI) / 3;
      const [x, y] = [(q + r / 2) * CELL, r * 0.8660254 * CELL * (Math.random() < 0.5 ? 1 : -1)];
      release(x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), 0);
    }
    fresh.length = 0;
    if (!calm) drift(dt);

    past.uGone.value = Math.min(1, past.uGone.value + dt / 3.6);
    leaving.visible = past.uGone.value < 1;
    ring = calm ? ring : Math.max(0, ring - dt);
    uniforms.uRingLight.value = smooth(ring / 1.5) * 0.9;
    uniforms.uWarm.value += ((!opened && clock > HEAT ? 1.7 : calm ? 0.4 : 0.65) - uniforms.uWarm.value) * (calm ? 1 : Math.min(1, dt));
    uniforms.uShow.value = calm ? 1 : smooth((clock - 0.3) / 2.2);
    stand(dt, clock);

    renderer.setRenderTarget(behind);
    renderer.render(backstage, camera);
    renderer.setRenderTarget(finer);
    renderer.render(booth, camera);
    renderer.setRenderTarget(null);

    const ready = calm || clock > HEAT || opened;
    panel.style.opacity = ready ? '1' : '0';
    panel.style.visibility = ready ? 'visible' : 'hidden';
    if (melting) {
      write(readout, `${degrees(Math.max(1, celsius))}: the ice melts`);
      write(ledger, '');
    } else {
      const { water: lost, air: gained } = joining(celsius, excess);
      write(readout, `${degrees(celsius)}${corner ? '\n' : ', '}${Math.round(excess * 100)}% more vapour than ice needs`);
      write(ledger, `Entropy per molecule that joins\nwater ${signed(lost, 1)} k, air ${signed(gained, 1)} k`);
    }
  });

  const facts = [
    (c: string) => `The bright line is the crystal’s edge at one moment, when the air was at ${c}. All six arms grew through the same air, so they match.`,
    (c: string) => `This froze at ${c}. In moist air crystals branch near −15 °C, and grow as plates a few degrees away. Exactly why is still being worked out.`,
    () => 'Entropy measures disorder, here in units of Boltzmann’s constant k. Each molecule of water lost about 24 k when it froze, and the air gained slightly more.',
    () => 'The ice is clear, and thickest along its ridges. Each slope bends light in from a different lamp, and that is where the colours come from.',
  ];
  return {
    drag(dx, dy, at) {
      // The arrow keys move the air, not the picture
      const way = at ? 1 : -1;
      steer((way * dx) / 42, (-way * dy) / 900);
      if (!at) touched = now;
    },
    tap(x, y) {
      if (pending) return;
      spot.set((2 * x) / size.w - 1, 1 - (2 * y) / size.h, 0.5).unproject(camera).sub(camera.position);
      if (spot.z > -1e-4) return;
      const far = -camera.position.z / spot.z;
      const [px, py] = [camera.position.x + spot.x * far, camera.position.y + spot.y * far];
      touched = now;
      let hit = -1;
      // A finger is wider than a branch
      for (let n = 0; n < 60 && hit < 0; n++) {
        const wide = Math.sqrt(n) * 0.14 * uniforms.uPixel.value * CELL * (stage.rows / size.h) * 8;
        const c = cellAt(px + Math.cos(n * 2.4) * wide, py + Math.sin(n * 2.4) * wide);
        if (c >= 0 && crystal.kind[c] === ICE) hit = c;
      }
      if (hit >= 0) {
        const step = crystal.joined[hit];
        uniforms.uRing.value = Math.max(1, step);
        ring = 6;
        let then = history[0][1];
        for (const [from, c] of history) if (from <= step) then = c;
        say(facts[taps++ % facts.length](degrees(then)));
        return;
      }
      if (celsius > 0) { say('It is too warm for ice. Drag left to cool the air below 0 °C.'); return; }
      opened = true;
      say(touch && taps > 0 ? TOUCH_HINT : 'A new speck. It falls through its own weather, and each change leaves its mark, so no two grow alike.');
      sow(px / CELL, py / CELL);
    },
    hover(at) { if (at) leaned.set((2 * at.x) / size.w - 1, (2 * at.y) / size.h - 1); else leaned.set(0, 0); },
    dispose() {
      [sheet, kept, behind, finer, cells, paper].forEach((thing) => thing.dispose());
      easel.children.concat(booth.children, album.children, backstage.children).forEach((m) => { const mesh = m as THREE.Mesh; mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); });
      shade.remove();
      panel.remove();
      stage.dispose();
    },
  };
}
