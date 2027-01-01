import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { below, sources, undo, type Rule } from '@/lib/rings-and-fields/threads';
import { createSun } from './light';
import { createPanel } from './panel';
import { AXIS, createPlace } from './place';
import { createStringing, HIGH } from './stringing';
import { ABOVE, changed, figures, INVITE, pair, pegWords, refused, sizeWords, STILL, sum, sumBack, TIMES, turnedWords } from './words';

/** What visitors find: times four on a prime number of pegs */
const REST: Rule = { n: 359, k: 4, c: 0 };
/** Seconds without a touch before it goes on by itself, and between changes */
const QUIET = 16, NEXT = 9;
const OVER_TIME = 4.2;

/** Where the eye is: how high and far round, how much of the room fits in the height, what it looks at, and where that is on the screen */
interface View { pitch: number; turn: number; span: number; x: number; y: number; z: number; up: number; lens: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const tall = container.clientWidth < container.clientHeight;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.14, radius: 0.5, threshold: 1.0 }, sharpness: { max: small ? 2 : 1.7, min: 0.8 }, samples: 4, glow: 0.1,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  renderer.setClearColor(0x0d0a0c, 1);
  const sun = createSun(renderer, new THREE.Vector3(0, AXIS, 0), small);
  const { stand, body } = createPlace(scene, sun);
  const strung = createStringing(body, sun);

  // ---- the eye
  const rest: View = { pitch: 0.64, turn: 0.62, span: tall ? 4.5 : 4.0, x: tall ? 0 : 0.30, y: AXIS, z: 0, up: tall ? -0.045 : 0.075, lens: 22 };
  const high: View = { ...rest, pitch: 1.5, span: tall ? 4.5 : 3.95, x: 0, up: tall ? 0.02 : 0.115, lens: 9 };
  const view = { ...rest }, wish = { ...rest };
  let pace = 1.2;
  const look = (to: Partial<View>, speed = 1.2) => { Object.assign(wish, to); pace = speed; };
  const spot = new THREE.Vector3();
  const onScreen = (p: THREE.Vector3) => {
    spot.copy(p).applyMatrix4(body.matrixWorld).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h };
  };
  const endOf = (x: number, lower: boolean, to: THREE.Vector3) => {
    const a = lower ? strung.foot(x) : (2 * Math.PI * x) / strung.rule.n;
    return to.set(Math.cos(a), lower ? -HIGH : HIGH, Math.sin(a));
  };

  // ---- what is shown
  let clock = 0, opened = calm, touched = 0, changedAt = 0;
  let turned = false, roll = 0, rollFrom = 0, rollTo = 0, rollAt = -99, refusing = -99;
  let lit: number[] = [], cursor = 0, seenAbove = false;
  let later: [number, () => void][] = [];
  const at = (when: number, go: () => void) => { later.push([when, go]); };
  const light = (numbers: number[]) => { lit = numbers; strung.light(numbers); };
  const tell = () => { panel.record(figures(strung.rule, turned)); panel.set(strung.rule, turned, seenAbove); };
  const flip = (to: boolean) => { turned = to; rollFrom = roll; rollTo = to ? Math.PI : 0; rollAt = clock; };
  const lead = (rule: Rule, seconds: number) => { light([]); if (turned) flip(false); strung.lead(rule, seconds); };
  const act = () => { touched = changedAt = clock; };

  const begin = () => { act(); open(); light([]); };
  const go = (rule: Rule, seconds = 1.5) => { begin(); lead(rule, seconds); tell(); say(changed(rule)); };
  const panel = createPanel(container, tall, {
    pegs(n) {
      begin();
      if (turned) flip(false);
      const { k, c } = strung.rule, rule = { n, k: k % n, c: c % n };
      if (Math.abs(n - strung.rule.n) === 1) strung.lead(rule, 1.6); else strung.restring(rule, 1.1);
      tell();
      say(sizeWords(n));
    },
    times(k) { go({ ...strung.rule, k }); },
    add(c) { go({ ...strung.rule, c }); },
    over() {
      begin();
      if (!undo(strung.rule)) { refusing = clock; light(pair(strung.rule)); say(refused(strung.rule)); return; }
      flip(!turned);
      tell();
      say(turned ? turnedWords(strung.rule) : changed(strung.rule));
    },
    above() {
      begin();
      seenAbove = !seenAbove;
      look(seenAbove ? high : { ...rest, turn: wish.turn }, 2);
      if (seenAbove) say(ABOVE(strung.rule.k));
      tell();
    },
  });
  // ---- the opening
  const script = () => {
    const T = TIMES;
    const near = (pitch: number, turn: number, span: number, x: number, y: number, z: number, up = rest.up): Partial<View> => ({ pitch, turn, span, x, y, z, up });
    Object.assign(view, rest, near(0.50, -2.15, tall ? 2.9 : 2.85, 0, AXIS, 0.1, tall ? 0.02 : 0.13));
    look(near(0.60, -1.76, tall ? 3.3 : 3.25, 0, AXIS, 0.1, tall ? 0.02 : 0.13), 0.35);
    strung.restring({ n: 12, k: 1, c: 0 }, 1.6);
    at(2.0, () => strung.lead({ n: 12, k: 1, c: 5 }, 2.2));
    at(4.4, () => light([9]));
    // Many more numbers
    at(T.add - 0.5, () => { light([]); strung.restring({ n: 358, k: 1, c: 0 }, 2.3); look({ ...rest, pitch: 0.34, turn: 0.1, span: rest.span * 0.96 }, 0.9); });
    at(T.add + 2.2, () => strung.lead({ n: 358, k: 1, c: 130 }, 2.4));
    at(T.add + 4.8, () => strung.lead({ n: 358, k: 1, c: 0 }, 1.3));
    at(T.times, () => { strung.lead({ n: 358, k: 2, c: 0 }, 2.4); });
    at(T.times + 1.2, () => look({ ...high, turn: -Math.PI / 2 }, 1.0));
    at(T.times + 1.6, () => tell());
    // Close to the lower ring
    at(T.bare, () => panel.hush(true));
    at(T.prime + 4.2, () => panel.hush(false));
    at(T.bare, () => look(near(0.98, 0, tall ? 0.40 : 0.30, -0.47, AXIS - HIGH, 0.86, 0.08), 1.25));
    at(T.bare + 2.6, () => light([60, 239]));
    at(T.prime - 0.1, () => light([]));
    at(T.prime + 0.3, () => { strung.lead({ n: 359, k: 2, c: 0 }, 1.9); tell(); });
    at(T.prime + 3.6, () => look(rest, 1.7));
    for (const [i, k] of [3, 4, 5, 6, 7, 8].entries()) at(T.every + 0.1 + i * 0.7, () => { strung.lead({ n: 359, k, c: 0 }, 0.66); tell(); });
    at(T.every + 4.3, () => { strung.lead(REST, 0.95); tell(); });
    at(T.over + 0.2, () => { flip(true); tell(); });
    at(T.names + 1.4, () => { flip(false); tell(); });
    at(T.rest, () => { opened = true; act(); });
    later.sort((a, b) => a[0] - b[0]);
  };
  const open = () => {
    if (opened) return;
    // Somebody was quicker than the opening: finish the sculpture at once
    opened = true;
    later = [];
    light([]);
    panel.hush(false);
    if (turned || roll) flip(false);
    if (strung.rule.n === REST.n) strung.lead(REST, 1); else strung.restring(REST, 1);
    look(rest, 2);
  };
  if (calm) { strung.restring(REST, 0); say(STILL); } else script();

  let shown = false;
  let spin = 0;
  const step = (dt: number) => {
    while (later.length && later[0][0] <= clock) later.shift()![1]();
    if (opened && !shown) { shown = true; panel.controls(); tell(); }
    const quiet = opened && !calm && clock - touched > QUIET;
    if (quiet && clock - changedAt > NEXT) {
      // Left alone, it goes on to other multipliers on the same pegs
      changedAt = clock;
      const { n, k } = strung.rule;
      if (lit.length) light([]);
      else if (turned) { flip(false); tell(); }
      else { lead({ n, k: k >= 2 && k < Math.min(9, n - 1) ? k + 1 : Math.min(2, n - 1), c: 0 }, 2.6); tell(); say(changed(strung.rule)); }
    }
    const r = calm ? 1 : 1 - Math.exp(-dt * pace * 1.6);
    for (const key of Object.keys(view) as (keyof View)[]) view[key] += (wish[key] - view[key]) * r;
    if (quiet && !seenAbove) spin += dt * 0.05 * smooth((clock - touched - QUIET) / 4);

    const turnT = calm ? 1 : (clock - rollAt) / OVER_TIME;
    roll = rollFrom + (rollTo - rollFrom) * smooth(turnT);
    // When it cannot be undone it starts to turn, and falls back
    const q = (clock - refusing) / 2.2;
    const lean = !calm && q > 0 && q < 1 ? 0.42 * Math.sin(Math.PI * Math.min(1, q * 1.15)) ** 2 : 0;
    stand.rotation.y = view.turn + spin + (calm ? 0 : 0.03 * Math.sin(clock * 0.27));
    body.rotation.x = roll + lean;

    const span = Math.max(view.span, view.span > 2.6 ? (tall ? 3.2 : 2.72) / camera.aspect : 0);
    camera.fov = view.lens;
    const away = span / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(view.x, view.y + Math.sin(view.pitch) * away, view.z + Math.cos(view.pitch) * away);
    camera.up.set(0, Math.cos(view.pitch), -Math.sin(view.pitch));
    camera.lookAt(view.x, view.y, view.z);
    camera.near = Math.max(0.05, away * 0.1);
    camera.far = away + 24;
    camera.setViewOffset(size.w, size.h, 0, -view.up * size.h, size.w, size.h);
    camera.updateProjectionMatrix();

    const pixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / stage.rows;
    strung.step(dt, clock, Math.cos(body.rotation.x) >= 0 ? 1 : -1, pixel, calm);
    sun.shared.uTime.value = calm ? 3 : clock;
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    sun.draw();
    tags();
  };
  const p = new THREE.Vector3();
  const tags = () => {
    const few = lit.length && lit.length <= 2 && !strung.moving ? lit : [];
    for (const i of [0, 1]) {
      const x = few[i];
      if (x === undefined) { panel.tag(i, null); continue; }
      const s = onScreen(endOf(x, false, p).setY(HIGH + ((turned ? -1 : 1) * 0.035 * view.span)));
      panel.tag(i, x, s.x, s.y);
    }
    // Close to, the number on the ring itself is enough
    if (!few.length || view.span < 1) { panel.tag(2, null); return; }
    const s = onScreen(endOf(few[0], true, p).setY(-HIGH + ((turned ? 1 : -1) * 0.035 * view.span)));
    panel.tag(2, below(strung.rule, few[0]), s.x, s.y);
  };
  stage.run((dt, now) => { clock = now; step(dt); });

  // ---- what is under the finger?
  const pegAt = (x: number, y: number, near: number) => {
    let best: { lower: boolean; number: number } | null = null;
    for (const lower of [false, true]) for (let i = 0; i < strung.rule.n; i++) {
      const a = (2 * Math.PI * i) / strung.rule.n, s = onScreen(p.set(Math.cos(a) * 1.05, lower ? -HIGH : HIGH, Math.sin(a) * 1.05)), d = Math.hypot(s.x - x, s.y - y);
      if (d < near) { near = d; best = { lower, number: i }; }
    }
    return best;
  };
  const threadAt = (x: number, y: number, near: number) => {
    let best = -1;
    for (let i = 0; i < strung.rule.n; i++) {
      const a = onScreen(endOf(i, false, p)), b = onScreen(endOf(i, true, p)), dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(a.x + t * dx - x, a.y + t * dy - y);
      if (d < near) { near = d; best = i; }
    }
    return best;
  };
  const read = (x: number) => { light([x]); cursor = x; say(turned ? sumBack(strung.rule, x) : sum(strung.rule, x)); };
  let byKey = false;
  const key = (e: KeyboardEvent) => { byKey = e.key === 'Enter' || e.key === ' '; if (e.key === 'Escape') { begin(); say(INVITE); } };
  container.addEventListener('keydown', key);

  return {
    drag(dx, dy, to) {
      if (!opened) open();
      act();
      const turn = to ? 0.0062 : 0.0055;
      wish.turn += dx * turn;
      if (dy) { wish.pitch = Math.min(1.5, Math.max(0.16, wish.pitch + dy * 0.0042)); wish.lens = rest.lens + (high.lens - rest.lens) * smooth((wish.pitch - 1) / 0.5); }
      pace = 5;
      if (seenAbove && wish.pitch < 1.2) { seenAbove = false; tell(); }
    },
    tap(x, y) {
      const enter = byKey;
      byKey = false;
      act();
      if (!opened) { open(); return; }
      if (enter) { read(lit.length ? (cursor + 1) % strung.rule.n : cursor); return; }
      const peg = pegAt(x, y, small ? 16 : 11);
      if (peg && peg.lower) { light(sources(strung.rule, peg.number)); say(pegWords(strung.rule, peg.number)); return; }
      const i = peg ? peg.number : threadAt(x, y, small ? 14 : 9);
      if (i < 0) { light([]); say(INVITE); return; }
      read(i);
    },
    dispose() {
      container.removeEventListener('keydown', key);
      panel.dispose();
      strung.dispose();
      sun.dispose();
      stage.dispose();
    },
  };
}
