import * as THREE from 'three';
import { createStage, SCREEN_VERTEX, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { abs, add, conj, cx, I, inv, mul, polar, scale, sub, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { AWAY, countInside, evenGain, glide, isAway, SLOTS, type Ink } from '@/lib/complex/ink';
import { PIGMENTS } from './pigments';
import { INK_FRAGMENT } from './shaders';
import { HINT } from './words';

/** Where the zeros and poles are, and how strong the essential singularity is, if there is one */
interface Tableau { zeros: Complex[]; poles: Complex[]; pull?: number; eye?: Complex }

const ringOf = (n: number, r: number, from = 0) => Array.from({ length: n }, (_, k) => polar(r, from + (TAU * k) / n));
/** A point that wanders slowly about (x, y) */
const near = (x: number, y: number, t: number, own: number): Complex => cx(x + 0.13 * Math.sin(t * 0.21 + own * 2.4), y + 0.10 * Math.sin(t * 0.27 + own * 4.1));

/** The functions to visit, each always changing. The last one leads back to the first. */
const TABLEAUX: ((t: number) => Tableau)[] = [
  (t) => ({ zeros: [near(-1.05, -0.25, t, 0)], poles: [near(1.0, 0.1, t, 1)] }),
  (t) => ({ zeros: [near(-1.6, 0.2, t, 0), near(0.1, -0.75, t, 1), near(1.2, 0.4, t, 2)], poles: [near(-0.65, -0.2, t, 3), near(1.55, -0.85, t, 4)] }),
  // Each zero in the ring of size 1 with the pole that mirrors it, so that |f| = 1 all along that ring
  (t) => {
    const zeros = [near(-0.45, 0.2, t, 0), near(0.5, 0.3, t, 1), near(0.02, -0.5, t, 2)];
    return { zeros, poles: zeros.map((a) => inv(conj(a))) };
  },
  (t) => ({ zeros: [near(-1.45, -0.45, t, 0), near(1.45, -0.3, t, 1)], poles: [], pull: 0.5 + 0.08 * Math.sin(t * 0.3), eye: cx(0, -0.1) }),
  (t) => ({ zeros: ringOf(5, 0.95 + 0.08 * Math.sin(t * 0.2), TAU / 4 + t * 0.03), poles: [ZERO] }),
  (t) => ({ zeros: ringOf(3, 0.7, t * 0.04), poles: ringOf(3, 1.3 + 0.1 * Math.sin(t * 0.23), TAU / 6 + t * 0.04) }),
];
/** The still picture for those who prefer no motion */
const STILL = 1;

/** The opening, in seconds: when the drops fall, z turning into z², a closer look, and the first of the tableaux */
const DROPS = [0.3, 1.5, 2.7, 4.1];
const SQUARE = [9, 14];
const CLOSE = [18, 26.8];
const FIRST = 26;
const STAY = 17;
const PASS = 6.5;
/** How long the visitor has to leave the ink alone before it changes by itself again */
const REST = 26;
/** This close, one point is taken to lie on another */
const TOUCH = 0.06;

type Kind = 'zeros' | 'poles';
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times'];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.12, radius: 0.4, threshold: 0.9 }, sharpness: { max: small ? 2 : 1.75, min: 0.75 }, glow: 0,
  });
  if (!stage) return null;

  const far = () => Array.from({ length: SLOTS }, () => new THREE.Vector2(AWAY.re, AWAY.im));
  const uniforms = {
    uAspect: { value: 1 }, uZeros: { value: far() }, uPoles: { value: far() }, uGain: { value: new THREE.Vector2() },
    uPull: { value: new THREE.Vector3() }, uView: { value: new THREE.Vector3(0, 0, 1.5) }, uPixel: { value: 0.003 }, uClock: { value: 0 },
    uShow: { value: 0 }, uSpread: { value: 0 }, uComb: { value: 1 }, uDrops: { value: 1 },
    uRings: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, -1)) }, uLoop: { value: new THREE.Vector4() }, uBead: { value: 0 },
    uTitle: { value: new THREE.Vector2(1, 0.5) },
    uWide: { value: PIGMENTS.wide }, uPeriod: { value: PIGMENTS.period }, uInk: { value: PIGMENTS.rings.flat() }, uDrop: { value: PIGMENTS.drops.flat() },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: INK_FRAGMENT, uniforms, depthTest: false, depthWrite: false })));

  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:4.4rem;padding:.2rem 1rem;border-radius:99px;background:rgb(4 5 12/.55);white-space:nowrap;pointer-events:none;font:italic 1rem/1.45 Georgia,serif;color:rgb(255 255 255/.84);transition:opacity 1s;opacity:0';
  container.append(readout);

  // ---- the function
  const ink: Ink = { zeros: Array(SLOTS).fill(AWAY), poles: Array(SLOTS).fill(AWAY), gain: ZERO, pull: 0, eye: ZERO };
  ink.zeros[0] = ZERO;
  let turned = 0;
  let now = 0;
  let touched = -1e3;
  let next = 0; // which tableau comes next
  let nextAt = calm ? Infinity : FIRST;

  /** Poles born with a new zero, on their way out, and where they were born */
  const leaving: number[] = [];
  const born: Complex[] = Array(SLOTS).fill(ZERO);

  /** On the way to a tableau, or staying with it: where each point set out from, and which one it is there */
  let trip: { from: Ink; to: (t: number) => Tableau; zeros: number[]; poles: number[]; since: number; lasts: number } | null = null;
  /** Give every point of the next function to the nearest one there is, so that few of them cross */
  const match = (old: Complex[], some: Complex[]) => {
    const given = Array<number>(SLOTS).fill(-1);
    some.forEach((a, k) => {
      const cost = (i: number) => (given[i] >= 0 ? Infinity : isAway(old[i]) ? 3 : abs(sub(old[i], a)));
      let best = 0;
      for (let i = 1; i < SLOTS; i++) if (cost(i) < cost(best)) best = i;
      given[best] = k;
    });
    return given;
  };
  /** On a tall screen the picture is turned a quarter, to fit */
  const fitted = (tableau: (t: number) => Tableau) => (t: number): Tableau => {
    const { zeros, poles, pull, eye } = tableau(t);
    if (stage.size.w >= stage.size.h) return { zeros, poles, pull, eye };
    const turn = (a: Complex) => mul(a, I);
    return { zeros: zeros.map(turn), poles: poles.map(turn), pull, eye };
  };
  const setOut = (to: (t: number) => Tableau, lasts: number) => {
    const { zeros, poles, eye } = to(now);
    leaving.length = 0;
    const from = { ...ink };
    // The essential singularity moves only while it has no strength
    if (!from.pull && eye) from.eye = eye;
    trip = { from, to, zeros: match(ink.zeros, zeros), poles: match(ink.poles, poles), since: now, lasts };
  };
  const travel = () => {
    if (!trip) return;
    const x = calm ? 1 : smooth((now - trip.since) / trip.lasts);
    const goal = trip.to(now);
    ink.zeros = trip.from.zeros.map((a, i) => glide(a, goal.zeros[trip!.zeros[i]] ?? AWAY, x));
    ink.poles = trip.from.poles.map((b, i) => glide(b, goal.poles[trip!.poles[i]] ?? AWAY, x));
    ink.eye = trip.from.eye;
    ink.pull = trip.from.pull + ((goal.pull ?? 0) - trip.from.pull) * x;
  };
  /** Move the poles that are leaving: slowly at first, so that the eye can see the two part */
  const leave = (dt: number) => {
    for (let k = leaving.length - 1; k >= 0; k--) {
      const i = leaving[k];
      const b = ink.poles[i];
      const out = abs(b) < 0.05 ? cx(1, -0.4) : scale(b, 1 / abs(b));
      ink.poles[i] = add(b, scale(out, dt * (0.12 + 1.5 * abs(sub(b, born[i])) + 0.4 * abs(b) * Math.min(1, abs(sub(b, born[i]))))));
      if (abs(b) > 60) { ink.poles[i] = AWAY; leaving.splice(k, 1); }
    }
  };
  if (calm) { setOut(fitted(TABLEAUX[STILL]), 1); travel(); turned = 0.6; }

  // ---- words, and things laid over the ink
  const rings: { at: Complex; since: number }[] = [];
  const touchWater = (at: Complex) => { rings.unshift({ at, since: now }); rings.length = Math.min(4, rings.length); };
  let loop: { kind: Kind; i: number; r: number; since: number } | null = null;
  let hintAt = Infinity;
  const words = (line: string, seconds = 11) => { say(line); hintAt = now + seconds; };
  const plural = (n: number, one: string) => `${n ? COUNT[n] : 'no'} ${one}${n === 1 ? '' : 's'}`;
  const tell = () => {
    let text: string;
    const n = countInside(ink, ZERO, 60);
    const still = !trip && !n.poles && ink.zeros.every((a) => abs(a) === 0 || isAway(a)) && now < FIRST;
    if (still && n.zeros <= 2) text = n.zeros === 1 ? 'f(z) = z' : 'f(z) = z²';
    else {
      text = `${plural(n.zeros, 'zero')}, ${plural(n.poles, 'pole')}${ink.pull > 0.02 ? ', one essential singularity' : ''}`;
      text = text[0].toUpperCase() + text.slice(1);
    }
    if (readout.textContent !== text) readout.textContent = text;
  };

  const show = () => {
    const { w, h } = stage.size;
    const aspect = w / h;
    // Wide enough for the ring of size 1 on a phone; a little high, so that 0 lies clear of the words
    const wide = Math.max(1.5, 1.18 / aspect);
    const close = calm ? 0 : smooth((now - CLOSE[0]) / 3) * smooth((CLOSE[1] - now) / 3) * (now - touched > 1e2 ? 1 : 0);
    const half = wide * Math.exp(Math.log(0.4) * close);
    uniforms.uView.value.set(0.62 * close, 0.17 * half + 0.62 * close, half);
    uniforms.uAspect.value = aspect;
    uniforms.uPixel.value = (2 * half) / stage.rows;
    uniforms.uTitle.value.set(Math.min(aspect * 1.15, (2 * 500) / h), (2 * Math.max(68, 0.075 * h) + 280) / h);
    ink.gain = cx(evenGain(ink), turned);
    ink.zeros.forEach((a, i) => uniforms.uZeros.value[i].set(a.re, a.im));
    ink.poles.forEach((b, i) => uniforms.uPoles.value[i].set(b.re, b.im));
    uniforms.uGain.value.set(ink.gain.re, ink.gain.im);
    uniforms.uPull.value.set(ink.pull, ink.eye.re, ink.eye.im);
    uniforms.uRings.value.forEach((v, i) => { const r = rings[i]; if (r) v.set(r.at.re, r.at.im, calm ? -1 : now - r.since); });
    if (loop) {
      const at = ink[loop.kind][loop.i];
      const age = now - loop.since;
      uniforms.uLoop.value.set(at.re, at.im, loop.r * (calm ? 1 : smooth(age / 0.6)), calm ? 1 : smooth((9 - age) / 1.2));
      uniforms.uBead.value = calm ? 0 : (TAU * Math.max(0, age - 0.6)) / 5;
      if (age > 9 && !calm) loop = null;
    } else uniforms.uLoop.value.w = 0;
    tell();
    readout.style.opacity = calm || (now > 5 && !close) ? '1' : '0';
  };

  let squared = false;
  let fell = 0;
  stage.run((dt, clock) => {
    now = clock;
    if (!calm) {
      uniforms.uClock.value = clock;
      uniforms.uShow.value = smooth(clock / 1.2);
      // Each drop pushes the rings before it outwards
      uniforms.uSpread.value = DROPS.reduce((s, at, i) => s + [1.5, 1.35, 1.25, 1.3][i] * (1 - Math.exp(-Math.max(0, clock - at) * 1.5)) * smooth((clock - at) / 0.5), -5.4);
      if (clock > 7.5) uniforms.uSpread.value = 0;
      if (fell < DROPS.length && clock > DROPS[fell]) { touchWater(ZERO); fell++; }
      uniforms.uComb.value = smooth((clock - 4.6) / 2.6);
      uniforms.uDrops.value = smooth((clock - 5.6) / 1.6);
      turned += dt * 0.05 * smooth((clock - FIRST) / 4);
      if (clock > SQUARE[0] && !squared) { squared = true; if (touched < 0) setOut(() => ({ zeros: [ZERO, ZERO], poles: [] }), SQUARE[1] - SQUARE[0]); }
      if (trip && next === 0 && clock > trip.since + trip.lasts) { travel(); trip = null; }
      if (clock > nextAt) {
        setOut(fitted(TABLEAUX[next % TABLEAUX.length]), PASS);
        loop = null;
        next++;
        nextAt = clock + STAY;
      }
      leave(dt);
      travel();
    } else uniforms.uShow.value = 1;
    if (clock > hintAt) { hintAt = Infinity; say(HINT); }
    show();
  });

  // ---- the visitor
  const place = (x: number, y: number): Complex => {
    const { w, h } = stage.size;
    const { x: re, y: im, z: half } = uniforms.uView.value;
    return cx(re + ((2 * x) / w - 1) * half * (w / h), im + (1 - (2 * y) / h) * half);
  };
  const nearest = (at: Complex) => {
    let best: { kind: Kind; i: number; d: number } | null = null;
    for (const kind of ['zeros', 'poles'] as const) ink[kind].forEach((a, i) => {
      const d = abs(sub(a, at));
      if (!isAway(a) && !leaving.includes(kind === 'poles' ? i : -1) && (!best || d < best.d)) best = { kind, i, d };
    });
    return best as { kind: Kind; i: number; d: number } | null;
  };
  const takeOver = () => {
    trip = null; // everything stays where it is
    touched = now;
    if (!calm) { nextAt = now + REST; if (next === 0) next = 1; }
  };
  let held: { kind: Kind; i: number; at: Complex } | null = null;
  let draggedAt = -1e3;
  let joined = '';
  return {
    drag(dx, dy, at) {
      const perPixel = (2 * uniforms.uView.value.z) / stage.size.h;
      if (!held || performance.now() - draggedAt > 400) {
        const from = at ? place(at.x - dx, at.y - dy) : held ? held.at : ZERO;
        const found = nearest(from);
        if (!found) return;
        held = { kind: found.kind, i: found.i, at: ink[found.kind][found.i] };
        joined = '';
      }
      takeOver();
      draggedAt = performance.now();
      loop = null;
      const { w, h } = stage.size;
      const { x, y, z } = uniforms.uView.value;
      const across = (z * w) / h;
      held.at = cx(Math.max(x - across, Math.min(x + across, held.at.re + dx * perPixel)), Math.max(y - z, Math.min(y + z, held.at.im - dy * perPixel)));
      // Close to another point, it settles on it
      let to = held.at;
      let met: Kind | '' = '';
      for (const kind of ['zeros', 'poles'] as const) ink[kind].forEach((a, i) => {
        if ((kind !== held!.kind || i !== held!.i) && abs(sub(a, held!.at)) < TOUCH) { to = a; met = kind; }
      });
      ink[held.kind][held.i] = to;
      if (met !== joined) {
        joined = met;
        words(!met ? 'Apart again, and the ink opens round each of them.' : met !== held.kind
          ? 'A zero on top of a pole. The two cancel, and the ink closes as if neither were there. Pull them apart and both are back.'
          : `Two ${met} in one place. Go once round them and the ink goes round twice.`);
      }
    },
    tap(x, y) {
      const at = place(x, y);
      const found = nearest(at);
      takeOver();
      touchWater(at);
      const reach = 34 * ((2 * uniforms.uView.value.z) / stage.size.h);
      if (found && found.d < reach) {
        // How often the ink goes round it: the argument principle, on a circle that holds nothing else
        const centre = ink[found.kind][found.i];
        const others = [...ink.zeros, ...ink.poles, ...(ink.pull ? [ink.eye] : [])].map((a) => abs(sub(a, centre))).filter((d) => d > 1e-3);
        const r = Math.min(0.3, 0.5 * Math.min(...others));
        const n = countInside(ink, centre, r);
        const turns = Math.abs(n.zeros - n.poles);
        loop = { kind: found.kind, i: found.i, r, since: now };
        words(!turns ? 'A zero and a pole lie here together, and they cancel. Go round them and the ink does not go round at all.'
          : n.zeros > n.poles
            ? `Go once round this zero and the ink goes round ${TIMES[turns]}, so ${turns === 1 ? 'one gold line starts' : `${COUNT[turns]} gold lines start`} here. Counting turns counts zeros.`
            : `Go once round this pole and the ink goes round ${TIMES[turns]}, but the other way. Turns count poles as well as zeros, with a minus sign.`);
        return;
      }
      let [zero, pole] = [ink.zeros.findIndex(isAway), ink.poles.findIndex(isAway)];
      if (zero < 0 || pole < 0) {
        // A zero and a pole that have cancelled can be taken away without anyone noticing
        zero = ink.zeros.findIndex((a) => ink.poles.some((b) => abs(sub(a, b)) === 0));
        pole = ink.poles.findIndex((b) => zero >= 0 && abs(sub(ink.zeros[zero], b)) === 0);
      }
      if (zero < 0) {
        words(`That is as many zeros as this tray will hold. ${ink.poles.every(isAway) ? 'Drag two together and see what the ink does.' : 'Drag one on to a pole and the two cancel.'}`);
        return;
      }
      ink.zeros[zero] = at;
      loop = null;
      held = null;
      ink.poles[pole] = AWAY;
      if (!calm) { ink.poles[pole] = born[pole] = at; leaving.push(pole); }
      words(calm ? 'A new zero, and every point of the tray shows new ink.' : 'A zero and a pole, born together, cancel and change nothing. Now the pole leaves, the zero stays, and the ink has to follow.');
    },
    dispose() {
      readout.remove();
      stage.dispose();
    },
  };
}
