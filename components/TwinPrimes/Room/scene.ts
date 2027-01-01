import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { createLedger, expectedPairs, FACING, HEIGHTS, SCREENS, screensFor, shaded, SLANT, type Gap, type Ledger } from '@/lib/twin-primes/screens';
import { mulberry32 } from '@/lib/twin-primes/gaps';
import { buildGallery } from './gallery';
import { BEFORE, COUNT, HALL, PANE, sideOf } from './hall';
import { BEAMS, BEAMS_FRAGMENT } from './light';
import { createPanel } from './panel';
import { SHADERS } from './shaders';
import { ABOUT_GAP, aboutNumber, aboutPair, aboutScreen, aboutSlide, FURTHEST, INVITE, tally, TIMES } from './words';

const PRIMES = [...SCREENS, 0]; // 0 stands for all the finer ones
const FINER = SCREENS.length;
const TOP = 5_000_000;
/** The pair in front when the picture is at rest, and the pair where the opening ends */
const [FIRST, LAST] = [11, 1019];
const SLIDE = 140;

/** Where the eye is: behind the place it looks at, to the side, and high */
interface View { back: number; x: number; y: number; turn: number; tip: number; fov: number }
const mix = (a: View, b: View, t: number): View => {
  const out = { ...a };
  for (const k of Object.keys(a) as (keyof View)[]) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
};

