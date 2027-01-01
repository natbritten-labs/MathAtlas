import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { edgeCount, edgeIndex, type Colouring } from '@/lib/ramsey/colouring';
import { apart, eachGroup, eighteenth, goodStringing, oneColour, oneColourGroups, reasonFrom, startOf, type Goal } from '@/lib/ramsey/loom';
import { cordOf, createCords, ENDS, MOST } from './cords';
import { createSun } from './light';
import { createPanel } from './panel';
import { ABOUT, aim, checking, closes, figures, FINISHED, hidden, INVITE, KIND, NO_WAY, none, seat, shown, TIMES, TURNED, way, why } from './words';
import { createWorkshop } from './workshop';

const LEAST = 4;
/** Changes of colour with six people before it explains that nobody can do it */
const TRIES = 7;
/** Seconds without a touch before it turns and talks by itself, and between remarks */
const QUIET = 14, REMARK = 11;
const CHECK_TIME = 4.4;
const THROUGH = [new THREE.Color(1.0, 0.20, 0.07), new THREE.Color(0.075, 0.22, 0.72)], LINEN = new THREE.Color(1.25, 1.02, 0.66);
const PALEY = goodStringing(17, 4)!;
const same = (a: Colouring | null, b: Colouring) => !!a && a.length === b.length && a.every((c, i) => c === b[i]);

interface Held { pegs: number[]; colour: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const tall = container.clientWidth < container.clientHeight;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.5, threshold: 1.0 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0.1,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  renderer.setClearColor(0x0a0807, 1);
  camera.fov = 24;
  const sun = createSun(renderer, small);
  const shop = createWorkshop(scene, sun, small);
  const cords = createCords(shop.wheel, sun, small);

