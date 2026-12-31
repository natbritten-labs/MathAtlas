import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { crossing, dimes, fleet, gainOf, haggle, lottery, TOP_PRICE, underCap, type Deal } from '@/lib/supply-and-demand/floating-market';
import { mulberry32 } from '@/lib/supply-and-demand/markets';
import { Flotilla } from './flotilla';
import { createPanel } from './panel';
import { GAIN_FRAGMENT, GAIN_VERTEX, LINE_FRAGMENT, LINE_VERTEX, SOLID_FRAGMENT, SOLID_VERTEX, STIR_FRAGMENT, STIR_VERTEX, WATER_FRAGMENT, WATER_VERTEX } from './shaders';
import { ABREAST, BASKET_AT, basketShape, boatShape, clothShape, heapShape, lanternShape, LOAD_AT, lotusShape, padShape, parasolShape, posyShape } from './shapes';
import { frondTexture, netTexture, waveTexture } from './water';
import { capped, FREED, HAGGLE, INVITE, later, money, moved, near, result, story, tellBoat, TIMES } from './words';

/** The morning of the opening. Its prices are as they came out of the haggling. */
const SEED = { large: 3, small: 8 };
const FOV = 30;
const REACH = 2;            // dollars a line can be moved either way
const RINGS = 6;
const LONGEST = 200;        // lines on the water
/** Seconds without a touch before the boats haggle again by themselves */
const IDLE = 34;
/** Seconds it takes two boats to come alongside */
const LEAD = 4.2;

type Ink = [number, number, number];
const DEMAND: Ink = [0.16, 0.95, 2.10];
const SUPPLY: Ink = [2.10, 0.66, 0.10];
const GOLD: Ink = [1.90, 1.25, 0.46];
const PALE: Ink = [0.80, 0.92, 0.88];
const ROSE: Ink = [2.0, 0.16, 0.30];

/** Where a price may stand beside its lantern */
const SIDES = [[0, -1], [0, 1], [1, -0.4], [-1, -0.4], [1, 0.6], [-1, 0.6], [0, -1.9], [0, 1.9], [1.9, 0], [-1.9, 0]];

interface View { x: number; z: number; far: number; pitch: number; yaw: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  /** A boat is about as long as a basket is wide on the chart. On a phone it is larger, to be seen. */
  const BOAT = small ? 1.20 : 1.15;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.12, radius: 0.45, threshold: 1.15 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.fov = FOV;
  camera.near = 0.3;
  camera.far = 140;

  // ---- the market
  let more = 0;
  let dearer = 0;
  let cap: number | null = null;
  let boats = fleet(small);
  let cross = crossing(boats);
  const each = boats.values.length;
  let seed = small ? SEED.small : SEED.large;
  let deals: Deal[] = haggle(boats, mulberry32(seed));
  /** Whether the deals were haggled for, or are those that the crossing calls for */
  let haggled = true;
  let struck = calm ? deals.length : 0;
  const owner = Array.from({ length: each }, (_, j) => each + j);
  const boughtFor = (i: number) => {
    const k = deals.findIndex((d) => (i < each ? d.buyer === i : d.seller === i - each));
    return k >= 0 && k < struck ? deals[k].price : null;
  };

  // ---- the chart on the water, in units of one basket's width
  let unit = 60;              // pixels to a unit, seen from straight above
  let rise = 0.6;             // units to a dollar
  const box = { left: 0, right: 0, top: 0, bottom: 0 };
  const across = (k: number) => k - each / 2;
  const up = (price: number) => (TOP_PRICE / 2 - price) * rise;
  const above: View = { x: 0, z: 0, far: 25, pitch: Math.PI / 2, yaw: 0 };
  const lean: View = { ...above };
  const measure = () => {
    box.left = small ? 46 : 92;
    box.right = size.w - (small ? 14 : 58);
    box.top = small ? Math.max(238, size.h * 0.28) : Math.max(170, size.h * 0.225);
    box.bottom = size.h - (small ? 252 : 122);
    unit = (box.right - box.left) / each;
    rise = (box.bottom - box.top) / TOP_PRICE / unit;
    const half = Math.tan((FOV * Math.PI) / 360);
    above.far = size.h / unit / (2 * half);
    above.x = (size.w / 2 - (box.left + box.right) / 2) / unit;
    above.z = (size.h / 2 - (box.top + box.bottom) / 2) / unit;
    Object.assign(lean, { x: small ? 0 : -0.3, z: above.z * (small ? 0.75 : 0.7), far: above.far * (small ? 0.80 : 0.86), pitch: 1.0, yaw: 0 });
  };
  size.w = container.clientWidth;
  size.h = container.clientHeight;
  measure();

  const rand = mulberry32(17);
  const deep = (TOP_PRICE / 2) * rise;

  /** Where each boat belongs. Two that would lie on top of each other near the crossing move apart by up to half a boat's width each. */
  const places = (by: number, dear: number): [number, number][] => {
    const usual = fleet(small);
    const out: [number, number][] = [];
    const wide = 2 * ABREAST * BOAT;
    const pair = usual.values.map((v, k) => {
      let [b, s] = [up(v + by), up(usual.costs[k] + dear)];
      const gap = s - b;            // more than 0 where the buyer would pay more
      if (Math.abs(gap) < wide) { const push = ((gap >= 0 ? 1 : -1) * wide - gap) / 2; b -= push; s += push; }
      return [b, s];
    });
    for (const which of [0, 1]) pair.forEach((p, k) => out.push([across(k + 0.5), p[which]]));
    return out;
  };

  const fleetOf = new Flotilla(each, BOAT, { left: across(0) + 0.3, right: across(each) - 0.3, back: -deep * 0.92, front: deep * 0.92 }, rand, places(0, 0));

