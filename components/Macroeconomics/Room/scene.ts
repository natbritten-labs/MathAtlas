import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { formatDate } from '@/lib/macroeconomics/series';
import { unemploymentRate, type Transitions } from '@/lib/macroeconomics/labour';
import { gated, monthOf, MONTHS, publishedRate, ratesAt, record, seeded, settledRate, Shoal, timeOf, type Wish } from '@/lib/macroeconomics/ponds';
import { planFor } from './garden';
import { cloudTexture, fallenLeaves, growMaple, paintGarden } from './land';
import { createNames, createPanel } from './panel';
import { PER_BODY, School } from './school';
import {
  CAUSTIC_FRAGMENT, CAUSTIC_VERTEX, FIELD_VERTEX, FLOOR_FRAGMENT, GATE_FRAGMENT, KOI_FRAGMENT, KOI_VERTEX, LEAF_FRAGMENT, LEAF_VERTEX, MARK_VERTEX, RING_FRAGMENT, TWIG_FRAGMENT, TWIG_VERTEX, VIEW_FRAGMENT,
} from './shaders';
import { BACK, crossed, describeFish, END, GATE, INVITE, STORY, TIMES, YEARS } from './words';

/** Seconds that a month lasts, on its own and while the gate is in use */
const SPRING = 2.6;     // seconds for April 2020 in the opening, so that the full pond can be seen
const PACE = 4;
const GATE_PACE = 2;
/** So long that nothing happens */
const STILL = 1e6;
const RINGS = 10;
/** The fish of the opening: the only one that is white with a red crown */
const MARKED = 0;
const COATS: [number, number][] = [[0, 0.27], [2, 0.14], [3, 0.11], [4, 0.13], [5, 0.12], [6, 0.08], [7, 0.09], [8, 0.06]];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > container.clientWidth * 1.15;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 1.15 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 0, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  const plan = planFor(tall);
  const months = record();
  const START = monthOf(2019, 1);
  const random = seeded(41);

  // ---- the fish
  const room = Math.max(...months.map((m) => m.fish[0] + m.fish[1] + m.fish[2]));
  const shoal = new Shoal(months[calm ? monthOf(2020, 4) : START].fish, room, 6);
  const school = new School(plan, shoal.home);
  const since = new Int16Array(room).fill(-1);
  const lastPond = Int8Array.from(school.pond);
  const deep = Array.from({ length: room }, (_, i) => (i === MARKED ? 0 : 0.12 + 0.88 * random()));
  const order = deep.map((_, i) => i).sort((a, b) => deep[b] - deep[a]);
  const coats = order.flatMap((i) => {
    let pick = random();
    const kind = i === MARKED ? 1 : (COATS.find(([, share]) => (pick -= share) < 0) ?? COATS[0])[0];
    return [kind, random(), i === MARKED ? 1.08 : 0.80 + 0.36 * random() ** 1.3, deep[i]];
  });

  // ---- the picture
  const cloud = cloudTexture();
  const blank = cloud as THREE.Texture;
  const air = {
    uCentre: { value: new THREE.Vector2() }, uZoom: { value: new THREE.Vector2(1, 1) }, uTime: { value: 60 }, uTile: { value: tall ? 0.42 : 0.36 },
    uArea: { value: new THREE.Vector4(-1, -1, 2, 2) }, uGround: { value: blank }, uBed: { value: blank }, uCaustic: { value: blank }, uCloud: { value: blank },
    uLong: { value: plan.fish }, uNear: { value: 1 },
  };
  const FLAT = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const add = (to: THREE.Scene, geometry: THREE.BufferGeometry, at: number, vertexShader: string, fragmentShader: string, extra: Record<string, THREE.IUniform> = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...air, ...extra }, ...FLAT }));
    mesh.frustumCulled = false;
    mesh.renderOrder = at;
    to.add(mesh);
    return mesh;
  };
  const cover = (to: THREE.Scene, fragmentShader: string, extra: Record<string, THREE.IUniform> = {}, defines = {}) => {
    const mesh = screenFiller(new THREE.ShaderMaterial({ vertexShader: FIELD_VERTEX, fragmentShader, uniforms: { ...air, ...extra }, defines, depthTest: false, depthWrite: false }));
    mesh.renderOrder = -10;
    to.add(mesh);
  };
  const plainCamera = new THREE.Camera();

  // Sunlight on the bottom
  const net = small ? 120 : 210;
  const rays = new THREE.PlaneGeometry(1.5, 1.5, net, net);
  rays.translate(0.5, 0.5, 0);
  const light = new THREE.Scene();
  const beams = new THREE.Mesh(rays, new THREE.ShaderMaterial({ vertexShader: CAUSTIC_VERTEX, fragmentShader: CAUSTIC_FRAGMENT, uniforms: air, blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  beams.frustumCulled = false;
  light.add(beams);
  const caustic = new THREE.WebGLRenderTarget(small ? 320 : 640, small ? 320 : 640, { samples: 4, type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  air.uCaustic.value = caustic.texture;

  // Everything under water
  const below = new THREE.Scene();
  const grain = { value: new THREE.Vector2(1, 1) };
  const soft = { value: 0 };
  cover(below, FLOOR_FRAGMENT, { uGrain: grain, uSoft: soft });
  const koi = new THREE.InstancedBufferGeometry();
  const strip = new THREE.PlaneGeometry(1.03, 0.56, 14, 2);
  strip.translate(0.5, 0, 0);
  koi.index = strip.index;
  koi.setAttribute('position', strip.getAttribute('position'));
  const swimming = new THREE.InstancedInterleavedBuffer(school.body, PER_BODY);
  swimming.setUsage(THREE.DynamicDrawUsage);
  koi.setAttribute('aSwim', new THREE.InterleavedBufferAttribute(swimming, 4, 0));
  koi.setAttribute('aForm', new THREE.InterleavedBufferAttribute(swimming, 4, 4));
  koi.setAttribute('aCoat', new THREE.InstancedBufferAttribute(new Float32Array(coats), 4));
  koi.instanceCount = room;
  add(below, koi, 1, KOI_VERTEX, KOI_FRAGMENT, { uShadow: { value: 1 } });
  add(below, koi, 2, KOI_VERTEX, KOI_FRAGMENT, { uShadow: { value: 0 } });
  const under = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });

  // Garden and water, and what lies or hangs over them
  const rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, 0));
  const top = new THREE.Vector4();
  cover(scene, VIEW_FRAGMENT, { uUnder: { value: under.texture }, uRing: { value: rings }, uTop: { value: top } }, { RINGS });
  const square = new THREE.PlaneGeometry(2, 2);
  const boards = [1, -1].flatMap((side) => [1, 0].map((shadow) => {
    const seat = new THREE.Vector4();
    add(scene, square, 2 + 0.1 * (1 - shadow), MARK_VERTEX, GATE_FRAGMENT, { uSeat: { value: seat }, uTurn: { value: Math.atan2(plan.gate.across[1], plan.gate.across[0]) }, uShadow: { value: shadow } });
    return { side, shadow, seat };
  }));
  const ring = { uSeat: { value: new THREE.Vector4(0, 0, plan.fish * 0.86, plan.fish * 0.86) }, uTurn: { value: 0 }, uLight: { value: 0 } };
  add(scene, square, 4, MARK_VERTEX, RING_FRAGMENT, ring);

  let garden: ReturnType<typeof paintGarden> | null = null;
  let fallen: ReturnType<typeof fallenLeaves> | null = null;
  let grown: THREE.Mesh[] = [];
  /** Lay out the garden for this shape of screen */
  const lay = (area: THREE.Vector4) => {
    garden?.dispose();
    for (const m of grown) { scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    air.uArea.value.copy(area);
    const wide = Math.min(small ? 1536 : 3200, Math.ceil(area.z * unit * Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5) * 1.35), renderer.capabilities.maxTextureSize);
    garden = paintGarden(renderer, plan, area, plan.low, wide);
    air.uGround.value = garden.ground;
    air.uBed.value = garden.bed;
    grain.value = garden.grain;
    const half = area.z / 2;
    fallen = fallenLeaves(plan, half);
    const tree = growMaple(plan, half, area.y + area.w - 0.04, small);
    const layer = (g: THREE.BufferGeometry, at: number, v: string, f: string, shadow: number) => add(scene, g, at, v, f, { uShadow: { value: shadow } });
    grown = [
      layer(fallen.geometry, 1, LEAF_VERTEX, LEAF_FRAGMENT, 1), layer(fallen.geometry, 1.5, LEAF_VERTEX, LEAF_FRAGMENT, 0),
      layer(tree.leaves, 5, LEAF_VERTEX, LEAF_FRAGMENT, 1), layer(tree.wood, 5.5, TWIG_VERTEX, TWIG_FRAGMENT, 1),
      layer(tree.wood, 6, TWIG_VERTEX, TWIG_FRAGMENT, 0), layer(tree.leaves, 7, LEAF_VERTEX, LEAF_FRAGMENT, 0),
    ];
  };

  // ---- the eye
  let unit = 450;                         // CSS pixels to a unit, with the whole garden in view
  const home = new THREE.Vector2();
  const eye = new THREE.Vector2();
  let zoom = 1;
  const CLOSE = tall ? 11 : 9.5;
  const foot = tall ? 194 : 146;
  const measure = () => {
    const head = size.h * 0.25;
    unit = Math.min(size.w / (2 * plan.half), (size.h - head - foot) / (plan.high - plan.low));
    home.set(0, plan.low + (size.h / 2 - foot) / unit);
    top.set(plan.high + (tall ? 0.01 : -0.16), plan.high + (tall ? 0.13 : 0.03), home.y, size.h / unit);
    return new THREE.Vector4(-size.w / 2 / unit - 0.05, home.y - size.h / 2 / unit - 0.05, size.w / unit + 0.10, size.h / unit + 0.10);
  };
  const look = () => {
    air.uCentre.value.copy(eye);
    air.uZoom.value.set((2 * zoom * unit) / size.w, (2 * zoom * unit) / size.h);
    air.uNear.value = zoom ** 0.4;
    soft.value = Math.min(1.8, 0.8 * Math.log2(zoom));
    dusk.style.opacity = String(Math.min(1, Math.max(0, (zoom - 1) * 2.5)));
  };
  /** From the screen to the garden and back */
  const under_ = (x: number, y: number): [number, number] => [eye.x + (x - size.w / 2) / (unit * zoom), eye.y - (y - size.h / 2) / (unit * zoom)];
  const over = (x: number, y: number): [number, number] => [size.w / 2 + (x - eye.x) * unit * zoom, size.h / 2 - (y - eye.y) * unit * zoom];

  // Some more shade behind the words, and dark behind the controls when the eye has left the veranda
  const dusk = document.createElement('div');
  dusk.setAttribute('aria-hidden', 'true');
  dusk.style.cssText = `position:absolute;inset:auto 0 0 0;height:${foot + 40}px;pointer-events:none;background:linear-gradient(to top,rgb(14 9 6/.92),rgb(14 9 6/.80) 62%,transparent)`;
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,125vw) 9.5rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(3 9 8/.62),rgb(3 9 8/.46) 55%,rgb(3 9 8/.16) 80%,transparent)';
  container.append(shade, dusk);

  // ---- the months
  let month = calm ? monthOf(2020, 4) : START;
  let into = 0;
  let pace = PACE;
  let planned = month;                    // the last month for which the fish have their orders
  let wait = 0;                           // seconds before the months go on, after a jump
  let chosen: number | null = null;       // the reader's own chance of finding a job in a month, in per cent
  let chances: Transitions | null = null; // in force while the reader has set the gate
  let held = false;
  let ended = 0;
  let wishes: (m: number) => Wish | undefined = (m) => ({ fish: MARKED, to: m === START + 8 ? 1 : m === START + 9 ? 0 : null });

  /** Give the fish their orders for the next month, one month before it begins */
  const plot = () => {
    const after = Math.max(0, wait) + (planned - month + 1 - into) * pace;
    if (chances) { school.send(shoal.chain(chances), Math.max(0, after - pace), pace); planned++; return; }
    if (planned >= MONTHS - 1) return;
    planned++;
    school.send(shoal.month(planned, Math.min(1, pace / 2), wishes(planned)), Math.max(0, after - pace), pace, pace < 3 ? 0.9 : 0.55);
  };
  const jump = (to: number, seconds = 1.2) => {
    month = planned = to;
    into = 0;
    chances = null;
    shoal.towards(months[to].fish);
    if (calm) school.settle(shoal.home); else school.gather(shoal.home, seconds * 0.7, 1.15);
    wait = seconds;
    ended = 0;
  };
  const chain = () => {
    // The months stand still, and the chain goes on by itself at this date's rates
    if (!chances) { planned = month; into = 0; }
    chances = gated(ratesAt(month), chosen! / 100);
    pace = GATE_PACE;
    if (calm) { for (let i = 0; i < 240; i++) shoal.chain(chances); school.settle(shoal.home); }
  };

  // ---- the reader
  let free = calm;
  let followed = -1;
  let told = new Set<string>();
  const once = (key: string, words: string) => { if (!told.has(key)) { told = new Set(told).add(key); say(words); } };
  const begin = () => {
    if (free) return;
    free = true;
    followed = -1;
    pace = PACE;
    wishes = () => undefined;
    panel.show();
  };
  const pick = (to: number, done: boolean) => {
    begin();
    pace = PACE;
    if (to !== month || chances) jump(to, 1.0);
    held = !done;
    // A gate that the reader has set stays where it is, whatever the date
    if (done && chosen !== null) chain();
    if (done) once('years', YEARS);
    panel.date(month, 0);
  };
  const panel = createPanel(container, tall, {
    pick,
    gate(chance) {
      begin();
      chosen = chance;
      if (chance === null) { pace = PACE; jump(month); say(BACK); return; }
      chain();
      if (told.has('gate')) say(INVITE); else once('gate', GATE);
    },
  });
  const names = createNames(container, tall, plan.points);
  const nameOf = (m: number) => formatDate(timeOf(m), 12);

  const cues: { at: number; go: () => void }[] = [
    { at: TIMES.small - 1, go: () => panel.show() },
    { at: TIMES.slump - 0.2, go: () => { followed = -1; wishes = () => undefined; jump(monthOf(2007, 12), 2.0); pace = 0.30; } },
    { at: TIMES.slump + 8.6, go: () => { pace = STILL; } },
    { at: TIMES.spring - 0.2, go: () => { pace = SPRING; jump(monthOf(2020, 3), 1.1); } },
    { at: TIMES.drain - 0.4, go: () => { pace = 0.8; } },
    { at: TIMES.over, go: () => { begin(); } },
  ];
  const lines = [...STORY];

  // ---- the water's surface
  let nextRing = 0;
  const stirred = new THREE.Vector2();
  const touch = (x: number, y: number, strength: number) => { rings[nextRing].set(x, y, 0, strength); nextRing = (nextRing + 1) % RINGS; };

  let clock = 0;
  const sample = new THREE.Vector2();
  const step = (dt: number) => {
    if (!free) {
      while (cues[0] && clock > cues[0].at) cues.shift()!.go();
      while (lines[0] && clock > lines[0][0]) say(lines.shift()![1]);
      // The full small pond is worth a moment
      if (pace === SPRING && month === monthOf(2020, 4)) pace = STILL;
    }
    // Months go by
    if (!held && !calm) {
      if (wait > 0) wait -= dt;
      else if (chances || month < MONTHS - 1) into += dt / pace;
      else if ((ended += dt) > 3) { once('end', END); if (ended > 11) jump(0, 3); }
      if (into >= 1) { into -= 1; if (chances) planned--; else month++; }
      const ahead = pace === STILL ? 0 : pace > 3 && !(month === monthOf(2020, 3) && !free) ? 2 : pace < 1 ? 4 : 1;
      while (planned < Math.min(MONTHS - 1, month + ahead)) plot();
      school.step(dt);
    }
    school.pond.forEach((p, i) => {
      if (p === lastPond[i]) return;
      if (free && i === followed && p >= 0 && lastPond[i] >= 0) say(crossed(lastPond[i], p, nameOf(month)));
      lastPond[i] = p;
      since[i] = month;
    });
  };

  /** The nearest place from which the eye sees nothing beyond the garden */
  const within = (x: number, y: number, near: number) => {
    const [w, h] = [size.w / 2 / unit, size.h / 2 / unit].map((half) => half * (1 - 1 / near));
    return sample.set(Math.max(-w, Math.min(w, x)), Math.max(home.y - h, Math.min(home.y + h, y)));
  };
  const see = (dt: number) => {
    // Where the eye wants to be
    let [goalZoom, gx, gy, quick] = [1, home.x, home.y, 1.6];
    if (!free && clock < TIMES.ponds) {
      const t = smooth((clock - TIMES.rise + 0.8) / 5.6);
      zoom = Math.exp(Math.log(CLOSE) * (1 - t));
      // The title is over the fish, so the fish is a little below the middle
      const [mx, my] = [school.x[MARKED], school.y[MARKED] + (0.10 * size.h) / (unit * zoom)];
      const c = Math.min(1, zoom - 1);
      eye.copy(within(home.x + (mx - home.x) * c, home.y + (my - home.y) * c, zoom));
      return;
    }
    const at = followed >= 0 && school.pond[followed] >= 0 ? followed : !free && clock > TIMES.marked - 1 && clock < TIMES.slump - 0.6 ? MARKED : -1;
    if (at >= 0) {
      goalZoom = free ? 2.1 : 1.7;
      quick = 1.4;
      gx = school.x[at];
      gy = school.y[at] + (0.06 * size.h) / (unit * goalZoom);
      ({ x: gx, y: gy } = within(gx, gy, goalZoom));
    }
    const e = calm ? 1 : 1 - Math.exp(-dt * quick);
    zoom = Math.exp(Math.log(zoom) + (Math.log(goalZoom) - Math.log(zoom)) * e);
    eye.lerp(sample.set(gx, gy), e);
    const mark = at >= 0 ? at : -1;
    ring.uLight.value += ((mark >= 0 ? 1 : 0) - ring.uLight.value) * (calm ? 1 : Math.min(1, dt * 4));
    if (mark >= 0) { ring.uSeat.value.x = school.x[mark]; ring.uSeat.value.y = school.y[mark]; }
  };

  let named = calm ? 1 : 0;
  const readings = () => {
    // Halfway through its crossings, the picture is nearer to the next month
    const shown = !chances && into >= 0.5 ? Math.min(MONTHS - 1, month + 1) : month;
    const people = months[shown].people;
    const now = school.counts();
    if (!free && clock < TIMES.ponds) named = 0; else named = Math.min(1, named + dtOf / 1.2);
    plan.names.forEach(([x, y], k) => {
      const [px, py] = over(x, y);
      const count = chances ? `${now[k]} fish` : `${(people[k] / 1000).toFixed(1)} million${k === 1 && !tall ? `, ${months[shown].fish[1]} fish` : ''}`;
      names.put(k, px, py, named * Math.max(0, 1 - (zoom - 1) * 1.2), count);
    });
    panel.date(month, chances ? 0 : into);
    const rate = publishedRate(shown);
    // The handle glides from one month's rate to the next
    const from = 100 * ratesAt(month).UE;
    const actual = chances ? from : from + (100 * ratesAt(Math.min(MONTHS - 1, month + 1)).UE - from) * Math.min(1, into);
    if (chances) {
      const live = unemploymentRate({ E: now[0], U: now[1], N: now[2] });
      panel.read(tall ? `${live.toFixed(1)}%, settles at ${settledRate(chances).toFixed(1)}%` : `Unemployment ${live.toFixed(1)}%, settles at ${settledRate(chances).toFixed(1)}%. Actual: ${rate === null ? 'not collected' : `${rate.toFixed(1)}%`}`);
    } else panel.read(rate === null ? 'Unemployment: not collected' : `Unemployment ${rate.toFixed(1)}%`);
    panel.chance(actual, chosen);
    // The two boards of the gate
    school.gap += (Math.min(1, (chosen ?? actual) / 40) - school.gap) * Math.min(1, dtOf * 3 + (calm ? 1 : 0));
    const { at, across, half } = plan.gate;
    for (const { side, shadow, seat } of boards) {
      const inner = half * (0.06 + 0.90 * school.gap);
      const outer = half * 1.42;
      const mid = (side * (inner + outer)) / 2;
      seat.set(at[0] + across[0] * mid + shadow * 0.010, at[1] + across[1] * mid - shadow * 0.008, (outer - inner) / 2, half * 0.17);
    }
  };

  let dtOf = 0;
  let laid = 0;
  let busy = false;
  if (calm) {
    panel.show();
    // A few seconds of swimming, so that the still shows fish that have found their places
    for (let i = 0; i < 160; i++) school.step(0.05);
  }
  stage.run((dt, time) => {
    clock = time;
    dtOf = dt;
    step(dt);
    see(dt);
    look();
    if (!calm) {
      air.uTime.value = 60 + clock;
      for (const r of rings) if (r.w > 0) { r.z += dt; if (r.z > 5) r.w = 0; }
      fallen?.step(dt, clock, (x, y) => touch(x, y, 0.35));
    }
    readings();
    school.write(order);
    swimming.needsUpdate = true;
    renderer.setClearColor(0x000000, 0);
    for (const [s, to] of [[light, caustic], [below, under]] as const) {
      renderer.setRenderTarget(to);
      renderer.clear();
      renderer.render(s, plainCamera);
    }
    renderer.setRenderTarget(null);
  }, () => {
    const area = measure();
    const ratio = stage.rows / size.h;
    under.setSize(Math.ceil(size.w * ratio), Math.ceil(size.h * ratio));
    if (area.clone().sub(air.uArea.value).length() < 0.004) return;
    // While a window is being pulled about, paint the garden once it comes to rest
    clearTimeout(laid);
    if (!busy) { busy = true; lay(area); } else laid = window.setTimeout(() => lay(measure()), 220);
  });

  const follow = (fish: number) => {
    followed = fish;
    say(describeFish(school.pond[fish], nameOf(month), chances || since[fish] < 0 ? undefined : nameOf(since[fish])));
  };
  let entered = false;
  let turns = 0;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.key === 'Escape' && followed >= 0) { followed = -1; say(INVITE); }
  };
  container.addEventListener('keydown', keys);

  return {
    drag(dx, dy, at) {
      if (!at) {
        const by = dx ? -Math.sign(dx) : Math.sign(dy) * 12;
        pick(Math.max(0, Math.min(MONTHS - 1, month + by)), true);
        return;
      }
      const early = !free;
      begin();
      if (early) say(INVITE);
      const [x, y] = under_(at.x, at.y);
      school.part(x, y, plan.fish * 2.6);
      if (calm) { for (let i = 0; i < 2; i++) school.step(0.03); return; }
      if (Math.hypot(x - stirred.x, y - stirred.y) > 0.035) { touch(x, y, 0.45); stirred.set(x, y); }
    },
    tap(px, py) {
      const early = !free;
      begin();
      if (entered) {
        // Enter has no place of its own: it goes to a fish of the small pond, then of the great one, then of the third
        entered = false;
        const pond = [1, 0, 2][turns++ % 3];
        const there = order.filter((i) => school.pond[i] === pond && i !== followed);
        follow(there[there.length - 1 - (turns % 7)] ?? there[0]);
        return;
      }
      const [x, y] = under_(px, py);
      touch(x, y, 0.9);
      const fish = school.nearest(x, y, plan.fish * (early ? 0.5 : 1.1));
      if (fish >= 0 && fish !== followed) {
        follow(fish);
      } else { followed = -1; say(INVITE); }
    },
    dispose() {
      clearTimeout(laid);
      container.removeEventListener('keydown', keys);
      panel.dispose();
      names.dispose();
      dusk.remove();
      shade.remove();
      garden?.dispose();
      cloud.dispose();
      caustic.dispose();
      under.dispose();
      for (const s of [light, below]) s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      strip.dispose();
      stage.dispose();
    },
  };
}