  // ---- who knows whom
  let clock = 0;
  let goal: Goal = 4;
  let colours: Colouring = PALEY;
  let groups: Held[] = [];
  let show: { group: Held; seen: number; want: number }[] = [];
  let found = -1;
  let tries = 0;
  const n = () => cords.n;
  const count = () => {
    groups = oneColourGroups(n(), colours, goal);
    found = -1;
  };
  const between = (pegs: readonly number[], go: (c: number) => void) => { for (let i = 0; i < pegs.length; i++) for (let j = i + 1; j < pegs.length; j++) go(cordOf(pegs[i], pegs[j])); };
  const unlight = () => { for (let c = 0; c < ENDS.length; c++) cords.light(c, 0); for (const s of show) s.want = 0; };
  /** Raise the cords of a group out of the weave, and stretch cloth between them */
  const raise = (group: Held) => {
    unlight();
    between(group.pegs, (c) => cords.light(c, 1));
    show = [...show.filter((s) => s.seen > 0.05).slice(-1), { group, seen: 0, want: 1 }];
  };
  /** Dye the cords for these people, all at once or as a wave from one peg */
  const dye = (next: Colouring, wave = 0) => {
    colours = next;
    const k = n();
    for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) cords.dye(cordOf(a, b), next[edgeIndex(k, a, b)], clock + wave * (1 - apart(k, a, b) / (k / 2)));
  };
  /** Take off every cord that leads to a peg that is not there */
  /** The group whose pegs are spread most evenly, as the easiest to see */
  const widest = (list: Held[]) => list.reduce((a, b) => (narrow(b) > narrow(a) ? b : a));
  const narrow = ({ pegs }: Held) => Math.min(...pegs.map((p, i) => (pegs[(i + 1) % pegs.length] - p + n()) % n()));
  const clear = (k: number) => ENDS.forEach(([a, b], c) => { if (a >= k || b >= k) cords.string(c, 0, clock, 0.35); });
  const arrange = (k: number, next: Colouring, now = false) => {
    cords.stand(k, now);
    clear(k);
    dye(next);
  };
  /** String star after star, each as one cord that runs from peg to peg */
  const stars = (start: number, pace: number, each: number) => {
    const k = n(), most = Math.floor(k / 2);
    for (let d = most; d >= 1; d--) {
      let step = 0;
      const done = new Set<number>();
      for (let from = 0; from < k; from++) for (let p = from; ;) {
        const c = cordOf(p, (p + d) % k);
        if (done.has(c)) break;
        done.add(c);
        cords.string(c, 1, start + (most - d) * pace + (step++ / k) * each, Math.max(0.16, (each / k) * 2.4));
        p = (p + d) % k;
      }
    }
  };
  const all = (last = 0.5) => { for (let a = 0; a < n(); a++) for (let b = a + 1; b < n(); b++) cords.string(cordOf(a, b), 1, clock + 0.25 + Math.random() * (calm ? 0 : 0.5), last); };

  // ---- things that happen later
  let later: [number, () => void][] = [];
  const at = (when: number, go: () => void) => { later.push([when, go]); };
  const happen = () => { while (later.length && later[0][0] <= clock) later.shift()![1](); };
  let sweep: { groups: number[][]; done: number; next: number; start: number } | null = null;
  const check = () => {
    const list: number[][] = [];
    eachGroup(n(), 4, (pegs) => { list.push(pegs); });
    sweep = { groups: list, done: 0, next: clock, start: clock };
  };
  const sweeping = () => {
    if (!sweep) return;
    const to = Math.min(sweep.groups.length, Math.floor(((clock - sweep.start) / CHECK_TIME) * sweep.groups.length));
    for (; sweep.done < to; sweep.done++) {
      const pegs = sweep.groups[sweep.done], colour = oneColour(n(), colours, pegs);
      if (colour !== null) { raise({ pegs, colour }); sweep = null; return; }
    }
    if (clock >= sweep.next && sweep.done < sweep.groups.length) {
      // One in many is shown. A prime step keeps them spread over the loom.
      sweep.next = clock + 0.24;
      const pegs = sweep.groups[Math.min(sweep.groups.length - 1, sweep.done)];
      between(pegs, (c) => cords.flash(c, 0.62));
      glance = { pegs, seen: 1 };
    }
    panel.read(checking(sweep.done, sweep.groups.length));
    if (sweep.done === sweep.groups.length) { const end = sweep.start + CHECK_TIME + 2.4; if (clock > end) { sweep = null; tell(); } }
  };
  let glance: { pegs: number[]; seen: number } | null = null;

  // ---- the eye
  const rest = { x: 0, y: tall ? -0.31 : 0.302, high: tall ? 5.5 : 3.56 };
  const shot = { ...rest }, aimed = { ...rest };
  const turn = { yaw: -0.27, pitch: -0.05, spin: 0 }, wish = { ...turn };
  let spinning = 0;
  const look = (x: number, y: number, high: number) => Object.assign(aimed, { x, y, high });
  const face = (yaw: number, pitch: number) => Object.assign(wish, { yaw, pitch });
  const spot = new THREE.Vector3();
  const onScreen = (p: THREE.Vector3) => {
    spot.copy(p).applyMatrix4(shop.wheel.matrixWorld).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h };
  };

  // ---- the visitor
  let opened = calm;
  let touched = 0, spoken = 0, about = 0;
  let cursor = -1;
  const act = () => { touched = spoken = clock; };
  const quiet = () => { later = []; sweep = null; };
  const tell = () => panel.read(figures(n(), goal, groups.filter((g) => g.colour === 0).length, groups.filter((g) => g.colour === 1).length));
  const settle = () => { count(); tell(); panel.mark(n(), goal, LEAST, MOST); };
  const random = (): Colouring => Uint8Array.from({ length: edgeCount(n()) }, () => (Math.random() < 0.5 ? 0 : 1));
  const hint = (c: number) => { if (cursor >= 0) cords.hint(cursor, 0); cursor = c; if (c >= 0) cords.hint(c, 1); };

  const explain = (peg: number, first: string) => {
    quiet();
    unlight();
    const k = n(), { colour, three, closing } = reasonFrom(peg, k, colours);
    const steps: [number, () => void][] = [
      [0, () => say(first)],
      [calm ? 0 : 3.6, () => { for (let v = 0; v < k; v++) if (v !== peg) cords.light(cordOf(peg, v), 0.7); say(k === 6 ? why.five : why.more(k)); }],
      [calm ? 0 : 8.2, () => { unlight(); for (const v of three) cords.light(cordOf(peg, v), 1); say(why.three(colour)); }],
      [calm ? 0 : 13.2, () => { raise(closing ? { pegs: [peg, ...closing], colour } : { pegs: [...three], colour: 1 - colour }); say(closing ? why.closed(colour) : why.other(colour)); }],
    ];
    for (const [s, go] of steps) if (first || s) at(clock + s - (first ? 0 : 3.6), go);
    if (calm) { later.forEach(([, go]) => go()); later = []; }
  };
  const find = () => {
    if (!groups.length) { unlight(); say(none(goal)); if (goal === 4 && n() === 17 && !calm) check(); return; }
    found = (found + 1) % groups.length;
    const g = groups[found];
    raise(g);
    say(shown(goal, g.colour, found + 1, groups.length));
  };
  const begin = () => { act(); open(); quiet(); hint(-1); };

  const panel = createPanel(container, tall, {
    people(by) {
      const k = n() + by;
      if (k < LEAST || k > MOST) return;
      begin();
      unlight();
      tries = 0;
      const before = n(), old = colours, good = goodStringing(k, goal);
      const next: Colouring = same(goodStringing(before, goal), old) && good ? good : new Uint8Array(edgeCount(k));
      if (next !== good) {
        for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) next[edgeIndex(k, a, b)] = b < before ? old[edgeIndex(before, a, b)] : Math.random() < 0.5 ? 0 : 1;
      }
      arrange(k, next);
      all();
      settle();
      say(aim(k, goal));
    },
    goal(g) {
      begin();
      unlight();
      goal = g;
      tries = 0;
      settle();
      say(aim(n(), goal));
    },
    random() {
      begin();
      unlight();
      tries = 0;
      dye(random(), 0.7);
      settle();
      say(groups.length ? hidden(goal, groups.length).replace('That cord closes nothing, but ', '').replace(/^./, (c) => c.toUpperCase()) : `Luck! ${hidden(goal, 0).replace('Now there', 'There')}`);
    },
    find() { begin(); find(); },
    way() {
      begin();
      unlight();
      const good = goodStringing(n(), goal);
      if (good) { dye(good, 0.8); settle(); say(way(n(), goal)); } else if (goal === 4) { find(); say(NO_WAY); } else explain(0, '');
    },
  });

  const flipCord = (c: number) => {
    const [a, b] = ENDS[c], k = n(), e = edgeIndex(k, a, b);
    const next = Uint8Array.from(colours);
    next[e] = 1 - next[e];
    dye(next);
    cords.pluck(c);
    const before = groups.length;
    settle();
    const mine = groups.filter((g) => g.pegs.includes(a) && g.pegs.includes(b)), closed = mine.length ? groups.indexOf(widest(mine)) : -1;
    tries++;
    if (goal === 3 && k === 6 && tries === TRIES) { explain(0, KIND); return; }
    if (closed >= 0) { found = closed; raise(groups[closed]); say(closes(goal, groups[closed].colour)); } else { unlight(); say(before || groups.length ? hidden(goal, groups.length) : hidden(goal, 0).replace('Now there', 'There')); }
  };

  // ---- the opening
  const SIX: Record<string, number> = { '0-1': 0, '1-2': 1, '0-3': 1, '2-3': 0, '1-4': 0, '4-5': 1, '3-5': 0, '0-5': 1 };
  const script = () => {
    const T = TIMES;
    const six = (red: string[]): Colouring => {
      const c = new Uint8Array(15).fill(1);
      for (const r of red) c[edgeIndex(6, +r[0], +r[1])] = 0;
      return c;
    };
    const near = tall ? [0.16, 0.66, 3.3] : [0.34, 0.76, 1.75];
    cords.stand(6, true);
    Object.assign(shot, { x: near[0] - 0.12, y: near[1] - 0.1, high: near[2] * 0.96 });
    look(near[0], near[1], near[2]);
    Object.assign(turn, { yaw: -0.52, pitch: -0.10, spin: 0.5 });
    face(-0.40, -0.08);
    const few = new Uint8Array(15).fill(1);
    for (const [pair, c] of Object.entries(SIX)) few[edgeIndex(6, +pair[0], +pair[2])] = c;
    dye(few);
    Object.keys(SIX).forEach((pair, i) => cords.string(cordOf(+pair[0], +pair[2]), 1, 0.9 + i * 0.72, 1.15));
    at(T.rule - 0.6, () => { look(rest.x, rest.y, rest.high); face(-0.20, -0.05); });
    at(T.rule + 0.7, () => cords.light(cordOf(0, 1), 1));
    at(T.rule + 2.1, () => { unlight(); cords.light(cordOf(1, 2), 1); });
    at(T.rule + 3.6, unlight);
    at(T.five - 0.6, () => { for (let c = 0; c < ENDS.length; c++) cords.string(c, 0, clock, 0.4); });
    at(T.five - 0.1, () => { cords.stand(5); goal = 3; dye(goodStringing(5, 3)!); face(-0.34, -0.06); });
    for (let i = 0; i < 5; i++) {
      at(T.five + 0.7, () => cords.string(cordOf(i, (i + 1) % 5), 1, T.five + 0.7 + i * 0.28, 0.42));
      at(T.five + 2.4, () => cords.string(cordOf((2 * i) % 5, (2 * i + 2) % 5), 1, T.five + 2.4 + i * 0.28, 0.42));
    }
    // A sixth person: three ways to choose, and a triangle every time
    const pentagon = ['01', '12', '23', '34', '04'];
    const choices = [six([...pentagon, '05', '25', '45']), six(['01', '12', '23', '35', '04', '15', '24']), six(['02', '13', '14', '25', '34', '05', '01'])];
    at(T.six - 0.3, () => { cords.stand(6); dye(choices[0]); face(-0.12, -0.05); });
    for (let i = 0; i < 5; i++) at(T.six + 0.5, () => cords.string(cordOf(i, 5), 1, T.six + 0.5 + i * 0.24, 0.4));
    const first = () => { count(); if (groups.length) raise(groups[0]); };
    at(T.six + 2.05, first);
    at(T.six + 3.0, () => { unlight(); dye(choices[1]); });
    at(T.six + 3.55, first);
    // Why: three red cords from the peg at the top
    const reasons = six(['01', '03', '04', '12', '25', '34', '15']);
    at(T.why - 0.5, () => { unlight(); dye(reasons); face(-0.25, -0.05); });
    at(T.why + 0.4, () => { for (let v = 1; v < 6; v++) cords.light(cordOf(0, v), 0.75); });
    at(T.why + 1.7, () => { unlight(); for (const v of [1, 3, 4]) cords.light(cordOf(0, v), 1); });
    at(T.why + 3.3, () => raise({ pegs: [0, 3, 4], colour: 0 }));
    at(T.why + 5.0, () => { const c = Uint8Array.from(reasons); c[edgeIndex(6, 3, 4)] = 1; c[edgeIndex(6, 1, 4)] = 1; c[edgeIndex(6, 1, 3)] = 1; dye(c); raise({ pegs: [1, 3, 4], colour: 1 }); });
    // Seventeen
    at(T.weave - 0.9, () => { unlight(); for (let c = 0; c < ENDS.length; c++) cords.string(c, 0, clock, 0.4); });
    at(T.weave - 0.4, () => { goal = 4; cords.stand(17); dye(PALEY); look(tall ? 0 : 0.05, rest.y + (tall ? 0.1 : 0.03), rest.high * 0.93); face(-0.62, -0.13); spinning = 1; });
    at(T.weave + 0.2, () => stars(clock, 0.52, 1.5));
    at(T.weave + 2.6, () => face(0.10, -0.04));
    at(T.weave + 5.2, () => { look(rest.x, rest.y, rest.high); face(-0.27, -0.05); });
    at(T.check, () => { count(); check(); panel.showCard(); });
    // One more
    const extra = [0x0a3c5, 0x15a96];
    at(T.last - 0.1, () => { sweep = null; cords.stand(18); dye(eighteenth(extra[0])); count(); tell(); });
    for (let i = 0; i < 17; i++) at(T.last + 0.5, () => cords.string(cordOf(i, 17), 1, T.last + 0.5 + i * 0.05, 0.4));
    const withLast = (colour: number) => () => { count(); tell(); raise(widest(groups.filter((g) => g.colour === colour))); };
    at(T.last + 1.9, withLast(0));
    at(T.last + 3.7, () => { unlight(); dye(eighteenth(extra[1])); });
    at(T.last + 4.4, withLast(1));
    at(T.over - 1.1, () => { unlight(); for (let i = 0; i < 17; i++) cords.string(cordOf(i, 17), 0, clock, 0.4); });
    at(T.over - 0.6, () => { arrange(17, PALEY); });
    at(T.over, () => { opened = true; act(); settle(); });
    later.sort((a, b) => a[0] - b[0]);
  };
  const open = () => {
    if (opened) return;
    opened = true;
    later = [];
    sweep = null;
    // Somebody was quicker than the opening: finish the weave at once
    goal = 4;
    unlight();
    arrange(17, PALEY);
    stars(clock + 0.1, 0.06, 0.5);
    look(rest.x, rest.y, rest.high);
    face(-0.27, -0.05);
    spinning = 1;
    settle();
  };

  if (calm) {
    cords.stand(17, true);
    dye(PALEY);
    stars(0, 0, 0);
    turn.spin = 0.06;
    say(FINISHED);
  } else script();
  count();

  const wander = () => {
    if (!opened || calm || clock - touched < QUIET || clock - spoken < REMARK || sweep || n() !== 17) return;
    const ours = same(PALEY, colours), swapped = colours.every((c, i) => c === 1 - PALEY[i]);
    if (!ours && !swapped) return;
    spoken = clock;
    unlight();
    switch (about++ % 4) {
      case 0: {
        const d = [4, 3, 6, 2, 5][Math.floor(about / 4) % 5];
        for (let i = 0, p = 0; i < 17; i++, p = (p + d) % 17) { const c = cordOf(p, (p + d) % 17); at(clock + 0.6 + i * 0.28, () => cords.light(c, 0.85)); }
        at(clock + 8.6, unlight);
        say(ABOUT.star);
        break;
      }
      case 1: dye(Uint8Array.from(colours, (c) => 1 - c), 1.6); settle(); say(ABOUT.swap); break;
      case 2: dye(PALEY, 1.6); settle(); say(ABOUT.back); break;
      default: if (goal === 4) { check(); say(ABOUT.check); }
    }
  };

  let shownPanel = false;
  const step = (dt: number) => {
    happen();
    if (opened && !shownPanel) { shownPanel = true; panel.showCard(); panel.showControls(); settle(); }
    wander();
    sweeping();
    const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    for (const k of ['x', 'y', 'high'] as const) shot[k] += (aimed[k] - shot[k]) * ease(1.5);
    const idle = smooth((clock - touched - 5) / 4);
    for (const k of ['yaw', 'pitch'] as const) turn[k] += (wish[k] - turn[k]) * ease(opened ? 4 : 1.3);
    if (!calm) turn.spin += dt * 0.030 * spinning * (opened ? idle : 1.6);
    const swayY = calm ? 0 : 0.085 * Math.sin(clock * 0.31) * (opened ? 0.35 + 0.65 * idle : 0.6);
    shop.stand.rotation.y = turn.yaw + swayY;
    shop.tilt.rotation.x = turn.pitch + (calm ? 0 : 0.015 * Math.sin(clock * 0.23));
    shop.wheel.rotation.z = turn.spin;

    const high = Math.max(shot.high, tall ? (shot.high / 5.5) * (2.68 / camera.aspect) : 2.7 / camera.aspect);
    const away = high / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(shot.x, shot.y + away * 0.055, away);
    camera.lookAt(shot.x, shot.y, 0);
    camera.near = away * 0.4;
    camera.far = away * 2.4;
    camera.updateProjectionMatrix();
    // The beam hangs just under the words, whatever the shape of the window
    const restHigh = Math.max(rest.high, (tall ? 2.68 : 2.7) / camera.aspect);
    shop.roof.position.y = rest.y + restHigh * (tall ? 0.240 : 0.258) * 1.11;
    shop.dots.value = (stage.rows / high) * away * (small ? 0.011 : 0.0105);

    cords.step(dt, clock, calm);
    show = show.filter((s) => s.seen > 0.01 || s.want);
    for (const s of show) s.seen += (s.want - s.seen) * ease(s.want ? 4 : 5);
    if (glance) { glance.seen *= Math.exp(-dt * 3.4); if (glance.seen < 0.05) glance = null; }
    const last = show[show.length - 1], other = show.length > 1 ? show[0] : null;
    const spread = (which: 0 | 1, s: { group: Held; seen: number } | null | undefined) => cords.cloth(which, s?.group.pegs ?? [0, 1, 2], THROUGH[s?.group.colour ?? 0], s?.seen ?? 0);
    spread(0, last);
    if (glance && !other) cords.cloth(1, glance.pegs, LINEN, glance.seen * 0.3); else spread(1, other);
    sun.shared.uTime.value = calm ? 3 : clock;
    scene.updateMatrixWorld(true);
    sun.draw();
  };
  stage.run((dt, now) => { clock = now; step(dt); });

  // ---- what is under the finger?
  const p = new THREE.Vector3();
  const pegAt = (x: number, y: number, near: number) => {
    let best = -1;
    for (let i = 0; i < n(); i++) {
      for (const z of [0.42, 0.2]) {
        const s = onScreen(p.set(cords.peg[i].x, cords.peg[i].y, z)), d = Math.hypot(s.x - x, s.y - y);
        if (d < near) { near = d; best = i; }
      }
    }
    return best;
  };
  const cordAt = (x: number, y: number, slack: number) => {
    let best = -1, score = Infinity;
    const wide = (cords.thick * size.h) / shot.high;
    const k = n();
    for (let c = 0; c < ENDS.length; c++) {
      if (cords.grow[c] < 0.9) continue;
      const s = onScreen(cords.point(c, 0, p)), e = onScreen(cords.point(c, 1, p));
      const [dx, dy] = [e.x - s.x, e.y - s.y], t = Math.min(1, Math.max(0, ((x - s.x) * dx + (y - s.y) * dy) / (dx * dx + dy * dy)));
      if (t < 0.04 || t > 0.96) continue;
      const q = onScreen(cords.point(c, t, p)), off = Math.max(0, Math.hypot(q.x - x, q.y - y) - wide);
      if (off > slack) continue;
      // Of cords under the finger, the one on top
      const mine = off * 4 + apart(k, ...ENDS[c]);
      if (mine < score) { score = mine; best = c; }
    }
    return best;
  };
  const wheelAngle = (x: number, y: number) => {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    const inverse = new THREE.Matrix4().copy(shop.wheel.matrixWorld).invert();
    const { origin, direction } = ray.ray.applyMatrix4(inverse);
    const t = (0.3 - origin.z) / direction.z;
    return Math.atan2(origin.y + t * direction.y, origin.x + t * direction.x);
  };

  let grabbed = -1, byKey = false, moved = false;
  const local = (x: number, y: number) => { const box = container.getBoundingClientRect(); return [x - box.left, y - box.top]; };
  const reach = small ? 26 : 20;
  const down = (e: PointerEvent) => { if (e.target !== renderer.domElement && e.target !== container) return; const [x, y] = local(e.clientX, e.clientY); grabbed = opened ? pegAt(x, y, reach) : -1; moved = false; };
  const loose = () => { if (grabbed >= 0 && moved) say(TURNED); grabbed = -1; };
  // A finger on a peg slides the peg and not the page
  const hold = (e: TouchEvent) => { const [x, y] = local(e.touches[0].clientX, e.touches[0].clientY); if (opened && e.touches.length === 1 && pegAt(x, y, reach) >= 0) e.preventDefault(); };
  const key = (e: KeyboardEvent) => { byKey = e.key === 'Enter' || e.key === ' '; if (e.key === 'Escape') { begin(); unlight(); } };
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointerup', loose);
  container.addEventListener('pointercancel', loose);
  container.addEventListener('touchstart', hold, { passive: false });
  container.addEventListener('keydown', key);

  const among = () => ENDS.map((_, c) => c).filter((c) => ENDS[c][1] < n()).sort((a, b) => {
    const [x, y] = [a, b].map((c) => { const [u, v] = ENDS[c]; return apart(n(), u, v) * 100 + startOf(n(), u, v); });
    return x - y;
  });
  return {
    drag(dx, dy, to) {
      if (!to) {
        // The keys: left and right go from cord to cord, up and down turn the loom
        if (!opened) { open(); act(); return; }
        act();
        if (dy) { wish.yaw = Math.min(0.95, Math.max(-0.95, wish.yaw + Math.sign(dy) * 0.14)); return; }
        quiet();
        const list = among(), i = list.indexOf(cursor);
        hint(list[i < 0 ? 0 : (i + (dx < 0 ? 1 : list.length - 1)) % list.length]);
        return;
      }
      if (!opened) open();
      act();
      if (grabbed >= 0) { moved = true; quiet(); cords.slide(grabbed, wheelAngle(to.x, to.y)); return; }
      wish.yaw = Math.min(0.95, Math.max(-0.95, wish.yaw + dx * 0.0048));
      wish.pitch = Math.min(0.14, Math.max(-0.24, wish.pitch + dy * 0.0022));
    },
    tap(x, y) {
      const enter = byKey;
      byKey = false;
      act();
      if (!opened) { open(); return; }
      quiet();
      if (enter) { if (cursor < 0) hint(among()[0]); flipCord(cursor); return; }
      const peg = pegAt(x, y, reach * 0.8);
      if (peg >= 0) {
        const k = n(), ends = Array.from({ length: k }, (_, v) => v).filter((v) => v !== peg), blue = ends.reduce((s, v) => s + colours[edgeIndex(k, peg, v)], 0);
        unlight();
        for (const v of ends) cords.light(cordOf(peg, v), 0.75);
        say(seat(k - 1 - blue, blue));
        return;
      }
      const c = cordAt(x, y, small ? 12 : 7);
      if (c < 0) { unlight(); say(INVITE); return; }
      hint(-1);
      flipCord(c);
    },
    hover(to) { if (!opened) return; const c = to && pegAt(to.x, to.y, reach * 0.8) < 0 ? cordAt(to.x, to.y, 7) : -1; if (c !== cursor) hint(c); },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointerup', loose);
      container.removeEventListener('pointercancel', loose);
      container.removeEventListener('touchstart', hold);
      container.removeEventListener('keydown', key);
      panel.dispose();
      cords.dispose();
      sun.dispose();
      stage.dispose();
    },
  };
}
