import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { burst, gather, routeOf, RULES, type Rule, type RuleId } from '@/lib/fast-multiplication/bursts';
import { lot, PACE, sparkAt, sunk } from '@/lib/fast-multiplication/flowers';
import { randomMatrix } from '@/lib/fast-multiplication/run';
import { multiply } from '@/lib/fast-multiplication/scheme';
import { noiseTexture, paintBoats, paintShore } from './harbour';
import { createPanel, type Mark, type View } from './panel';
import { COPY_FRAGMENT, FILL_VERTEX, HARBOUR_FRAGMENT } from './shaders';
import { countsOf, createGeometry, createShell, shapeOf, type Flight, type Shared } from './shells';
import { createTables } from './tables';
import { ABOUT, ADDITIONS, additionWords, BOTH, checkWords, GATHER, INVITE, many, NAMES, PARTS, quarterWords, ROUTE_NOTE, routeWords, shareWords, sizeWords, sparkWords, STILL, TIMES } from './words';

/**
 * Bright flashes can harm people with photosensitive epilepsy. No light here comes up in less than a third of a second, nothing
 * lights the whole sky at once, and two shells never follow each other faster than this many seconds, however often one is asked for.
 */
const BETWEEN_SHELLS = 0.75;
const SLOTS = 6;
/** Shells of the visitor's own that may be in the sky beside the two flowers */
const GUESTS = 2;
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
/** When the last burst of a flower is over and all its sparks are out */
const open = (f: Flight) => f.depth * PACE.step + 0.9;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, { calm, bloom: { strength: 0.26, radius: 0.55, threshold: 0.72 }, sharpness: { max: 2, min: 0.7 }, glow: 0.25 });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const narrow = () => size.w / size.h < 0.8;
  renderer.setClearColor(0x000000, 1);

  // ---- layers: the sparks, a small copy of them for the light in the smoke, and the harbour that shows and mirrors both
  const fires = new THREE.Scene();
  const fire = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const soft = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const view = new THREE.Matrix3();
  const shared: Shared = { uAspect: { value: 1 }, uHorizon: { value: 0.31 }, uPixels: { value: 900 }, uSharp: { value: 1 }, uTime: { value: 0 }, uThick: { value: 1 }, uView: { value: view } };
  const geometry = createGeometry();
  const shells = Array.from({ length: SLOTS }, () => createShell(fires, shared, geometry));
  const tables = createTables(fires, shared);

  const copying = new THREE.Scene();
  const cell = new THREE.Vector2();
  copying.add(screenFiller(new THREE.ShaderMaterial({ uniforms: { uFire: { value: fire.texture }, uCell: { value: cell } }, vertexShader: FILL_VERTEX, fragmentShader: COPY_FRAGMENT, depthTest: false, depthWrite: false })));
  const zoom = container.clientWidth / container.clientHeight < 0.8 ? 0.6 : 1;
  const dots = small ? 1500 : 1700;
  const [shore, boats] = [paintShore(zoom, dots), paintBoats(zoom, dots, zoom < 1)];
  const noise = noiseTexture();
  const smoke = Array.from({ length: SLOTS }, () => new THREE.Vector4());
  const harbour = {
    uFire: { value: fire.texture }, uSoft: { value: soft.texture }, uShore: { value: shore.texture }, uBoats: { value: boats.texture }, uNoise: { value: noise }, uSquash: { value: 0.72 },
    uShoreSize: { value: shore.size }, uBoatSize: { value: boats.size }, uSmoke: { value: smoke }, uFigures: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uOpen: { value: calm ? 1 : 0 },
    uAspect: shared.uAspect, uHorizon: shared.uHorizon, uTime: shared.uTime, uPixels: shared.uPixels,
  };
  scene.add(screenFiller(new THREE.ShaderMaterial({ uniforms: harbour, vertexShader: FILL_VERTEX, fragmentShader: HARBOUR_FRAGMENT, depthTest: false, depthWrite: false })));

  // ---- shells
  let clock = 0;
  let seed = 1969;
  const chance = () => lot(++seed, 41);
  let launched = -Infinity;
  const spots = (): Record<'left' | 'right' | 'middle', { x: number; y: number; size: number }> => {
    // Measured here, because the stage learns its size only when it starts
    const aspect = container.clientWidth / container.clientHeight;
    if (aspect < 0.8) {
      const half = aspect / 2;
      return { left: { x: -half * 0.49, y: 0.196, size: half * 0.395 }, right: { x: half * 0.49, y: 0.146, size: half * 0.395 }, middle: { x: 0, y: 0.166, size: Math.min(half * 0.5, 0.118) } };
    }
    const apart = Math.min(0.45, aspect * 0.285);
    const wide = Math.min(0.166, apart * 0.40);
    return { left: { x: -apart, y: 0.252, size: wide }, right: { x: apart, y: 0.252, size: wide }, middle: { x: 0, y: 0.222, size: 0.152 } };
  };
  const send = (rule: Rule, depth: number, x: number, y: number, large: number, salt = Math.floor(chance() * 1e6)): Flight => {
    const slot = shells.find((s) => !s.flight) ?? shells.reduce((a, b) => (b.flight!.seen < a.flight!.seen ? b : a));
    const wait = calm ? 0 : Math.max(0, launched + BETWEEN_SHELLS - clock);
    launched = clock + wait;
    const rise = 1.75 + 0.3 * lot(salt, 9) + wait;
    const flight: Flight = {
      rule, depth, shape: shapeOf(rule), size: large, salt, spin: (lot(salt, 2) - 0.5) * 0.5, counts: countsOf(rule, depth),
      from: new THREE.Vector2(x + (lot(salt, 1) - 0.5) * 0.07, 0.001), middle: new THREE.Vector2(x, y), rise, now: calm ? depth * PACE.step + 1.0 : -rise, seen: 1, pick: -1, only: new Array<number>(23).fill(1),
    };
    slot.fly(flight);
    return flight;
  };
  const leaving = new Set<Flight>();
  /** What is not wanted any more goes out gently */
  const dismiss = (f: Flight) => { if (calm) shells.find((s) => s.flight === f)?.fly(null); else leaving.add(f); };
  const flights = () => shells.flatMap((s) => (s.flight ? [s.flight] : []));

  // ---- what is on show
  const wish: { view: View; depth: number; additions: boolean } = { view: 'both', depth: 5, additions: false };
  const mains: (Flight | null)[] = [null, null];
  const rules = (): RuleId[] => (wish.view === 'both' ? ['ordinary', 'strassen'] : [wish.view]);
  const deepest = () => Math.min(...rules().map((r) => RULES[r].deepest));
  const sendMain = (i: number, still = false) => {
    const at = wish.view === 'both' ? spots()[i ? 'right' : 'left'] : spots().middle;
    const stray = still || calm ? 0 : 1;
    const k = 1 - 0.1 * stray * chance();
    mains[i] = send(RULES[rules()[i]], Math.min(wish.depth, deepest()), at.x + stray * (chance() - 0.5) * 0.05, at.y + stray * (chance() - 0.5) * 0.028, at.size * k, calm ? 11 + i : undefined);
  };
  let over = calm;
  let picked: Flight | null = null;
  const unpick = () => { if (picked) picked.pick = -1; picked = null; };
  let folding: { flight: Flight; from: number; time: number; agree: number; all: number; first: number; told: number } | null = null;
  /** Stop putting together: the flower may open again */
  const unfold = () => {
    if (!folding) return;
    const { flight } = folding;
    flight.only.fill(1);
    if (calm) flight.now = open(flight) + 0.1;
    folding = null;
  };
  const settle = () => panel.set(wish.view, Math.min(wish.depth, deepest()), deepest(), wish.additions);
  /** Clear the sky and begin again with what is chosen */
  const renew = () => {
    unpick();
    unfold();
    for (const f of flights()) dismiss(f);
    mains.fill(null);
    rules().forEach((_, i) => sendMain(i, true));
    settle();
  };
  const leave = () => {
    if (over) return;
    over = true;
    panel.show();
    settle();
    // Whoever does not wait for the end gets two whole flowers
    const whole = mains.every((f) => f && f.now > 2);
    if (!whole) renew();
    for (const f of mains) if (f && f.now >= 0 && f.now < 1) f.now = Math.max(f.now, 0.9);
  };
  const choose = (v: View) => { leave(); wish.view = v; renew(); say(wish.additions ? ADDITIONS[v === 'both' ? 'strassen' : v] : v === 'both' ? BOTH : ABOUT[v]); };
  const deepen = (n: number) => { leave(); wish.depth = clamp(n, 1, deepest()); renew(); say(wish.view === 'both' ? BOTH : ABOUT[wish.view]); };
  const additions = () => {
    leave();
    wish.additions = !wish.additions;
    settle();
    say(wish.additions ? ADDITIONS[wish.view === 'both' ? 'strassen' : wish.view] : INVITE);
  };
  const putTogether = () => {
    leave();
    unpick();
    const which = wish.view === 'both' ? 1 : 0;
    let flight = mains[which];
    if (!flight || flight.now < open(flight) || leaving.has(flight)) { renew(); flight = mains[which]!; flight.now = Math.max(flight.now, calm ? 1 : -flight.rise); }
    // Two tables of whole numbers, multiplied spark by spark, and once more by rows and columns
    const { rule, depth } = flight;
    const rows = rule.side ** depth;
    const draw = () => chance();
    const [a, b] = [randomMatrix(rows, draw), randomMatrix(rows, draw)];
    const answer = gather(rule, depth, burst(rule, depth, a, b));
    const plain = multiply(rows, rows, rows, Array.from(a), Array.from(b));
    folding = { flight, from: 0, time: 0, agree: plain.filter((x, i) => x === answer[i]).length, all: plain.length, first: plain[0], told: -1 };
    for (const f of flights()) if (f !== flight && !mains.includes(f)) dismiss(f);
    say(GATHER);
    if (calm) {
      flight.now = 1;
      folding.told = rule.side ** 2;
      say(checkWords(folding.agree, folding.all, folding.first));
    }
  };
  const panel = createPanel(container, small, { view: choose, depth: deepen, gather: putTogether, additions });

  // ---- places on the screen
  const turn = { yaw: 0, pitch: 0 };
  const hand = { yaw: 0, pitch: 0 };
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const matrix = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const pixelOf = (x: number, y: number) => ({ x: size.w / 2 + x * size.h, y: (1 - shared.uHorizon.value - y) * size.h });
  const placeOf = (f: Flight, star: number, level: number) => {
    const now = clamp(f.now, 0, 1e3);
    p.set(...sparkAt(f, routeOf(f.rule, level, star), now)).applyMatrix3(view);
    const k = 1.6 / (1.6 - p.z);
    return pixelOf(f.middle.x + p.x * k, f.middle.y + p.y * k - sunk(f.depth, now, lot(star, f.salt + 3)));
  };
  const nearest = (x: number, y: number) => {
    let [best, found]: [number, { flight: Flight; star: number } | null] = [small ? 15 : 11, null];
    for (const f of flights()) {
      if (f.now < open(f) - 0.6 || f.seen < 0.6 || f.now > f.depth * PACE.step + 9 || leaving.has(f)) continue;
      const middle = pixelOf(f.middle.x, f.middle.y);
      if (Math.hypot(middle.x - x, middle.y - y) > f.size * size.h * 1.6) continue;
      for (let star = 0; star < f.counts[f.depth]; star++) {
        const at = placeOf(f, star, f.depth);
        const d = Math.hypot(at.x - x, at.y - y);
        if (d < best) [best, found] = [d, { flight: f, star }];
      }
    }
    return found;
  };
  const pick = (flight: Flight, star: number) => {
    unpick();
    unfold();
    picked = flight;
    flight.pick = star;
    say(sparkWords(flight.rule, flight.depth, star));
  };
  let byKey = false;
  let visited = 0;
  /** With the keyboard: one spark after the other, each from another part of the flower */
  const next = () => {
    const ready = mains.filter((f): f is Flight => !!f && f.now >= open(f) - 0.6 && !leaving.has(f));
    if (!ready.length) return false;
    visited++;
    const f = ready[visited % ready.length];
    pick(f, (visited * 7919) % f.counts[f.depth]);
    return true;
  };
  const fresh = (x = (chance() - 0.5) * (size.w / size.h) * 0.6, y = 0.2 + 0.1 * chance()) => {
    unpick();
    unfold();
    const rule = RULES[wish.view === 'both' ? (x < 0 ? 'ordinary' : 'strassen') : wish.view];
    const large = spots()[wish.view === 'both' ? 'left' : 'middle'].size * 0.72;
    // Only so many at once: the oldest one that is open makes room, and until it has gone a tap sends nothing up
    const guests = flights().filter((f) => !mains.includes(f) && !leaving.has(f));
    if (guests.length >= GUESTS) {
      const old = guests.filter((f) => f.now > open(f)).sort((a, b) => b.now - a.now)[0];
      if (!old) return;
      dismiss(old);
    }
    if (!calm && !shells.some((s) => !s.flight)) return;
    if (calm) for (const f of flights()) if (Math.hypot(f.middle.x - x, f.middle.y - y) < f.size) dismiss(f);
    send(rule, Math.min(wish.depth, rule.deepest), x, clamp(y, 0.10, 1 - shared.uHorizon.value - 0.30), large);
    say(INVITE);
  };

  const keys = (e: KeyboardEvent) => {
    byKey = true;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      n: () => { leave(); fresh(); }, b: () => choose('both'), o: () => choose('ordinary'), s: () => choose('strassen'), t: () => choose('laderman'), p: putTogether, a: additions,
      '+': () => deepen(wish.depth + 1), '=': () => deepen(wish.depth + 1), '-': () => deepen(Math.min(wish.depth, deepest()) - 1),
      escape: () => { leave(); Object.assign(wish, { view: 'both', depth: 5, additions: false }); hand.yaw = hand.pitch = 0; renew(); say(INVITE); },
    };
    const run = act[e.key.toLowerCase()];
    if (run) { e.preventDefault(); run(); }
  };
  const byHand = () => { byKey = false; };
  container.addEventListener('keydown', keys, true);
  container.addEventListener('pointerdown', byHand, true);

  // ---- the opening
  let act = 0;
  const acts: [number, () => void][] = [
    [TIMES.eight - 0.3, () => sendMain(0, true)],
    [TIMES.seven - 0.2, () => sendMain(1, true)],
  ];
  if (calm) { rules().forEach((_, i) => sendMain(i, true)); panel.show(); settle(); say(STILL); }

  const advance = (f: Flight, dt: number) => {
    if (calm) return;
    if (leaving.has(f)) {
      f.seen -= dt / 1.4;
      f.now += dt;
      if (f.seen <= 0) { leaving.delete(f); shells.find((s) => s.flight === f)?.fly(null); }
      return;
    }
    if (folding?.flight === f) return;
    if (f === picked) { if (f.now < open(f)) f.now += dt; return; } // it hangs still to be read
    let speed = 1;
    // In the opening the first stars wait for each other before they burst again
    if (!over && f.now > 0 && clock < TIMES.again + 0.4) speed = f.now < 0.85 ? 1 : (1.02 - f.now) * 0.9;
    // A flower that has just opened hangs in the air for a while
    const late = f.now - f.depth * PACE.step;
    if (late > 0.5 && late < 1.5 && mains.includes(f)) speed = 0.26;
    f.now += dt * Math.max(0, speed);
    if (f.now > f.depth * PACE.step + 16) shells.find((s) => s.flight === f)?.fly(null);
  };
  /** The sparks run back into their stars, and the stars are added up */
  const fold = (dt: number) => {
    if (!folding) return;
    const { flight, all, agree, first } = folding;
    const parts = flight.rule.side ** 2;
    if (calm) return;
    if (folding.time === 0 && flight.now < open(flight)) { flight.now += dt; return; }
    if (folding.time === 0) folding.from = flight.now;
    folding.time += dt;
    const back = 1.2 + 0.55 * flight.depth;
    flight.now = folding.from + (1 - folding.from) * smooth(folding.time / back);
    const each = parts === 4 ? 2.3 : 1.5;
    const part = Math.floor((folding.time - back - 0.8) / each);
    if (part > folding.told) {
      if (folding.told < 0) say(PARTS(flight.rule));
      folding.told = Math.min(part, parts);
      if (folding.told === parts) say(checkWords(agree, all, first));
    }
    flight.only.forEach((x, k) => {
      const w = part >= 0 && part < parts && k < flight.rule.products ? flight.rule.scheme.w[k][part] : 1;
      flight.only[k] = x + ((w ? 1 : 0.12) - x) * (1 - Math.exp(-dt * 5));
    });
    if (folding.time > back + 0.8 + each * parts + 7) renew();
  };

  const resized = () => {
    const [w, h] = [Math.round((stage.rows * size.w) / size.h), Math.round(stage.rows)];
    fire.setSize(w, h);
    soft.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    cell.set(1 / w, 1 / h);
  };

  const figures = () => {
    for (const i of [0, 1]) {
      const f = mains[i];
      const dim = harbour.uFigures.value[i];
      if (!f || f.now < 0 || leaving.has(f)) { panel.figure(i, '', '', 0, 0, 0); dim.z *= 0.9; continue; }
      const level = clamp(1 + Math.floor(Math.max(0, f.now - 0.12) / PACE.step), 1, f.depth);
      const at = pixelOf(f.middle.x, small ? -0.016 : -0.032);
      const seen = smooth(f.now / 0.6) * (folding || picked ? 0 : 1) * (1 - smooth((f.now - f.depth * PACE.step - 8.5) / 2));
      panel.figure(i, NAMES[f.rule.id], many(f.counts[level]), at.x, at.y, seen);
      dim.set(f.middle.x, small ? -0.052 : -0.066, seen, small ? 1.15 : 1);
    }
  };
  /** The numbers of the stars, while there are only a few */
  const numbers = () => {
    const shown: Mark[] = [];
    const add = (f: Flight, seen: number, write: (k: number) => { text: string; seen: number; tint?: string }) => {
      const middle = pixelOf(f.middle.x, f.middle.y);
      for (let k = 0; k < f.rule.products; k++) {
        const at = placeOf(f, k, 1);
        const [dx, dy] = [at.x - middle.x, at.y - middle.y];
        const long = Math.hypot(dx, dy);
        const out = small ? 15 : 21;
        const w = write(k);
        shown.push({ text: w.text, tint: w.tint, seen: seen * w.seen, x: at.x + (long > 9 ? (dx / long) * out : out * 0.8), y: at.y + (long > 9 ? (dy / long) * out : out * 0.7) });
      }
    };
    if (folding && (calm || folding.time > 0)) {
      const { flight, told } = folding;
      const parts = flight.rule.side ** 2;
      add(flight, calm ? 1 : smooth((1.25 - flight.now) / 0.2), (k) => {
        const w = told >= 0 && told < parts ? flight.rule.scheme.w[k][told] : NaN;
        return Number.isNaN(w) ? { text: `${k + 1}`, seen: 1 } : w ? { text: `${w < 0 ? '−' : '+'} ${k + 1}`, seen: 1, tint: w < 0 ? 'rgb(255 158 140)' : '' } : { text: `${k + 1}`, seen: 0.25 };
      });
    } else if (!over) for (const f of mains) if (f && f.now > 0 && f.now < 1.3) add(f, smooth((f.now - 0.3) / 0.5) * (1 - smooth((f.now - 1.06) / 0.2)), (k) => ({ text: `${k + 1}`, seen: 1 }));
    panel.mark(shown);
  };
  const readout = () => {
    if (!over) return;
    if (picked) { panel.read([...routeWords(picked.rule, picked.depth, picked.pick), ROUTE_NOTE], '', ''); return; }
    if (folding && folding.told >= 0) {
      const { flight: { rule }, told } = folding;
      const parts = rule.side ** 2;
      const lines = Array.from({ length: Math.min(told + 1, parts) }, (_, c) => quarterWords(rule, c));
      panel.read(small ? lines.slice(-4) : lines.slice(-6), '', '');
      return;
    }
    const rule = RULES[wish.view === 'both' ? 'strassen' : wish.view];
    const depth = Math.min(wish.depth, deepest());
    panel.read([], sizeWords(rule, depth), wish.additions ? additionWords(rule, depth) : shareWords(rule, depth));
  };

  stage.run((dt, time) => {
    if (fire.height !== Math.round(stage.rows)) resized();
    clock = time;
    shared.uAspect.value = size.w / size.h;
    shared.uHorizon.value = narrow() ? 0.405 : 0.31;
    shared.uPixels.value = stage.rows;
    shared.uSharp.value = stage.rows / size.h;
    shared.uThick.value = clamp(size.h / 900, 0.72, 1.25) * (narrow() ? 0.78 : 1);
    shared.uTime.value = calm ? 31 : time;
    harbour.uOpen.value = calm ? 1 : smooth(time / 1.6);

    const ease = calm ? 1 : 1 - Math.exp(-dt * 5);
    turn.yaw += (hand.yaw - turn.yaw) * ease;
    turn.pitch += (hand.pitch - turn.pitch) * ease;
    euler.set(turn.pitch + (calm ? 0 : 0.05 * Math.sin(time * 0.13)), turn.yaw + (calm ? 0 : 0.10 * Math.sin(time * 0.17)), 0);
    view.setFromMatrix4(matrix.makeRotationFromEuler(euler));

    if (!over) {
      while (act < acts.length && clock >= acts[act][0]) acts[act++][1]();
      if (clock >= TIMES.over) { over = true; panel.show(); settle(); }
    }
    const width = size.w / size.h;
    tables.place.set(0, narrow() ? 0.175 : 0.235, Math.min(1, (width * 0.47) / 0.58));
    tables.light(calm || over ? 0 : smooth((clock - 1.2) / 1.8) * (1 - smooth((clock - TIMES.eight + 1.1) / 1.3)), smooth((clock - TIMES.sum - 0.6) / 1.4));

    for (const f of flights()) advance(f, dt);
    fold(dt);
    // The next flowers go up while the last sparks of the old ones sink
    if (!calm && !picked && !folding && clock > TIMES.since) {
      const f = mains[0];
      if (!f || f.now > f.depth * PACE.step + 9.2) rules().forEach((_, i) => sendMain(i));
    }
    shells.forEach((s, i) => {
      const f = s.flight;
      // One flower steps back while the other is looked at
      const chosen = folding?.flight ?? picked;
      if (f && chosen && chosen !== f && !leaving.has(f)) f.seen += ((folding ? 0.16 : 0.3) - f.seen) * (calm ? 1 : 1 - Math.exp(-dt * 2));
      else if (f && !leaving.has(f)) f.seen += (1 - f.seen) * (calm ? 1 : 1 - Math.exp(-dt * 2));
      s.step();
      if (!f) { smoke[i].w *= Math.exp(-dt * 0.35); smoke[i].x += dt * 0.006; return; }
      const t = Math.max(0, f.now);
      smoke[i].set(f.middle.x + 0.006 * t, f.middle.y - 0.01 - 0.004 * t, f.size * (0.62 + 0.065 * Math.min(t, 11)), smooth((t - 0.2) / 6));
    });

    figures();
    numbers();
    readout();

    renderer.setRenderTarget(fire);
    renderer.clear();
    renderer.render(fires, camera);
    renderer.setRenderTarget(soft);
    renderer.render(copying, camera);
    renderer.setRenderTarget(null);
  }, resized);

  return {
    drag(dx, dy) {
      hand.yaw = clamp(hand.yaw + dx * 0.005, -1.15, 1.15);
      hand.pitch = clamp(hand.pitch + dy * 0.004, -0.9, 0.9);
    },
    tap(x, y) {
      const early = !over;
      leave();
      if (early) { say(INVITE); return; }
      if (byKey) { if (!next()) fresh(); return; }
      const found = nearest(x, y);
      if (found) { pick(found.flight, found.star); return; }
      if (picked && y > (1 - shared.uHorizon.value) * size.h) { unpick(); say(INVITE); return; }
      fresh((x - size.w / 2) / size.h, 1 - shared.uHorizon.value - y / size.h);
    },
    dispose() {
      container.removeEventListener('keydown', keys, true);
      container.removeEventListener('pointerdown', byHand, true);
      panel.dispose();
      fires.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      copying.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      geometry.dispose();
      for (const t of [fire, soft, shore.texture, boats.texture, noise]) t.dispose();
      stage.dispose();
    },
  };
}