  // ---- what the shaders share
  const waves = waveTexture(renderer);
  const net = netTexture(renderer);
  const frond = frondTexture(size.h > size.w);
  const maps = { type: THREE.HalfFloatType, format: THREE.RGBAFormat } as const;
  const fine = small ? 1024 : 2048;
  const shade = new THREE.WebGLRenderTarget(fine, fine, { ...maps, generateMipmaps: false });
  const stirred = new THREE.WebGLRenderTarget(fine / 2, fine / 2, { ...maps, depthBuffer: false });
  const mirror = new THREE.WebGLRenderTarget(4, 4, maps);
  const air = {
    uTime: { value: 40 }, uRect: { value: new THREE.Vector4(0, 0, 12, 12) }, uWide: { value: new THREE.Vector4(0, 0, 12, 12) },
    uShade: { value: shade.texture as THREE.Texture }, uFrond: { value: frond as THREE.Texture }, uMist: { value: 0 }, uNarrow: { value: small ? 1 : 0 },
    uPixel: { value: 0.01 }, uBoat: { value: BOAT }, uWaves: { value: waves as THREE.Texture }, uNet: { value: net as THREE.Texture }, uBanks: { value: 0 },
  };
  const pass = { value: 0 };

  // ---- things that stand on the water
  const solids = new THREE.Group();
  scene.add(solids);
  const stuff = new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, uniforms: { ...air, uPass: pass }, side: THREE.DoubleSide });
  const crowd = (shape: THREE.BufferGeometry, most: number) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = shape.index;
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    const kinds = ['iPose', 'iRock', 'iCoat'].map((name) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    });
    g.instanceCount = most;
    const mesh = new THREE.Mesh(g, stuff);
    mesh.frustumCulled = false;
    solids.add(mesh);
    const [pose, rock, coat] = kinds;
    return { pose, rock, coat, geometry: g, sent() { for (const a of kinds) a.needsUpdate = true; } };
  };
  const hulls = crowd(boatShape(small), each * 2);
  const fruit = crowd(basketShape(small), each);
  const lanterns = crowd(lanternShape(), each);
  const own = fleetOf.boats.map((_, i) => [i === deals[0].buyer || i === each + deals[0].seller ? 0.1 : rand(), rand()]);
  /** Some of the boats carry a sunshade */
  const shaded = fleetOf.boats.map((_, i) => i).filter((i) => (i * 7 + (i >= each ? 3 : 0)) % 4 === 0 && i !== deals[0].buyer && i !== each + deals[0].seller);
  const sunshades = crowd(parasolShape(), shaded.length);
  const tints = shaded.map((i) => [i < each ? 1 : 0, rand()]);
  const dim = new Float32Array(each * 2);
  /** What else they carry, forward of the basket: fruit in many of the sellers' boats, flowers and folded cloth in others */
  const loads = [heapShape(small), posyShape(small), clothShape()].map((shape, kind) => {
    const of = fleetOf.boats.map((_, i) => i).filter((i) => {
      if (i === deals[0].buyer) return kind === 2;
      if (i === each + deals[0].seller) return kind === 1;
      return (i < each ? [1, 2, 1, 2, 2, 1, 2] : [0, 1, 0, 2, 0, 0, 1])[(i * 5) % 7] === kind;
    });
    return { of, tints: of.map((i) => [i === each + deals[0].seller ? 0.8 : rand(), rand()]), ...crowd(shape, of.length) };
  });

  // Lilies along the banks, and a few lotuses among them
  const pads = crowd(padShape(), small ? 70 : 150);
  const lotuses = crowd(lotusShape(), small ? 8 : 16);
  const plant = () => {
    const next = mulberry32(23);
    const [w, h] = [size.w / unit / 2, size.h / unit / 2];
    const chart = { left: across(0) - box.left / unit, right: across(each) + 0.15, back: up(TOP_PRICE) - 0.3, front: up(0) + (small ? 1.1 : 0.45) };
    const spots: [number, number, number][] = [];
    const patches = small
      ? [[-1, -0.72, 1.5], [1, -0.55, 1.6], [-1, 0.74, 1.8], [1, 0.62, 1.6], [0.3, 0.98, 1.6], [0.9, -1, 1.4]]
      : [[-1, -0.55, 2.2], [-0.98, 0.52, 2.3], [1, -0.72, 2.6], [1, 0.42, 2.0], [0.42, 1, 2.2], [-0.45, 1.02, 1.8], [0.55, -1, 2.2], [-0.7, -1, 2]];
    let tries = 0;
    while (spots.length < pads.pose.count && tries++ < 9000) {
      const [cx, cz, r] = patches[Math.floor(next() * patches.length)];
      const [a, d] = [next() * 6.283, r * Math.sqrt(next())];
      const [x, z] = [above.x + cx * w + d * Math.cos(a), above.z + cz * h + d * 0.8 * Math.sin(a)];
      const s = 0.13 + 0.27 * next() ** 1.4;
      if (x > chart.left - s && x < chart.right + s && z > chart.back - s && z < chart.front + s) continue;
      if (spots.some(([px, pz, ps]) => Math.hypot(px - x, pz - z) < (ps + s) * 0.90)) continue;
      spots.push([x, z, s]);
    }
    const flowers = spots.filter(([, , s]) => s > 0.24);
    for (let i = 0; i < pads.pose.count; i++) {
      const [x, z, s] = spots[i] ?? [0, 0, 0];
      pads.pose.setXYZW(i, x, spots[i] ? 0.006 : -1, z, next() * 6.283);
      pads.rock.setXYZW(i, 0, 0, 0, s);
      pads.coat.setXYZW(i, 1, next(), next(), 0);
    }
    for (let i = 0; i < lotuses.pose.count; i++) {
      const f = flowers[Math.floor((i / lotuses.pose.count) * flowers.length)];
      lotuses.pose.setXYZW(i, (f?.[0] ?? 0) + 0.16, 0.02, (f?.[1] ?? 0) - 0.12, next() * 6.283);
      lotuses.rock.setXYZW(i, 0.1 * (next() - 0.5), 0.1 * (next() - 0.5), 0, f ? 0.75 + 0.55 * next() : 0);
      lotuses.coat.setXYZW(i, 1, next(), next(), 0);
    }
    pads.sent();
    lotuses.sent();
  };

  // ---- the water, and what is drawn on it
  const chosen = new THREE.Vector4();
  const clear = { value: 0 };
  const screen = { value: new THREE.Vector2(1, 1) };
  const sea = new THREE.PlaneGeometry(260, 260);
  sea.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(sea, new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT,
    uniforms: { ...air, uStir: { value: stirred.texture }, uMirror: { value: mirror.texture }, uScreen: screen, uClear: clear, uChosen: { value: chosen } },
  }));
  water.frustumCulled = false;
  water.renderOrder = -2;
  scene.add(water);

  const square = new THREE.PlaneGeometry(2, 2);
  const flat = (names: [string, number][], most: number, vertexShader: string, fragmentShader: string, order: number) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = square.index;
    g.setAttribute('position', square.getAttribute('position'));
    const sets = names.map(([name, wide]) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(most * wide), wide).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    });
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...air }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    let n = 0;
    return {
      mesh,
      start() { n = 0; },
      add(...values: number[][]) { if (n < most) { values.forEach((v, i) => (sets[i].array as Float32Array).set(v, n * sets[i].itemSize)); n++; } },
      sent() { g.instanceCount = n; mesh.visible = n > 0; for (const a of sets) a.needsUpdate = true; },
    };
  };
  const gains = flat([['iBox', 4], ['iInk', 4]], each * 2, GAIN_VERTEX, GAIN_FRAGMENT, 1);
  const lines = flat([['iEnds', 4], ['iInk', 4], ['iWide', 1]], LONGEST, LINE_VERTEX, LINE_FRAGMENT, 2);
  scene.add(gains.mesh, lines.mesh);

  const stir = new THREE.Scene();
  const wakes = flat([['iPlace', 4], ['iForce', 1]], each * 2 + RINGS, STIR_VERTEX, STIR_FRAGMENT, 0);
  const wakeStuff = wakes.mesh.material as THREE.ShaderMaterial;
  wakeStuff.blendDst = THREE.OneFactor;
  wakeStuff.depthTest = false;
  stir.add(wakes.mesh);
  const rings = Array.from({ length: RINGS }, () => ({ x: 0, z: 0, age: 9 }));
  let nextRing = 0;
  const ringAt = (x: number, z: number) => { Object.assign(rings[nextRing], { x, z, age: 0 }); nextRing = (nextRing + 1) % RINGS; };

  // ---- what happens
  let clock = 0;
  let free = calm;
  let lined = calm;                       // the boats are in line, or on their way there
  let formed = calm ? 9 : 0;              // seconds since they set out for it
  let shownMore = 0;
  let shownDearer = 0;
  let begun = 0;                          // when the present morning began
  let hoursOf: number[] = [];             // when each deal is struck
  let sent = 0;                           // how many pairs have been sent to meet
  let asked = false;                      // the visitor asked for this morning
  let quiet = 0;                          // seconds since the last touch
  let picked = -1;
  let untold = 0;                         // seconds until a change is put into words
  let news = '';
  const parting: { at: number; buyer: number; seller: number }[] = [];
  const moves = Array.from({ length: each }, () => ({ from: -1, t: 1 }));
  const floats = Array.from({ length: each }, () => ({ x: 0, z: 0, t: calm ? 1 : 0, size: 0, price: 0 }));
  const spots_ = floats.map(() => ({ side: 0, x: 0, y: 0, dim: 1, shown: false }));
  const lit = { lines: calm ? 1 : 0, gains: calm ? 1 : 0, fade: calm ? 1 : 0 };

  const hand = (seller: number, to: number, quick = false) => {
    if (owner[seller] === to) return;
    moves[seller] = { from: owner[seller], t: quick ? 1 : 0 };
    owner[seller] = to;
  };
  /** Everybody has what the present deals leave them with */
  const settle = () => {
    const holds = owner.map((_, j) => each + j);
    deals.slice(0, struck).forEach((d) => { holds[d.seller] = d.buyer; });
    holds.forEach((to, j) => hand(j, to, calm));
  };
  const strike = (k: number, still = false) => {
    const d = deals[k];
    const [a, b] = [fleetOf.boats[d.buyer], fleetOf.boats[each + d.seller]];
    const [x, z] = still ? [across(k + 0.5), up(d.price)] : [(a.x + b.x) / 2, (a.z + b.z) / 2];
    // The lantern is set down behind them
    const aft = still ? 0 : (k ? 0.72 : 0.30) * BOAT, near = still || k ? 0 : 0.62 * BOAT;
    Object.assign(floats[k], { x: x - aft * Math.cos(a.heading) - near * Math.sin(a.heading), z: z - aft * Math.sin(a.heading) + near * Math.cos(a.heading), t: still ? 1 : 0, price: d.price });
    if (still) return;
    hand(d.seller, d.buyer);
    ringAt(x, z);
    parting.push({ at: clock + 1.9, buyer: d.buyer, seller: each + d.seller });
  };
  const lineUp = (seconds: number) => {
    lined = true;
    formed = 0;
    parting.length = 0;
    // What was still to be agreed is agreed on the way
    while (struck < deals.length) strike(struck++, true);
    settle();
    fleetOf.line(places(shownMore, shownDearer), calm ? 0 : seconds);
  };
  const morning = (first: number, gap: number) => {
    begun = clock;
    sent = struck = 0;
    hoursOf = deals.map((_, k) => begun + first + k * gap);
    lined = false;
    lit.lines = lit.gains = 0;
    owner.forEach((_, j) => hand(j, each + j));
    fleetOf.scatter();
  };
  const reckon = () => { boats = fleet(small, more, dearer); cross = crossing(boats); };
  /** The deals that a single price brings about: at the crossing, or at the cap if it is lower */
  const plain = () => {
    haggled = false;
    if (cap !== null && underCap(boats, cap).short) deals = lottery(boats, cap, mulberry32(seed));
    else deals = cross ? Array.from({ length: cross.q }, (_, k) => ({ buyer: k, seller: k, price: cross!.price, call: 0 })) : [];
    struck = deals.length;
    settle();
  };
  const begin = () => {
    quiet = 0;
    if (free) return;
    free = true;
    fleetOf.leave(null);
    if (!lined) lineUp(3.4);
    panel.show();
  };
  const shift = (d: number, s: number, demand: boolean) => {
    begin();
    const fit = (x: number) => dimes(Math.max(-REACH, Math.min(REACH, x)));
    if (!lined) lineUp(3.4);
    if (fit(d) === more && fit(s) === dearer) return;
    [more, dearer] = [fit(d), fit(s)];
    reckon();
    plain();
    panel.set(more, dearer);
    news = cap !== null && underCap(boats, cap).short ? capped(cap, underCap(boats, cap)) : moved(demand, demand ? more : dearer, cross);
    untold = 0.35;
    if (calm) { say(news); untold = 0; shownMore = more; shownDearer = dearer; fleetOf.line(places(more, dearer), 0); }
  };
  const again = (byVisitor: boolean) => {
    if (byVisitor) begin();
    if (!lined) return;
    asked = byVisitor;
    if (byVisitor) picked = -1;
    seed = 1 + Math.floor(Math.random() * 1e6);
    deals = haggle(boats, mulberry32(seed), cap ?? Infinity);
    haggled = true;
    untold = 0;
    floats.forEach((f) => { f.t = 0; f.size = calm ? 0 : f.size; });
    if (calm) {
      struck = 0;
      while (struck < deals.length) strike(struck++, true);
      settle();
      say(verdict());
      return;
    }
    if (byVisitor) say(HAGGLE);
    morning(LEAD + 0.9, 0.95);
  };
  const verdict = () => result(deals, gainOf(boats, deals), cross, cap,
    cap !== null && underCap(boats, cap).short ? boats.values.filter((v, i) => v >= cap! && !deals.some((d) => d.buyer === i)).length : 0);

  const panel = createPanel(container, small, {
    demand: (by) => shift(by, dearer, true),
    supply: (by) => shift(more, by, false),
    haggle: () => again(true),
    cap() {
      begin();
      if (!lined) lineUp(3.4);
      cap = cap === null && cross ? Math.round((cross.price - 1.8) * 2) / 2 : null;
      panel.capped(cap !== null);
      plain();
      untold = 0;
      picked = -1;
      say(cap === null ? FREED : capped(cap, underCap(boats, cap)));
    },
  });

  // ---- the opening
  const first = deals[0];
  // They meet close to where the lantern of their deal will be
  const spot = { x: across(0.5) + (small ? 0.8 : 1.25), z: up(first.price) - (small ? 0.5 : 0.35), heading: small ? -0.62 : -0.46, r: small ? 2.6 : 3.2 };
  if (calm) {
    deals.forEach((_, k) => strike(k, true));
    fleetOf.line(places(0, 0), 0);
    settle();
    panel.show();
  } else {
    // The first two are on their own to begin with
    fleetOf.leave(spot);
    fleetOf.strew();
    // The seller waits, and the buyer comes up from behind on the near side
    fleetOf.put(first.buyer, spot.x - (small ? 1.0 : 1.35), spot.z + (small ? 1.5 : 1.35), -0.75);
    fleetOf.put(each + first.seller, spot.x - 0.50, spot.z - 0.02, -0.30);
    fleetOf.meet(first.buyer, each + first.seller, 4.7, spot);
    sent = 1;
    const rest = deals.length - 1;
    const [from, to] = [TIMES.rise + 2.6, TIMES.line - 1.5];
    hoursOf = deals.map((_, k) => (k === 0 ? TIMES.deal + 0.5 : from + ((k - 1) / Math.max(1, rest - 1)) * (to - from)));
  }
  const words = cross ? story(boats, deals, cross) : [];
  const cues: { at: number; go: () => void }[] = calm ? [] : [
    { at: TIMES.rise, go: () => fleetOf.leave(null) },
    { at: TIMES.line, go: () => lineUp(5) },
    { at: TIMES.harvest + 0.6, go: () => { dearer = 2; reckon(); plain(); panel.set(more, dearer); panel.show(); } },
    { at: TIMES.over, go: () => { begin(); say(INVITE); } },
  ];

  const happen = (dt: number) => {
    if (!free) {
      while (words[0] && clock > words[0][0]) say(words.shift()![1]);
      while (!free && cues[0] && clock > cues[0].at) cues.shift()!.go();
    }
    if (calm) return;
    while (!lined && sent < deals.length && clock > hoursOf[sent] - LEAD) { fleetOf.meet(deals[sent].buyer, each + deals[sent].seller, LEAD - 0.4); sent++; }
    while (!lined && struck < deals.length && clock > hoursOf[struck]) strike(struck++);
    while (parting[0] && clock > parting[0].at) { const p = parting.shift()!; if (free || clock > TIMES.rise - 1) fleetOf.part(p.buyer, p.seller); else { p.at = TIMES.rise; parting.unshift(p); break; } }
    if (free && !lined && struck === deals.length && clock > (hoursOf[struck - 1] ?? begun + 3) + 2.4) {
      lineUp(4.6);
      if (asked) { news = verdict(); untold = 3.4; }
    }
    if (untold > 0 && (untold -= dt) <= 0) say(news);
    quiet += dt;
    if (free && lined && quiet > IDLE && formed > IDLE * 0.5) { picked = -1; again(false); quiet = IDLE - 24; }
    fleetOf.step(dt, 0.4 + 0.52 * Math.min(1, struck / Math.max(1, deals.length - 3)));
    if (lined) {
      formed += dt;
      const still = Math.abs(shownMore - more) + Math.abs(shownDearer - dearer) < 1e-3;
      const e = 1 - Math.exp(-dt * (free ? 7 : 1.9));
      shownMore += (more - shownMore) * e;
      shownDearer += (dearer - shownDearer) * e;
      if (!still) fleetOf.nudge(places(shownMore, shownDearer));
    }
    const ready = lined && formed > (free ? 2.6 : TIMES.curves - TIMES.line - 1);
    lit.lines += ((ready ? 1 : 0) - lit.lines) * Math.min(1, dt * (ready ? 1.4 : 5));
    const glow = lined && (free ? formed > 3.2 : clock > TIMES.gains + 0.4);
    lit.gains = Math.max(0, Math.min(1, lit.gains + (glow ? dt / 1.8 : -dt * 3)));
    lit.fade += ((glow ? 1 : 0) - lit.fade) * Math.min(1, dt * 2);
    for (const r of rings) r.age += dt;
  };

  // ---- the eye
  const view: View = { ...above };
  const mix = (a: View, b: View, t: number): View => ({
    x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, far: Math.exp(Math.log(a.far) + (Math.log(b.far) - Math.log(a.far)) * t),
    pitch: a.pitch + (b.pitch - a.pitch) * t, yaw: a.yaw + (b.yaw - a.yaw) * t,
  });
  const look = (dt: number) => {
    if (!free) {
      const drift = clock / TIMES.rise;
      const close: View = { x: spot.x - (small ? 0.12 : 0), z: spot.z - (small ? 0.30 : 0.26), far: small ? 6.4 : 3.9 - 0.3 * drift, pitch: 0.40 + 0.05 * drift, yaw: 0.42 - 0.20 * drift };
      const t = smooth((clock - TIMES.rise + 0.5) / 5.6);
      const s = smooth((clock - TIMES.line + 0.2) / 4.2);
      Object.assign(view, mix(mix(close, lean, t), above, s));
    } else {
      const e = calm ? 1 : 1 - Math.exp(-dt * 1.5);
      Object.assign(view, mix(view, lined ? above : lean, e));
    }
    const { x, z, far, pitch, yaw } = view;
    const [cp, sp, cy, sy] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
    camera.position.set(x + far * cp * sy, far * sp, z + far * cp * cy);
    camera.up.set(-sp * sy, cp, -sp * cy);
    camera.lookAt(x, 0, z);
    camera.updateMatrixWorld();
    const low = Math.min(1, Math.max(0, (Math.PI / 2 - pitch) / 0.25));
    clear.value = low;
    air.uMist.value = 0.045 * smooth((1.25 - pitch) / 0.7) * Math.min(1, 9 / far);
    air.uBanks.value = smooth((pitch - 0.8) / 0.5);
    air.uPixel.value = (2 * far * Math.tan((FOV * Math.PI) / 360)) / size.h;
    // The maps cover what can be seen of the water
    const tan = Math.tan((FOV * Math.PI) / 360);
    let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      ray.set(u * tan * camera.aspect, v * tan, -1).applyQuaternion(camera.quaternion);
      const long = ray.y < -0.02 ? Math.min(camera.position.y / -ray.y, far * 3.2) : far * 3.2;
      const [px, pz] = [camera.position.x + ray.x * long, camera.position.z + ray.z * long];
      [x0, x1, z0, z1] = [Math.min(x0, px), Math.max(x1, px), Math.min(z0, pz), Math.max(z1, pz)];
    }
    air.uRect.value.set((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.6, (z1 - z0) / 2 + 0.6);
  };
  const ray = new THREE.Vector3();
  const seen = (x: number, y: number, z: number): [number, number] => {
    ray.set(x, y, z).project(camera);
    return [((ray.x + 1) / 2) * size.w, ((1 - ray.y) / 2) * size.h];
  };
  const touched = (px: number, py: number): [number, number] => {
    const tan = Math.tan((FOV * Math.PI) / 360);
    ray.set(((px / size.w) * 2 - 1) * tan * camera.aspect, (1 - (py / size.h) * 2) * tan, -1).applyQuaternion(camera.quaternion);
    const long = camera.position.y / Math.max(0.02, -ray.y);
    return [camera.position.x + ray.x * long, camera.position.z + ray.z * long];
  };

  // ---- drawing it
  const pose = (dt: number) => {
    const t = air.uTime.value;
    // In line they stay on their places, but never quite still
    const ease = lined ? smooth((formed - 4) / 3) : 0;
    const lie = fleetOf.boats.map((b) => ({
      ...b,
      x: b.x + ease * 0.020 * Math.sin(t * 0.42 + b.phase), z: b.z + ease * 0.020 * Math.sin(t * 0.51 + b.phase * 1.9),
      heading: b.heading + ease * 0.050 * Math.sin(t * 0.36 + b.phase * 2.7),
    }));
    const along = (i: number, by: number) => [lie[i].x + Math.cos(lie[i].heading) * by * BOAT, lie[i].z + Math.sin(lie[i].heading) * by * BOAT, lie[i].heading];
    lie.forEach((b, i) => {
      const buyer = i < each;
      const [r, r2] = own[i];
      const bob = 0.006 * Math.sin(t * 1.1 + b.phase);
      const roll = 0.035 * Math.sin(t * 0.9 + b.phase * 2.3);
      const pitch = 0.012 * Math.sin(t * 0.7 + b.phase * 1.7) + Math.min(0.03, b.speed * 0.03);
      const stroke = Math.sin(t * 2.6 + b.phase) * Math.min(1, b.speed * 3);
      hulls.pose.setXYZW(i, b.x, bob, b.z, b.heading);
      hulls.rock.setXYZW(i, roll, pitch, stroke, BOAT);
      const out = lit.fade * (boughtFor(i) === null ? 1 : 0);
      dim[i] += (out - dim[i]) * (calm ? 1 : Math.min(1, dt * 3));
      hulls.coat.setXYZW(i, buyer ? 1 : 0, r, r2, picked === i ? 0 : dim[i]);
    });
    hulls.sent();
    for (const { of, tints: own_, pose: at, rock, coat, sent } of loads) {
      of.forEach((i, k) => {
        const [x, z, h] = along(i, LOAD_AT);
        at.setXYZW(k, x, 0.020 * BOAT + 0.006 * Math.sin(t * 1.1 + lie[i].phase), z, h);
        rock.setXYZW(k, 0.035 * Math.sin(t * 0.9 + lie[i].phase * 2.3), 0, 0, BOAT);
        coat.setXYZW(k, i < each ? 1 : 0, own_[k][0], own_[k][1], picked === i ? 0 : dim[i]);
      });
      sent();
    }
    shaded.forEach((i, k) => {
      const b = lie[i];
      const [c, s] = [Math.cos(b.heading), Math.sin(b.heading)];
      sunshades.pose.setXYZW(k, b.x - 0.318 * BOAT * c, 0, b.z - 0.318 * BOAT * s, b.heading + own[i][0] * 6);
      sunshades.rock.setXYZW(k, 0.10 * Math.sin(t * 0.9 + b.phase), 0.10, 0, BOAT);
      sunshades.coat.setXYZW(k, tints[k][0], tints[k][1], 0, picked === i ? 0 : dim[i]);
    });
    sunshades.sent();
    owner.forEach((to, j) => {
      const m = moves[j];
      if (m.t < 1) m.t = Math.min(1, m.t + dt / (lined ? 1.5 : 1.7));
      const e = smooth(m.t);
      let [x, z, h] = along(to, BASKET_AT);
      let y = 0.022 * BOAT + 0.006 * Math.sin(t * 1.1 + fleetOf.boats[to].phase);
      if (e < 1) {
        const [a, b, g] = along(m.from, BASKET_AT);
        const far = Math.hypot(x - a, z - b);
        [x, z] = [a + (x - a) * e, b + (z - b) * e];
        h = g + Math.atan2(Math.sin(h - g), Math.cos(h - g)) * e;
        y += Math.sin(Math.PI * e) * Math.min(0.5, 0.16 + 0.12 * far);
      }
      fruit.pose.setXYZW(j, x, y, z, h);
      fruit.rock.setXYZW(j, 0, 0, 0, BOAT);
      fruit.coat.setXYZW(j, 1, own[j][0], own[j][1], dim[to] * e + (m.from >= 0 ? dim[m.from] * (1 - e) : 0));
    });
    fruit.sent();
    floats.forEach((f, k) => {
      const on = haggled && k < struck;
      f.size += ((on ? 1 : 0) - f.size) * (calm ? 1 : Math.min(1, dt * 3));
      // The first one waits beside its boats until the others can be seen
      if (on && (k || free || clock > TIMES.rise)) f.t = Math.min(1, f.t + dt / 2.2);
      const e = smooth(f.t);
      const [x, z] = [f.x + (across(k + 0.5) - f.x) * e, f.z + (up(f.price) - f.z) * e];
      // One that lies where a boat does is carried on it
      const over = lined && cross && k >= cross.q ? 0.17 * smooth(formed / 3) : 0;
      lanterns.pose.setXYZW(k, x, over + 0.004 * Math.sin(t + k), z, k * 1.3 + 0.1 * Math.sin(t * 0.3 + k));
      lanterns.rock.setXYZW(k, 0.04 * Math.sin(t * 0.8 + k), 0.04 * Math.cos(t * 0.7 + k), 0, Math.max(0.0001, f.size) * (small ? 1.05 : 1.15));
      lanterns.coat.setXYZW(k, 1, (k * 0.37) % 1, 0, 0);
    });
    lanterns.sent();

    wakes.start();
    for (const b of lie) wakes.add([b.x, b.z, b.heading, Math.min(1.1, b.speed * 2.2)], [0]);
    for (const r of rings) if (r.age < 3) wakes.add([r.x, r.z, 0.45 + r.age * 0.36, -1], [(1 - r.age / 3) ** 1.5]);
    wakes.sent();

    if (picked >= 0) { const b = lie[picked]; chosen.set(b.x, b.z, b.heading, chosen.w); }
    chosen.w += ((picked >= 0 ? 1 : 0) - chosen.w) * (calm ? 1 : Math.min(1, dt * 6));
  };

  const draw = () => {
    lines.start();
    gains.start();
    const on = lit.lines;
    const usual = fleet(small);
    const line = (a: [number, number], b: [number, number], ink: Ink, alpha: number, wide: number) => { if (alpha > 0.004) lines.add([...a, ...b], [...ink, alpha], [wide]); };
    const [left, floor] = [across(0) - 0.12, up(0)];
    if (on > 0.004) {
      line([left, up(TOP_PRICE)], [left, floor], PALE, on * 0.42, 1.2);
      line([left, floor], [across(each) + 0.1, floor], PALE, on * 0.42, 1.2);
      const tick = 6 * air.uPixel.value;
      for (let p = 2; p <= 12; p += 2) line([left - tick, up(p)], [left, up(p)], PALE, on * 0.5, 1.2);
      for (let k = small ? 2 : 5; k <= each; k += small ? 2 : 5) line([across(k), floor], [across(k), floor + tick], PALE, on * 0.5, 1.2);
      // The two staircases, drawn from the left
      const drawn = on * (each + 1);
      for (const [limits, by, ink] of [[usual.values, shownMore, DEMAND], [usual.costs, shownDearer, SUPPLY]] as const) {
        limits.forEach((limit, k) => {
          const a = Math.min(1, Math.max(0, drawn - k));
          const z = up(limit + by);
          line([across(k), z], [across(k + 1), z], ink, a * 0.95, 1.6);
          if (k) line([across(k), up(limits[k - 1] + by)], [across(k), z], ink, a * 0.55, 1.2);
        });
      }
    }
    const short = cap !== null ? underCap(boats, cap) : null;
    const binding = !!short?.short;
    if (cross) {
      const price = cross.price;
      if (!binding) {
        line([left, up(price)], [across(cross.q), up(price)], GOLD, on * lit.fade * 0.95, 1.5);
        line([across(cross.q), up(price)], [across(cross.q), floor], GOLD, on * lit.fade * 0.75, -1.8);
        for (let k = 0; k < cross.q; k++) {
          const a = smooth(lit.gains * (cross.q + 3) / 3 - k / 3);
          const [v, c] = [usual.values[k] + shownMore, usual.costs[k] + shownDearer];
          if (a < 0.004 || v <= c) continue;
          const p = Math.min(v, Math.max(c, price));
          gains.add([across(k), up(v), across(k + 1), up(p)], [0.20, 0.80, 1.25, a]);
          gains.add([across(k), up(p), across(k + 1), up(c)], [1.75, 0.86, 0.17, a]);
        }
      }
    }
    if (cap !== null && short) {
      line([left, up(cap)], [across(each) + 0.1, up(cap)], GOLD, on * 0.95, 2);
      if (binding) {
        line([across(short.offered), up(cap)], [across(short.wanted), up(cap)], ROSE, on, 5);
        for (const k of [short.offered, short.wanted]) line([across(k), up(cap) - 0.12], [across(k), up(cap) + 0.12], ROSE, on, 2);
      }
    }
    lines.sent();
    gains.sent();
    label(on, binding ? short : null);
  };

  const label = (on: number, short: { offered: number; wanted: number; short: number } | null) => {
    const left = across(0) - 0.12;
    const tag = (key: string, text: string, x: number, z: number, dx: number, dy: number, a: number, colour?: string, align?: number, large?: boolean) => {
      const [px, py] = seen(x, 0, z);
      panel.tag(key, text, px + dx, py + dy, a, colour, align, large);
    };
    const price = short ? null : cross?.price ?? null;
    const marks = [price !== null && lit.fade > 0.3 ? price : null, cap].filter((p): p is number => p !== null);
    for (let p = 2; p <= 12; p += 2) tag(`p${p}`, `$${p}`, left, up(p), small ? -9 : -12, 0, on * (marks.some((m) => Math.abs(m - p) < (small ? 0.75 : 0.5)) ? 0 : 0.8), undefined, 1);
    for (let k = small ? 2 : 5; k <= each; k += small ? 2 : 5) tag(`q${k}`, `${k}`, across(k), up(0), 0, small ? 14 : 17, on * 0.8);
    if (!small) tag('price', 'price', left, up(TOP_PRICE), -12, 4, on * 0.7, undefined, 1);
    tag('baskets', 'baskets', across(small ? each : each - 0.6), up(0), 0, small ? 29 : 17, on * 0.7, undefined, small ? 1 : 0.5);
    tag('cross', cross && price !== null ? near(price) : '', left, up(price ?? 0), small ? -5 : -12, 0, price === null ? 0 : on * lit.fade, 'rgb(255 222 150)', 1, !small);
    tag('cap', cap !== null ? `cap ${money(cap)}` : '', small ? across(each) : left, up(cap ?? 0), small ? -4 : -12, small ? 12 : 0, cap === null ? 0 : on, 'rgb(255 222 150)', 1, !small);
    tag('short', short ? `short by ${short.short}` : '', across(short ? (short.offered + short.wanted) / 2 : 0), up(cap ?? 0), 0, small ? 14 : 18, short ? on : 0, 'rgb(255 170 184)', 0.5, true);
    const last = each - 0.5;
    const usual = fleet(small);
    tag('demand', 'demand', across(small ? each : last), up(usual.values[each - 1] + shownMore), 0, small ? 18 : 27, on, 'rgb(128 208 255)', small ? 1 : 0.5, true);
    tag('supply', 'supply', across(small ? each : last), up(usual.costs[each - 1] + shownDearer), 0, small ? -17 : -27, on, 'rgb(255 184 116)', small ? 1 : 0.5, true);
    // The price of each deal, while it is news
    const taken: [number, number][] = [];
    const wide = small ? 24 : 28;
    const near_ = fleetOf.boats.flatMap((b) => [-0.3, 0, 0.3].map((u) => seen(b.x + Math.cos(b.heading) * u * BOAT, 0.1, b.z + Math.sin(b.heading) * u * BOAT)));
    const hull = 0.16 * BOAT * unit * (above.far / view.far);
    floats.forEach((f, k) => {
      const age = clock - (hoursOf[k] ?? -99);
      const a = !calm && !lined && k < struck ? smooth(age * 3) * (1 - smooth((age - 3.2) / 0.8)) : 0;
      const e = smooth(f.t);
      const [px, py] = seen(f.x + (across(k + 0.5) - f.x) * e, 0, f.z + (up(f.price) - f.z) * e);
      const place = spots_[k];
      if (a > 0.01) {
        // The price goes to whichever side of its lantern has open water, and stays there while it can
        const off = Math.max(small ? 19 : 24, 0.13 * unit * (above.far / view.far) + 14);
        const fault = ([ux, uy]: number[]) => {
          const [x, y] = [px + ux * (off + 8), py + uy * off];
          let bad = 0;
          for (const [bx, by] of near_) bad += Math.max(0, hull + 9 - Math.hypot(Math.max(0, Math.abs(bx - x) - wide * 0.7), by - y));
          for (const [tx, ty] of taken) if (Math.abs(tx - x) < wide * 2 && Math.abs(ty - y) < 21) bad += 40;
          floats.forEach((o, j) => { if (j < struck && j !== k) { const g = smooth(o.t); const [lx, ly] = seen(o.x + (across(j + 0.5) - o.x) * g, 0, o.z + (up(o.price) - o.z) * g); if (Math.abs(lx - x) < wide + 6 && Math.abs(ly - y) < 17) bad += 15; } });
          return bad;
        };
        const now = fault(SIDES[place.side]);
        if (now > 2) { const all = SIDES.map(fault); const best = all.indexOf(Math.min(...all)); if (all[best] < now - 2) place.side = best; }
        const [ux, uy] = SIDES[place.side];
        const e2 = place.shown ? 0.14 : 1;
        place.x += (ux * (off + 8) - place.x) * e2;
        place.y += (uy * off - place.y) * e2;
        place.dim += ((fault(SIDES[place.side]) > 14 ? 0 : 1) - place.dim) * (place.shown ? 0.12 : 1);
        place.shown = true;
        taken.push([px + ux * (off + 8), py + uy * off]);
      } else place.shown = false;
      panel.tag(`d${k}`, money(f.price), px + place.x, py + place.y, a * place.dim, 'rgb(255 232 176)', 0.5, true);
    });
  };

  const readings = () => {
    if (!lined) { panel.read(`${struck} of ${each} baskets sold`, struck ? `The last deal was at ${money(deals[struck - 1].price)}` : 'Waiting for the first deal'); return; }
    const at = cross ? `The curves cross at ${near(cross.price)}` : 'The curves do not cross';
    const short = cap === null ? null : underCap(boats, cap);
    if (short?.short) panel.read(`${short.wanted} want a basket, ${short.offered} are for sale`, `${at}, above the cap`);
    else if (haggled && deals.length) panel.read(`${deals.length} baskets sold, the later ones near ${near(later(deals))}`, `${at}, with ${cross?.q ?? 0} baskets`);
    else panel.read(at, `${cross?.q ?? 0} baskets sold, ${money(cross?.gain ?? 0)} gained`);
  };

  stage.run((dt, time) => {
    clock = time;
    if (!calm) air.uTime.value = 40 + clock;
    happen(dt);
    look(dt);
    pose(dt);
    draw();
    readings();
    panel.busy(!lined);
    // First the shadows, then what the boats do to the water, then the reflections
    renderer.setClearColor(0x000000, 0);
    water.visible = false;
    const [g, l] = [gains.mesh.visible, lines.mesh.visible];
    gains.mesh.visible = lines.mesh.visible = false;
    pass.value = 2;
    // A map cannot be read while it is being written
    air.uShade.value = frond;
    renderer.setRenderTarget(shade);
    renderer.clear();
    renderer.render(scene, camera);
    air.uShade.value = shade.texture;
    pass.value = 1;
    if (clear.value > 0.01) {
      renderer.setRenderTarget(mirror);
      renderer.clear();
      renderer.render(scene, camera);
    }
    pass.value = 0;
    renderer.setRenderTarget(stirred);
    renderer.clear();
    renderer.render(stir, camera);
    renderer.setRenderTarget(null);
    water.visible = true;
    gains.mesh.visible = g;
    lines.mesh.visible = l;
  }, () => {
    measure();
    const ratio = stage.rows / size.h;
    screen.value.set(size.w * ratio, size.h * ratio);
    mirror.setSize(Math.ceil((size.w * ratio) / 2), Math.ceil((size.h * ratio) / 2));
    air.uWide.value.set(above.x, above.z, size.w / unit / 2, size.h / unit / 2);
    plant();
    if (lined) { fleetOf.nudge(places(shownMore, shownDearer)); floats.forEach((f, k) => { if (f.t === 1) { f.x = across(k + 0.5); f.z = up(f.price); } }); }
  });

  // ---- the visitor
  let grabbed: 'demand' | 'supply' | null = null;
  const pulled = [0, 0];
  let entered = false;
  let turn = 0;
  const release = () => { grabbed = null; };
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.key === 'Escape') { picked = -1; quiet = 0; say(INVITE); }
  };
  container.addEventListener('pointerdown', release);
  container.addEventListener('keydown', keys);

  const tell = (i: number) => {
    picked = i;
    const buyer = i < each;
    const limit = buyer ? boats.values[i] : boats.costs[i - each];
    const short = cap !== null && underCap(boats, cap).short > 0;
    say(tellBoat(buyer, limit, boughtFor(i), !lined, short ? cap! : cross?.price ?? 0, short));
  };

  return {
    drag(dx, dy, at) {
      if (!at) {
        if (dx) shift(more - Math.sign(dx) * 0.5, dearer, true);
        else shift(more, dearer + Math.sign(dy) * 0.5, false);
        return;
      }
      begin();
      if (!grabbed) {
        const [x, z] = touched(at.x, at.y);
        const p = places(more, dearer);
        const away = (from: number) => Math.min(...p.slice(from, from + each).map(([a, b]) => Math.hypot(a - x, b - z)));
        grabbed = away(0) < away(each) ? 'demand' : 'supply';
        [pulled[0], pulled[1]] = [more, dearer];
      }
      // Sideways, a line is moved as far as takes it under the finger. To the right is more demand, or more supply.
      const limits = fleet(small).values;
      const slope = (limits[0] - limits[each - 1]) / (each - 1);
      const [side, high] = [(dx / unit) * slope, -dy / (unit * rise)];
      const hold = (x: number) => Math.max(-REACH - 0.4, Math.min(REACH + 0.4, x));
      if (grabbed === 'demand') { pulled[0] = hold(pulled[0] + side + high); shift(pulled[0], dearer, true); }
      else { pulled[1] = hold(pulled[1] - side + high); shift(more, pulled[1], false); }
    },
    tap(px, py) {
      const early = !free;
      begin();
      untold = 0;
      if (entered) {
        // Enter has no place of its own: it goes from boat to boat, a buyer and a seller in turn
        entered = false;
        const k = (turn >> 1) % each;
        tell(turn++ % 2 ? each + k : k);
        return;
      }
      const [x, z] = touched(px, py);
      if (!calm) ringAt(x, z);
      const i = early ? -1 : fleetOf.nearest(x, z, small ? 0.5 : 0.36);
      if (i >= 0 && i !== picked) tell(i);
      else { picked = -1; say(INVITE); }
    },
    dispose() {
      container.removeEventListener('pointerdown', release);
      container.removeEventListener('keydown', keys);
      panel.dispose();
      for (const t of [waves, net, frond, shade, stirred, mirror]) t.dispose();
      wakes.mesh.geometry.dispose();
      wakeStuff.dispose();
      square.dispose();
      stage.dispose();
    },
  };
}