function digits(): THREE.Texture {
  const [w, h] = [1280, 320];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff';
  g.font = 'bold 250px "Times New Roman", Times, serif'; // its figures all have the same height
  g.strokeStyle = '#fff';
  g.lineWidth = 9; // thin strokes would be lost in the light
  g.textAlign = 'center';
  for (let i = 0; i < 10; i++) {
    g.save();
    g.translate((i + 0.5) * (w / 10), h * 0.89);
    g.scale(0.94, 1.46);
    g.fillText(String(i), 0, 0);
    g.strokeText(String(i), 0, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  return t;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientWidth < container.clientHeight * 0.8;
  const stage = createStage(container, {
    calm,
    bloom: { strength: 0.06, radius: 0.3, threshold: 1.5 },
    sharpness: { max: tall ? 1.8 : 1.5, min: 0.7 },
    samples: 4,
    glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.near = 0.2;
  camera.far = 400;
  renderer.setClearColor(0x0a0706);

  // --- What everything shares
  const beams = new THREE.WebGLRenderTarget(BEAMS.wide, BEAMS.tall, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const facts = new Float32Array(COUNT * 4);
  const numbers = new THREE.DataTexture(facts, COUNT, 1, THREE.RGBAFormat, THREE.FloatType);
  const ink = digits();
  const shared = {
    uBeams: { value: beams.texture },
    uNumbers: { value: numbers },
    uBase: { value: 0 },
    uPrimes: { value: PRIMES },
    uSlide: { value: HEIGHTS.map(() => new THREE.Vector2()) },
    uPairs: { value: 0 },
    uSmear: { value: 0 },
    uAdapt: { value: 0.25 },
    uTime: { value: 0 },
    uDigits: { value: ink },
    uMark: { value: new THREE.Vector4(0, 0, 0, -1000) },
    uLook: { value: -1000 },
    uScale: { value: 1 },
    uStation: { value: 0 },
  };
  const make = (look: keyof typeof SHADERS, mirror = false, more: THREE.ShaderMaterialParameters = {}, own: Record<string, THREE.IUniform> = {}) => new THREE.ShaderMaterial({
    ...SHADERS[look],
    ...more,
    uniforms: { ...shared, ...own, uMirror: { value: mirror ? 1 : 0 } },
  });

  const sieve = new THREE.Scene();
  sieve.add(screenFiller(new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: BEAMS_FRAGMENT,
    depthTest: false,
  })));

  const gallery = buildGallery(scene, make, shared.uSlide, PRIMES);

  // --- Dust
  {
    const count = tall ? 420 : 900;
    const rng = mulberry32(35);
    const [at, mote] = [new Float32Array(count * 3), new Float32Array(count * 4)];
    for (let i = 0; i < count; i++) {
      at.set([(rng() * 2 - 1) * 0.55, rng() * 6.6, rng() * 34], i * 3);
      mote.set([0.5 + rng(), 0.4 + rng(), rng(), rng() * 7], i * 4);
    }
    const dust = new THREE.BufferGeometry();
    dust.setAttribute('position', new THREE.BufferAttribute(at, 3));
    dust.setAttribute('aMote', new THREE.BufferAttribute(mote, 4));
    const points = new THREE.Points(dust, make('dust', false, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    points.frustumCulled = false;
    points.renderOrder = 60;
    scene.add(points);
  }

  // --- What happens
  let ledger: Ledger = createLedger(20_000);
  const ledgerFor = (n: number) => {
    if (n + 2 * COUNT > ledger.top && ledger.top < TOP) ledger = createLedger(TOP);
    return ledger;
  };
  let story = calm ? 1e3 : 0;
  let gap: Gap = 2;
  let pair = FIRST;                       // the first of the two primes in front
  let station = calm ? FIRST + 1 : 2.9;     // the place in front of the eye, as a number
  let trip: { from: number; to: number; t: number; lasts: number } | null = null;
  let leap: { to: number; t: number } | null = null;
  let [turned, tipped] = [0, 0];
  let looked = -1;
  let mark = 0;
  let idle = 0;
  let keyed = false;
  let base = -1;
  let finest: number[] = [];              // the primes that share the last frame
  /** For each screen: whether it is wanted, how far in it is from 0 to 1, and where it begins */
  const screens = PRIMES.map(() => ({ on: calm, at: calm ? 1 : 0, edge: 1.5 }));
  const over = () => story >= TIMES.over;

  const slide = (k: number, on: boolean) => {
    const s = screens[k];
    if (s.on === on) return;
    s.on = on;
    s.edge = Math.max(1.5, Math.floor(station) - 24.5);
    if (calm) s.at = on ? 1 : 0;
  };
  const inPlace = () => [...SCREENS.filter((_, k) => screens[k].on), ...(screens[FINER].on ? finest : [])];

  const arrive = (p: number) => { pair = p; looked = -1; };
  const goTo = (to: number) => {
    const far = Math.abs(to - station);
    if (calm) { station = to; return; }
    if (far > 420) leap = { to, t: 0 };
    else trip = { from: station, to, t: 0, lasts: Math.min(4.5, 1.3 + far * 0.022) };
  };
  const goToPair = (from: number) => {
    const book = ledgerFor(from);
    const p = book.next(from, gap) ?? ledgerFor(TOP).next(from, gap);
    if (p === null || p > TOP - COUNT) { say(FURTHEST(TOP)); return null; }
    arrive(p);
    goTo(p + gap / 2);
    return p;
  };
  const nextPair = () => { const p = goToPair(pair + 1); if (p) say(aboutPair(p, gap)); };
  /** Touching anything ends the opening */
  const begin = () => {
    idle = 0;
    if (over()) return;
    const late = story >= TIMES.run;
    story = TIMES.over;
    shared.uPairs.value = 1;
    screens.forEach((s, k) => { if (!s.on) slide(k, true); });
    arrive(late ? LAST : FIRST);
    goTo(pair + 1);
    say(INVITE);
  };

  const panel = createPanel(container, tall, PRIMES, {
    screen(k) {
      begin();
      slide(k, !screens[k].on);
      panel.screens(screens.map((s) => s.on));
      say(k === FINER && !finest.length ? 'Here the numbers are small, and the screens up to 13 are enough. Finer ones come in beyond 288.' : aboutSlide(PRIMES[k], !screens[k].on));
    },
    gap(g) {
      begin();
      gap = g;
      base = -1; // colour the pairs again
      panel.gap(g);
      say(ABOUT_GAP[g]);
      goToPair(Math.max(2, pair));
    },
    next() { begin(); nextPair(); },
    go(n) {
      begin();
      if (n > TOP - COUNT) say(FURTHEST(TOP));
      const to = Math.min(TOP - COUNT, Math.max(2, Math.floor(n)));
      const book = ledgerFor(to);
      // The figures speak of the last pair up to here
      let p = to;
      while (p > 3 && !book.starts(p, gap)) p--;
      arrive(Math.max(3, p));
      looked = to;
      if (n === to) say(aboutNumber(to, [...SCREENS.filter((_, k) => screens[k].on), ...(screens[FINER].on ? screensFor(to + COUNT).slice(FINER) : [])], gap, book.isPrime));
      goTo(Math.max(3, to));
    },
  });
  panel.gap(gap);

  // --- Where to look from
  const rest: View = tall
    ? { back: 11.5, x: -3.3, y: 2.5, turn: 0.25, tip: -0.12, fov: 60 }
    : { back: 9.6, x: -4.1, y: 2.5, turn: 0.46, tip: 0.0, fov: 50 };
  const low: View = tall
    ? { back: 6.4, x: -2.6, y: 3.2, turn: 0.24, tip: -0.30, fov: 58 }
    : { back: 6.0, x: -3.3, y: 2.5, turn: 0.34, tip: -0.13, fov: 48 };
  const under: View = tall
    ? { back: 9.5, x: -4.2, y: 2.4, turn: 0.33, tip: 0.10, fov: 68 }
    : { back: 9, x: -4.5, y: 2.1, turn: 0.44, tip: 0.17, fov: 56 };
  const high: View = tall
    ? { back: 8, x: -4.4, y: 3.8, turn: 0.24, tip: -0.15, fov: 68 }
    : { back: 7, x: -4.5, y: 3.7, turn: 0.27, tip: -0.03, fov: 58 };
  const look = (): View => {
    if (over()) return rest;
    let v = mix(low, under, smooth((story - TIMES.first + 0.6) / 4));
    v = mix(v, rest, smooth((story - TIMES.left + 0.5) / 4.5));
    v = mix(v, high, smooth((story - TIMES.run) / 4));
    return mix(v, rest, smooth((story - TIMES.claims) / 4.5));
  };
  /** How far along the opening walk is */
  const walk = (t: number) => {
    const early = 2.9 + 0.7 * smooth((t - 1) / 6) + 8.4 * smooth((t - TIMES.left) / 4);
    const pairs = 12 + 18 * smooth((t - TIMES.twins - 1.2) / 5);
    // Gather speed, run, and slow down
    const [from, lasts, ramp] = [TIMES.run + 0.3, 12, 0.28];
    const s = Math.min(1, Math.max(0, (t - from) / lasts));
    const ease = (x: number) => (x * x) / (2 * ramp);
    const run = (s < ramp ? ease(s) : s < 1 - ramp ? s - ramp / 2 : 1 - ramp - ease(1 - s)) / (1 - ramp);
    return (t < TIMES.twins ? early : pairs) + (LAST + 1 - 30) * run;
  };

  const ahead = new THREE.Vector3();
  const aim = () => {
    const v = look();
    const sway = calm ? 0 : 1;
    const turn = v.turn + turned + 0.012 * sway * Math.sin(story * 0.23);
    const tip = Math.min(1.1, Math.max(-0.75, v.tip + tipped + 0.006 * sway * Math.sin(story * 0.31)));
    camera.fov = v.fov;
    camera.position.set(v.x + 0.10 * sway * Math.sin(story * 0.17), v.y, base - station + v.back);
    ahead.set(Math.sin(turn) * Math.cos(tip), Math.sin(tip), -Math.cos(turn) * Math.cos(tip)).add(camera.position);
    camera.lookAt(ahead);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };

  // --- The numbers near the eye
  const shut = new Uint8Array(COUNT);
  const glow = new Float32Array(COUNT * 2);
  const SPREAD = Array.from({ length: 33 }, (_, j) => (1 + ((j - 16) / 3.6) ** 2) ** -1.5);
  const whole = SPREAD.reduce((a, b) => a + b);
  const settle = () => {
    const now = 6 * Math.floor(station / 6);
    if (now === base) return;
    base = now;
    shared.uBase.value = base;
    finest = screensFor(base + COUNT).filter((p) => p > SCREENS[FINER - 1]);
    shaded(base - BEFORE, COUNT, finest, shut);
    const book = ledgerFor(base);
    for (let i = 0; i < COUNT; i++) {
      const n = base - BEFORE + i;
      facts[i * 4] = shut[i];
      facts[i * 4 + 1] = n > 1 && (book.starts(n, gap) || (n > gap && book.starts(n - gap, gap))) ? 1 : 0;
    }
    gallery.placeFountains(base);
  };
  const illuminate = (dt: number) => {
    let near = 0;
    for (let i = 0; i < COUNT; i++) {
      const n = base - BEFORE + i;
      let light = n < 2 ? 0 : 1.25;
      for (let k = 0; k < PRIMES.length && light > 0; k++) {
        const { x, y } = shared.uSlide.value[k];
        const q = n - base - x;
        if (q < y) continue;
        const own = Math.round(q) + base;
        const p = PRIMES[k];
        const closed = p ? own % p === 0 && own !== p : facts[Math.min(COUNT - 1, Math.max(0, own - base + BEFORE)) * 4] > 0;
        light = closed ? 0 : Math.min(light, 0.62) * (1 - 1.3 * Math.abs(q + base - own));
      }
      const gold = facts[i * 4 + 1] * shared.uPairs.value;
      glow[i * 2] = light * (1 - gold);
      glow[i * 2 + 1] = light * gold;
      if (n > station - 4 && n < station + 36) near += light / 40;
    }
    for (let i = 0; i < COUNT; i++) {
      let [a, b] = [0, 0];
      for (let j = 0; j < 33; j++) {
        const from = i + j - 16;
        if (from < 0 || from >= COUNT) continue;
        a += glow[from * 2] * SPREAD[j];
        b += glow[from * 2 + 1] * SPREAD[j];
      }
      facts[i * 4 + 2] = a / whole;
      facts[i * 4 + 3] = b / whole;
    }
    numbers.needsUpdate = true;
    const want = Math.min(1.9, Math.max(0.2, (0.17 / Math.max(0.01, near)) ** 0.72));
    shared.uAdapt.value += (want - shared.uAdapt.value) * (calm ? 1 : Math.min(1, dt * 2.5));
  };

  // --- Finding what was tapped
  const ray = new THREE.Raycaster();
  const find = (x: number, y: number): { screen?: number; number?: number } => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    const floor = d.y < 0 ? -o.y / d.y : Infinity;
    const [rise, from] = [d.x * FACING[0] + d.y * FACING[1], o.x * FACING[0] + o.y * FACING[1]];
    for (let k = PRIMES.length - 1; k >= 0; k--) {
      const t = (HEIGHTS[k] - from) / rise;
      const { x: off, y: edge } = shared.uSlide.value[k];
      if (!(t > 0) || t > floor || edge > 1e5) continue;
      const [px, py, pz] = [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t];
      const [q, side] = [SLANT * HEIGHTS[k] - pz - off, Math.abs(sideOf(px, py))];
      if (side > PANE.screen || q < edge) continue;
      const n = Math.round(q) + base;
      const p = PRIMES[k];
      const closed = p ? n % p === 0 && n !== p : shut[n - base + BEFORE] === 1;
      if (closed || side > PANE.across || Math.abs(q + base - n) > PANE.along) return { screen: k };
    }
    if (floor < 60 && Math.abs(o.x + d.x * floor) < 1.0) return { number: Math.round(base - o.z - d.z * floor) };
    const lit = (n: number) => n > 1 && !inPlace().some((p) => n % p === 0 && n !== p);
    // Go through the sheet of light and take the first beam in the way
    const [side, turn] = [sideOf(o.x, o.y), sideOf(d.x, d.y)];
    for (let u = -PANE.across; u <= PANE.across; u += 0.1) {
      const t = (Math.sign(turn) * u - side) / turn;
      const h = from + rise * t;
      const q = SLANT * h - (o.z + d.z * t);
      const n = Math.round(q) + base;
      if (t > 0 && t < floor && h < HEIGHTS[FINER] && Math.abs(q + base - n) < 0.42 && lit(n)) return { number: n };
    }
    return {};
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') keyed = true;
    if (e.key === 'Escape') { looked = -1; turned = tipped = 0; say(INVITE); }
  };
  container.addEventListener('keydown', keys, true);

  const step = (dt: number, clock: number) => {
    const was = station;
    if (!calm) {
      const before = story;
      story += dt;
      const starts = [TIMES.first, TIMES.more, TIMES.more + 1.8, TIMES.more + 3.4, TIMES.run, TIMES.run + 0.5, TIMES.run + 1];
      starts.forEach((t, k) => { if (before < t && story >= t && !screens[k].on && before < TIMES.over) slide(k, true); });
      if (before < TIMES.over && story >= TIMES.over) arrive(LAST);
      if (!over()) {
        station = walk(story);
        shared.uPairs.value = smooth((story - TIMES.twins) / 1.6);
      } else if (leap) {
        leap.t += dt / 0.7;
        if (leap.t >= 1 && leap.to !== station) station = leap.to;
        if (leap.t >= 2) leap = null;
      } else if (trip) {
        trip.t += dt / trip.lasts;
        station = trip.from + (trip.to - trip.from) * smooth(trip.t);
        if (trip.t >= 1) trip = null;
      } else {
        idle += dt;
        if (idle > 20 && pair < TOP - 2 * COUNT) { idle = 0; nextPair(); }
      }
      renderer.domElement.style.opacity = leap ? String(smooth(Math.abs(1 - leap.t) * 1.15)) : '1';
    } else if (shared.uPairs.value < 1) shared.uPairs.value = 1;
    settle();
    shared.uTime.value = calm ? 2 : clock;
    shared.uSmear.value = Math.max(0, Math.log2(1 + Math.abs(station - was) * 2.4));

    screens.forEach((s, k) => {
      const wanted = s.on && (k !== FINER || finest.length > 0);
      // The finer screens come in by themselves where they are first needed
      if (wanted && s.at === 0) s.edge = Math.max(1.5, Math.floor(station) - 24.5);
      s.at = calm || (leap && k === FINER) ? Number(wanted) : Math.min(1, Math.max(0, s.at + (wanted ? dt / 3.1 : -dt / 2.2)));
      if (s.at === 1) s.edge = 1.5;
      shared.uSlide.value[k].set(SLIDE * (1 - s.at) ** 3, s.at > 0 ? s.edge - base : 1e6);
      gallery.screens[k].forEach((m) => { m.visible = s.at > 0; });
    });
    illuminate(dt);

    const ease = calm ? 1 : Math.min(1, dt * 4);
    mark += ((over() && !trip && !leap ? 1 : 0) - mark) * ease;
    shared.uMark.value.set(pair - base, pair + gap - base, mark, looked > 0 ? looked - base : -1000);
    shared.uLook.value = looked > 0 ? looked - base : -1000;
    aim();
    shared.uScale.value = stage.rows / (2 * Math.tan((camera.fov * Math.PI) / 360));
    shared.uStation.value = -camera.position.z;

    if (over() || calm) {
      panel.showFigures();
      panel.showControls();
      panel.read(tally(pair, gap, ledger.count(pair, gap), expectedPairs(pair, gap)));
      panel.screens(screens.map((s) => s.on));
    }
    renderer.setRenderTarget(beams);
    renderer.render(sieve, camera);
    renderer.setRenderTarget(null);
  };
  stage.run(step);

  return {
    drag(dx, dy, at) {
      if (!over()) { begin(); return; }
      idle = 0;
      turned = Math.min(0.95, Math.max(-0.9, turned - dx * 0.0026));
      if (at) tipped = Math.min(0.9, Math.max(-0.7, tipped + dy * 0.0022));
      else if (dy) {
        const to = Math.min(TOP - COUNT, Math.max(4, Math.round((trip?.to ?? station) + Math.sign(dy) * HALL.bay)));
        goTo(to);
      }
    },
    tap(x, y) {
      const byKey = keyed;
      keyed = false;
      if (!over()) { begin(); return; }
      idle = 0;
      if (byKey) { nextPair(); return; }
      const hit = find(x, y);
      looked = -1;
      if (hit.screen !== undefined) say(aboutScreen(PRIMES[hit.screen], finest[finest.length - 1]));
      else if (hit.number !== undefined && hit.number > 1) {
        looked = hit.number;
        say(aboutNumber(looked, inPlace(), gap, ledger.isPrime));
      }
    },
    dispose() {
      container.removeEventListener('keydown', keys, true);
      panel.dispose();
      sieve.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      for (const t of [beams, numbers, ink]) t.dispose();
      stage.dispose();
    },
  };
}
