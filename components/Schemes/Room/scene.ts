import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { crossing, largerIslands, numberOf, PRIMES, type Landing } from '@/lib/schemes/chart';
import type { IntPoly } from '@/lib/schemes/int-poly';
import { formatPoly } from '@/lib/schemes/poly-mod-p';
import { createCurrents } from './currents';
import { createIsles } from './isles';
import { COLUMN, columnAt, CROWDED, LAST, RAISED, spotOf, type Column, type Spot } from './layout';
import { createAtlas, createTitle } from './lettering';
import { createPanel } from './panel';
import { createGrain, createPlace, createTables } from './place';
import { ALONE, columnWords, figures, hold, INVITE, largeWords, nameOf, othersWords, ruleWords, sharedPrimes, smallWords, SPREAD, STILL, TIMES, WHOLE } from './words';
import { FAR, onChart, onSheet, SAMPLES, U1, WAY } from './way';

const FIRST: IntPoly = [1, 0, 1];
/** Seconds without a touch before the eye begins to wander */
const QUIET = 14;

/** What the eye looks at on the sheet, from which side and how steeply, how much of the chart fits in the height, and how far down the screen it sits */
interface View { lens: number; x: number; y: number; yaw: number; pitch: number; span: number; up: number }

export function createRoom(container: HTMLElement, { calm, say: tellLine }: RoomOptions): Room | null {
  const say = (line: string) => tellLine(hold(line));
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const tall = container.clientWidth < container.clientHeight;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.7, min: 0.8 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  renderer.setClearColor(0x000000, 1);
  const grain = createGrain(), tables = createTables();
  const names = COLUMN.filter((c) => c.p <= CROWDED).flatMap((c) => largerIslands(c.p).map((l) => formatPoly(l.g, { signed: true, p: c.p })));
  const atlas = createAtlas([...new Set(names)]), title = createTitle();
  const way = new THREE.DataTexture(WAY, SAMPLES, 1, THREE.RGBAFormat, THREE.FloatType), lamp = new THREE.Vector3(-0.35, 0.62, -0.7);
  way.needsUpdate = true;
  const shared: Record<string, THREE.IUniform> = {
    uTime: { value: 0 }, uRolled: { value: FAR }, uWay: { value: way }, uLight: { value: lamp }, uRunAt: { value: new THREE.Vector2() }, uCurl: { value: 1 }, uPixel: { value: 0.001 }, uRun: { value: -20 }, uRunOn: { value: 0 }, uColumn: { value: 0 }, uColumnOn: { value: 0 },
    uSheen: { value: 0 }, uGrain: { value: grain }, uAtlas: { value: atlas.texture }, uFace: { value: 0 }, uTall: { value: 1 },
  };
  // On a narrow screen the sheet lies lengthwise, so that all of it can be seen
  const face = tall ? Math.PI / 2 : 0;
  const place = createPlace(scene, shared, tables, atlas, title, small, face);
  const currents = createCurrents(scene, shared, createIsles(scene, shared, atlas), tables.large), gold = currents[0];

  // ---- the eye
  const rest: View = tall ? { x: 0, y: 15.3, yaw: face, pitch: 0.95, span: 79, up: -0.012, lens: 20 } : { x: 0, y: 13.6, yaw: 0, pitch: 0.70, span: 28.5, up: 0.11, lens: 17 };
  const view = { ...rest }, wish = { ...rest };
  let pace = 1;
  const look = (to: Partial<View>, speed = 1) => { Object.assign(wish, to); pace = speed; };
  /** Look down on a place along the chart. A column that lies across a narrow screen is seen from further off. */
  const over = (u: number, v: number, span: number): Partial<View> => {
    const s = onSheet(u, v);
    return { x: s.x, y: s.y, yaw: face + 0.05, pitch: 1.0, lens: 30, span: span * s.size * (1 + 0.25 * Math.abs(Math.sin(s.turn))), up: tall ? 0.03 : 0.045 };
  };
  /** Close to one column, with its number in the clear */
  const near = (c: Column) => over(c.u + (c.p <= CROWDED ? 0.4 : 0.1) * c.gap, c.p < 7 ? -0.1 : -0.35, (tall ? [12.5, 14, 23] : [5.9, 7.0, 10.6])[c.p < 7 ? 0 : c.p === 7 ? 1 : 2]);
  const spot = new THREE.Vector3();
  const onScreen = (u: number, v: number, high = 0.14) => {
    const on = onSheet(u, v);
    spot.set(on.x, high, -on.y).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h, seen: spot.z < 1 };
  };

  // ---- what is shown
  let clock = 0, opened = calm, touched = 0;
  let rolled = calm ? FAR : 0, rollFrom = 0, rollTo = 0, rollAt = 0, rollFor = 1;
  let here: Column | null = null, last = -1, lit = 0, sheen = -99, run = -99, flow = 1e9;
  let going: number | null = null, gone = -99, sense = 1;
  let ring: Spot | null = null;
  let later: [number, () => void][] = [];
  const at = (when: number, go: () => void) => { later.push([when, go]); };
  const f = () => gold.route.f;
  const tell = () => { panel.read(figures(f(), gold.route.found)); panel.set(f(), currents[1].shown); };
  const unroll = (to: number, seconds: number) => { rollFrom = rolled; rollTo = to; rollAt = clock; rollFor = seconds; };
  const point = (c: Column | null, r: Spot | null = null) => { here = c; ring = r; };
  const others = (): IntPoly[] => [-2, 3, 1].filter((b) => f().length !== 3 || b !== f()[0]).slice(0, 2).map((b) => [b, 0, 1]);
  const dress = () => { others().forEach((g, i) => { if (currents[i + 1].route.f.join() !== g.join()) currents[i + 1].set(g, true); }); };
  const begin = () => { touched = clock; if (!opened) open(); };
  const visit = (c: Column) => {
    last = c.index;
    going = c.u;
    point(c);
    look(near(c), 1.7);
    say(columnWords(f(), c.p));
  };
  const panel = createPanel(container, tall, {
    choose(g) {
      begin();
      point(null);
      gold.set(g, calm);
      title.write(`${nameOf(g)} = 0`);
      if (currents[1].shown) dress();
      tell();
      say(ruleWords(g, gold.route.found));
    },
    next() {
      begin();
      const all = gold.route.found, n = COLUMN.length;
      for (let i = 1; i <= n; i++) { const k = (last + i + n) % n; if (crossing(all[k]) === 'parts') { visit(COLUMN[k]); return; } }
      say(ruleWords(f(), all));
    },
    others() {
      begin();
      const on = !currents[1].shown;
      if (on) dress();
      currents[1].show(on);
      currents[2].show(on);
      tell();
      say(on ? othersWords(currents[1].route.f, currents[2].route.f, sharedPrimes(currents.map((c) => c.route.found), PRIMES)) : ALONE);
    },
    whole() { begin(); home(); say(WHOLE); },
  });
  const home = () => { last = -1; going = null; point(null); look(rest, 1.5); };

  gold.set(FIRST, true);
  currents[1].set([-2, 0, 1], true);
  currents[2].set([3, 0, 1], true);
  title.write(`${nameOf(FIRST)} = 0`);

  // ---- the opening
  const byPrime = (p: number) => COLUMN.find((c) => c.p === p)!;
  const script = () => {
    const T = TIMES, five = byPrime(5), seven = byPrime(7), two = byPrime(2);
    Object.assign(view, { ...near(five), ...onSheet(five.u - 1.6, 0), yaw: face + 0.34, pitch: 0.72, span: tall ? 8 : 4.6 });
    look({ ...near(five), yaw: face + 0.20, pitch: 0.86, span: tall ? 7.2 : 3.9 }, 0.35);
    rolled = rollTo = rollFrom = 9.2;
    gold.reach(five.u - 2.2);
    at(T.five - 0.6, () => look(near(five), 0.9));
    at(T.five + 2.6, () => point(five, gold.route.spots[five.index][1]));
    at(T.five + 5.2, () => point(five, gold.route.spots[five.index][0]));
    at(T.seven, () => { point(seven); look(near(seven), 1.0); });
    at(T.seven + 2.6, () => point(seven, gold.route.spots[seven.index][0]));
    at(T.two, () => { point(two); look(near(two), 1.0); });
    at(T.two + 1.6, () => point(two, gold.route.spots[0][0]));
    at(T.all - 0.2, () => { point(null); look(rest, 0.55); unroll(FAR, 6.5); flow = clock; });
    at(T.all + 2, tell);
    at(T.rule + 4.5, () => { run = clock; });
    at(T.rest, () => { opened = true; touched = clock; });
    later.sort((a, b) => a[0] - b[0]);
  };
  const open = () => {
    if (opened) return;
    // Somebody was quicker than the opening: lay out the whole chart at once
    opened = true;
    later = [];
    gold.reach(1e3);
    if (rollTo < FAR) unroll(FAR, 2.2);
    point(null);
    look(rest, 2);
  };

  let shown = false, wander = 0;
  const step = (dt: number) => {
    while (later.length && later[0][0] <= clock) later.shift()![1]();
    if (opened && !shown) { shown = true; panel.controls(); tell(); }
    const ease = (k: number) => (calm ? 1 : 1 - Math.exp(-dt * k));
    for (const key of Object.keys(view) as (keyof View)[]) view[key] += (wish[key] - view[key]) * ease(pace * 1.5);
    if (!opened && clock < flow) gold.reach(byPrime(5).u - 2.2 + 12 * smooth((clock - 0.8) / (TIMES.five + 1.5)) + 8 * smooth((clock - 9) / 4));
    else if (!opened) { const q = Math.min(1, Math.max(0, (clock - flow - 0.6) / 8.5)), from = byPrime(5).u + 17.8; gold.reach(q < 1 ? from + (U1 - from) * (0.35 * q + 0.65 * q * q) * (1.35 - 0.35 * q) : 1e3); }
    else gold.reach(1e3);
    if (rolled !== rollTo && !calm) { const q = Math.min(1, (clock - rollAt) / rollFor), e = q * q * (3 - 2 * q); rolled = rollFrom + (rollTo - rollFrom) * e; if (q >= 1) rolled = rollTo; }

    const quiet = opened && !calm ? smooth((clock - touched - QUIET) / 8) : 0;
    wander += dt * 0.11 * quiet;
    const x = view.x + (going === null ? 0 : quiet * 1.6 * Math.sin(wander)), sway = calm ? 0 : 0.014 * Math.sin(clock * 0.21);
    const yaw = view.yaw + sway, span = view.span, lens = view.lens, away = span / (2 * Math.tan((lens * Math.PI) / 360));
    const flat = Math.cos(view.pitch) * away;
    camera.fov = lens;
    camera.position.set(x - Math.sin(yaw) * flat, Math.sin(view.pitch) * away, -(view.y - Math.cos(yaw) * flat));
    camera.lookAt(x, 0, -view.y);
    camera.near = Math.max(0.05, away * 0.08);
    camera.far = 420;
    camera.setViewOffset(size.w, size.h, 0, -view.up * size.h, size.w, size.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    shared.uTime.value = calm ? 5 : clock;
    shared.uPixel.value = (2 * Math.tan((lens * Math.PI) / 360)) / stage.rows;
    shared.uRolled.value = rolled;
    shared.uFace.value = yaw;
    shared.uTall.value = Math.min(1.6, Math.max(1, 0.7 / Math.sin(view.pitch)));
    shared.uCurl.value = smooth((rolled - FAR + 1.5) / 1.5);
    place.roll(rolled);
    // The lamp is carried slowly from side to side, and the leaf answers
    const swing = calm ? -0.6 : Math.sin(clock * 0.45);
    const aside = -0.12 + 0.55 * swing, cf = Math.cos(face), sf = Math.sin(face);
    lamp.set(cf * aside + sf * 0.72, 0.60 + 0.06 * Math.cos(clock * 0.31), sf * aside - cf * 0.72).normalize();
    // A carried lamp runs along the gold, slower over the near part
    if (!calm && opened && clock - run > 22) run = clock;
    const t = clock - run;
    const along = calm ? 46 : -3 + 14 * t + 1.1 * t * t, head = onSheet(Math.min(U1, along), 0);
    shared.uRun.value = along;
    shared.uRunAt.value.set(head.x, head.y);
    shared.uRunOn.value = calm ? 0.35 : smooth(t / 1.2) * smooth((13.5 - t) / 2.5);
    const s = (clock - sheen) / 3.2;
    shared.uSheen.value = calm ? 0 : s > 0 && s < 1 ? Math.sin(Math.PI * s) ** 2 : 0;
    lit += ((here ? 1 : 0) - lit) * ease(5);
    if (here) shared.uColumn.value = here.u;
    shared.uColumnOn.value = lit;
    if (ring) place.pick.set(ring.u, ring.v, ring.r, Math.min(1, place.pick.w + dt * 3 + (calm ? 1 : 0))); else place.pick.w *= 1 - ease(8);
    for (const c of currents) c.step(dt, calm);
    tags();
  };
  const tags = () => {
    let n = 0;
    const put = (said: string, u: number, v: number, dy: number) => {
      const s = onScreen(u, v);
      const fits = s.seen && s.y > size.h * 0.24 && s.y < size.h * 0.96 && s.x > 12 && s.x < size.w - 12;
      panel.tag(n++, fits ? said : null, s.x, s.y + dy);
    };
    // Numbers too small to engrave are written beside their islands
    if (opened && here && here.p > 31) {
      const c = here, found = gold.route.found[c.index];
      put(`${c.p}`, c.u, -4.1, 20);
      found.forEach((l, i) => { if (l.degree === 1 && n < 4) { const s = gold.route.spots[c.index][i]; put(`${numberOf(l, c.p)}`, s.u, s.v, -24); } });
    }
    while (n < 4) panel.tag(n++, null);
  };

  if (calm) { place.roll(FAR); say(STILL); rollTo = FAR; } else script();
  stage.run((dt, now) => { clock = now; step(dt); });

  // ---- what is under the finger?
  const ray = new THREE.Raycaster(), flatSheet = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.12);
  const under = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const hit = ray.ray.intersectPlane(flatSheet, new THREE.Vector3());
    return hit && onChart(hit.x, -hit.z);
  };
  const touch = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const hit = ray.ray.intersectPlane(flatSheet, new THREE.Vector3());
    if (!hit) return null;
    const { u, v, size: k } = onChart(hit.x, -hit.z);
    const pixel = (1 / k) * shared.uPixel.value * (stage.rows / size.h) * camera.position.distanceTo(hit), reach = (small ? 22 : 15) * pixel;
    // An island first, and those the gold touches are the easiest to hit
    let best: { c: Column; l: Landing; s: Spot } | null = null, least = reach;
    const offer = (c: Column, l: Landing, favour: number) => { const s = spotOf(c, l), d = Math.hypot(s.u - u, s.v - v) - s.r - favour; if (d < least) { least = d; best = { c, l, s }; } };
    const c0 = columnAt(u);
    for (const c of COLUMN.slice(Math.max(0, c0.index - 2), c0.index + 3)) {
      for (const l of gold.route.found[c.index]) offer(c, l, 6 * pixel);
      if (c.p <= CROWDED) for (const l of largerIslands(c.p)) offer(c, l, 0);
      if (c.p <= RAISED && c.step > 5 * pixel) {
        const k = Math.min(Math.floor(c.p / 2), Math.max(-Math.floor((c.p - 1) / 2), Math.round(v / c.step)));
        offer(c, { g: [((-k % c.p) + c.p) % c.p, 1], degree: 1, times: 1, height: k, place: 0, places: 1 }, 0);
      }
    }
    if (best) return best as { c: Column; l: Landing; s: Spot };
    return { c: Math.abs(c0.u - u) < Math.max(reach, c0.gap * 0.35) && Math.abs(v) < 4.4 && u < LAST + 1 ? c0 : null, l: null, s: null };
  };
  let byKey = false;
  const key = (e: KeyboardEvent) => { byKey = e.key === 'Enter' || e.key === ' '; if (e.key === 'Escape') { begin(); home(); say(WHOLE); } };
  container.addEventListener('keydown', key);

  return {
    drag(dx, dy, to) {
      begin();
      // From the whole chart, go down to where the finger is
      if (going === null) { const from = to ? under(to.x, to.y) : null; going = from && Math.abs(from.v) < 7 ? from.u : last >= 0 ? COLUMN[last].u : 3; wish.pitch = 0.9; }
      const now = onSheet(going, 0), scale = (view.span / size.h / now.size) * (to ? 1.3 : 2.6);
      // The chart winds, but one stroke of the finger keeps one sense
      if (clock - gone > 0.35) sense = Math.cos(now.turn + face) < -0.35 ? -1 : 1;
      gone = clock;
      const ahead = to ? -dx * sense + dy * Math.sin(now.turn + face) : -dx;
      going = Math.min(LAST, Math.max(-0.5, going + ahead * scale));
      const pitch = to ? wish.pitch : Math.min(1.35, Math.max(0.45, wish.pitch + dy * 0.0035));
      Object.assign(wish, over(going, 0, tall ? 24 : 13), { pitch });
      pace = 5;
    },
    tap(x, y) {
      const enter = byKey;
      byKey = false;
      if (!opened) { begin(); return; }
      touched = clock;
      if (enter) { visit(COLUMN[(last + 1) % COLUMN.length]); return; }
      const hit = touch(x, y);
      if (!hit) { point(null); say(INVITE); return; }
      if (!hit.c) { point(null); sheen = clock; say(SPREAD); return; }
      last = hit.c.index;
      if (hit.l && hit.s) {
        point(hit.c, hit.s);
        say(hit.l.degree === 1 ? smallWords(f(), numberOf(hit.l, hit.c.p), hit.c.p) : largeWords(f(), hit.l.g, hit.c.p));
        return;
      }
      point(hit.c);
      say(columnWords(f(), hit.c.p));
    },
    dispose() {
      container.removeEventListener('keydown', key);
      panel.dispose();
      place.dispose();
      for (const c of currents) c.dispose();
      grain.dispose();
      way.dispose();
      stage.dispose();
    },
  };
}
