import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  digitsOf, fraction, inwards, isInteger, midway, minus, plus, readNumber, same, SHAPE, smallest, stepsOf, times, TOP, valuation,
  type Digits, type Fraction, type Prime,
} from '@/lib/p-adic-numbers/wheels';
import { createPanel } from './panel';
import { EDGE, FLAT_VERTEX, LEVELS, MOST_SPARKS, RISE, SLATE_FRAGMENT, VIEW_FRAGMENT } from './shaders';
import {
  ABOUT, DEEPER, inBase, INVITE, named, OUTSIDE, PRIME, tellDistance, tellPlace, tellStep, tellTimes, TIMES, UNREAD,
} from './words';

const NOTHING = fraction(0);
const ONE = fraction(1);
/** …1111 in base 5: one step for every wheel */
const EVERY = fraction(-1, 4);
/** Added this often to 5, it ends at …4444 */
const ROUNDS = 24;
/** What the glass of each last digit lets through: peacock green, amber, garnet, violet, lapis, rose, olive */
const DYES = [[0.018, 0.36, 0.215], [0.96, 0.40, 0.045], [0.50, 0.018, 0.040], [0.27, 0.075, 0.50], [0.016, 0.175, 0.53], [0.85, 0.24, 0.30], [0.40, 0.46, 0.05]]
  .map((c) => new THREE.Vector3(...c.map(Math.log)));
/** What a digit further in does to the colour it lies in: added to the logarithm of the colour, and then how thick the glass is */
const VARY = [[0, 0, 0, 1], [0.12, 0.10, -0.30, 0.80], [-0.05, -0.20, 0.05, 1.18], [-0.45, 0.10, 0.25, 0.88], [0.06, -0.05, 0.10, 0.80], [-0.2, 0.2, -0.3, 0.9], [0.1, -0.3, 0.3, 0.7]]
  .map((v) => new THREE.Vector4(...v));
/** Numbers longer than this are not written on the enamel */
const LONGEST = 10_000_000;
/** Left alone this long, the wheels go on by themselves. The room begins to talk later. */
const PATIENCE = 8;
const TALK = 26;
const TAN = 0.2;

/** Time, how deep, how far the eye leans over, how it is turned, how close */
const MOVES: [number, number, number, number, number][] = [
  [0, 4.3, 0.62, 0.30, 1.0],
  [5.2, 4, 0.50, 0.14, 1.0],
  [8.4, 3, 0.46, 0.06, 1.0],
  [10.6, 2.85, 0.46, 0.04, 1.0],
  [16.2, 0, 0.50, 0, 1],
  [22.6, 0, 0.44, 0, 1],
  [29.4, 0, 0.52, 0.06, 1],
  [32.4, 0, 0.84, 0.22, 1.12],
  [35.4, 0, 0.60, 0, 1],
  [36.6, 0, 0.55, 0, 1],
];
/** The carry from …4444: it starts, reaches the next wheel in this long after, and the eye turns back at this depth */
const CARRY = { from: TIMES.carry + 1.2, each: 0.5, long: 1.15, depth: 8, back: 2.6 };

interface Turn { add: Fraction; at: number; long: number; done: (k: number) => number; after?: () => void }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > container.clientWidth;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.35, threshold: 1 }, sharpness: { max: small ? 2 : 1.6, min: 0.8 }, glow: 0.05,
  });
  if (!stage) return null;
  const { renderer, scene, size } = stage;

  // ---- the slate, painted once
  const slate = new THREE.WebGLRenderTarget(small ? 1024 : 2048, small ? 1024 : 2048, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping,
  });
  slate.texture.anisotropy = 4;
  {
    const painter = new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: SLATE_FRAGMENT, depthTest: false });
    const sheet = screenFiller(painter);
    const once = new THREE.Scene().add(sheet);
    renderer.setRenderTarget(slate);
    renderer.render(once, new THREE.Camera());
    renderer.setRenderTarget(null);
    sheet.geometry.dispose();
    painter.dispose();
  }

  const uniforms = {
    uEye: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uAhead: { value: new THREE.Vector3() },
    uTan: { value: new THREE.Vector2() }, uShift: { value: new THREE.Vector2() }, uFull: { value: 300 }, uLooks: { value: 1 },
    uP: { value: 5 }, uRatio: { value: 0.3 }, uOut: { value: 0.6 },
    uStart: { value: new THREE.Vector2() }, uScale: { value: 1 }, uDepth: { value: 0 }, uAngle: { value: TOP },
    uPath: { value: new Int32Array(LEVELS) }, uAdd: { value: new Int32Array(LEVELS) }, uDone: { value: new Float32Array(LEVELS) }, uWorn: { value: new Int32Array(LEVELS) },
    uCarry: { value: new THREE.Vector3(0, 0, -1) }, uTintOld: { value: new THREE.Vector3() }, uTintNew: { value: new THREE.Vector3() },
    uNumber: { value: new THREE.Vector3(0, 0, 1) }, uFired: { value: 0 }, uDye: { value: DYES }, uVary: { value: VARY },
    uNest: { value: calm ? 1 : 0 }, uLevel: { value: 0 }, uDusk: { value: 0 }, uCounted: { value: new THREE.Vector2() },
    uSparks: { value: Array.from({ length: MOST_SPARKS }, () => new THREE.Vector3()) },
    uWords: { value: new THREE.Vector2(0.2, 0.1) }, uLifted: { value: new THREE.Vector4(0, 0, 1, 0) }, uLiftedSeen: { value: 0 },
    uSlate: { value: slate.texture }, uFigures: { value: paintFigures() },
  };
  scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: VIEW_FRAGMENT, uniforms, depthTest: false, depthWrite: false })));

  // ---- the state of the disc
  let p: Prime = 5;
  let x = calm ? fraction(38) : NOTHING;
  /** What was added since the enamel last took the colours of its place */
  let worn = NOTHING;
  let turn: Turn | null = null;
  let fired = 0;
  /** The number that the next one is measured from */
  let other: Fraction | null = null;
  let jump: { to: Fraction; from: Fraction | null; line: string } | null = null;
  let hop: { x: number; y: number; at: number } | null = null;
  /** A copy of the disc on its way into medallion 0 */
  let lifted = -1;
  let wantsTimes = false;
  let nextPrime: Prime | null = null;
  /** How deep the wheel is that fills the picture, now and soon */
  let depth = calm ? 0 : MOVES[0][1];
  let aim = 0;
  const view = { lean: calm ? 0.5 : MOVES[0][2], round: 0, close: 1 };
  let tilt = 0, yaw = 0;
  let opening = !calm;
  let quiet = 0, rested = 0, told = 0;
  let nextTold = TALK;
  let clock = 0;
  let holding = false, swallow = false;
  let lastTap: { x: number; y: number } | null = null;
  const trail: THREE.Vector2[] = [];
  /** Where in the opening: which step has been begun, and how many numbers have been counted */
  let stageOf = 0;
  let counted = 0;
  const light = { nest: calm ? 1 : 0, dusk: 0, count: 0, spark: calm ? 1 : 0 };

  const panel = createPanel(container, tall, {
    type(text) {
      begin();
      const n = readNumber(text);
      if (!n) { say(UNREAD); return; }
      if (!isInteger(n, p)) { say(OUTSIDE(n, p)); return; }
      go(n, null, tellPlace(n, digitsOf(n, p), p));
    },
    add() { begin(); addOne(true); },
    times() {
      begin();
      settle();
      other = null;
      say(tellTimes(times(x, p), p));
      if (calm) { x = times(x, p); aim = depth = 0; } else { wantsTimes = true; aim = 0; }
    },
    deeper(by) { begin(); aim = Math.max(0, Math.round(aim) + by); if (by > 0) say(DEEPER(p)); },
    prime(q) {
      begin();
      settle();
      say(PRIME(q));
      if (q === p) return;
      if (calm) setPrime(q); else nextPrime = q;
    },
  });

  function setPrime(q: Prime) {
    p = q;
    if (!isInteger(x, p)) x = NOTHING;
    other = null;
    aim = depth = 0;
    panel.mark(p);
  }

  /** Finish whatever is moving, at once */
  function settle() {
    if (turn) { x = plus(x, turn.add); turn = null; }
    if (jump) { x = jump.to; other = jump.from; jump = null; }
    if (lifted >= 0) lifted = -1;
    wantsTimes = false;
    worn = NOTHING;
    fired = 0;
  }

  /** The visitor has taken over */
  function begin() {
    quiet = rested = 0;
    nextTold = TALK;
    if (!opening) return;
    opening = false;
    settle();
    aim = 0;
    panel.showFigures();
    panel.showControls();
  }

  function addOne(speak: boolean) {
    settle();
    other = null;
    const digits = digitsOf(x, p);
    let wheels = 1;
    while (wheels < 60 && digits(wheels - 1) === p - 1) wheels++;
    if (speak) say(tellStep(plus(x, ONE), same(x, fraction(-1)) ? Infinity : wheels));
    if (calm) { x = plus(x, ONE); return; }
    // The carry runs inwards: each wheel starts a little after the one that holds it, and all of them have done by the end
    const long = 1.5;
    turn = { add: ONE, at: 0, long, done: (k) => smooth((turn!.at - 0.45 * (1 - 0.6 ** k)) / (long - 0.5)) };
  }

  /** Move the light to another number. The view first draws back to the smallest medallion that holds both. */
  function go(to: Fraction, from: Fraction | null, line: string) {
    settle();
    const shared = same(to, x) ? Infinity : valuation(minus(to, x), p);
    say(line);
    jump = { to, from, line };
    aim = Math.min(aim, shared);
    if (calm) { depth = aim; x = to; other = from; jump = null; }
  }

  // ---- the opening
  const KEEN = 1.083;
  const numbersAt = (t: number) => Math.min(625, (2.5 / KEEN) * (Math.exp(KEEN * Math.max(0, t)) - 1) + (t > 0 ? 1 : 0));
  const STEPS = [0.7, 2.1, 3.2, 4.1, 4.9].map((t) => TIMES.turn + t);

  function perform(c: number) {
    const during = (from: number, to: number) => Math.min(1, Math.max(0, (c - from) / (to - from)));
    // The first picture can be a moment before the start
    const next = c < 0 ? 1 : MOVES.findIndex(([time]) => time > c);
    const [a, b] = next < 0 ? [MOVES[MOVES.length - 1], MOVES[MOVES.length - 1]] : [MOVES[next - 1], MOVES[next]];
    const f = a === b ? 1 : smooth((c - a[0]) / (b[0] - a[0]));
    [depth, view.lean, view.round, view.close] = [1, 2, 3, 4].map((i) => a[i] + (b[i] - a[i]) * f);
    aim = 0;

    // Evening falls for the counting, and the numbers light it again
    light.dusk = smooth(during(TIMES.count - 1, TIMES.count + 0.3)) * (1 - smooth(during(TIMES.turn - 0.9, TIMES.turn + 0.9)));
    counted = numbersAt(c - TIMES.count - 0.5);
    light.count = smooth(during(TIMES.count - 0.4, TIMES.count + 0.2)) * (1 - smooth(during(TIMES.turn - 0.5, TIMES.turn + 1.2)));
    light.nest = c < TIMES.turn ? 0 : smooth(during(TIMES.turn - 0.2, TIMES.turn + 0.8)) * (1 - 0.75 * smooth(during(TIMES.all, TIMES.all + 1)) + 0.75 * smooth(during(TIMES.carry - 1.4, TIMES.carry)));
    light.spark = c < 1.2 ? 0 : 1;
    if (c > TIMES.count - 0.5) panel.showFigures();

    // One at a time from 0 to 5
    if (stageOf < STEPS.length && c > STEPS[stageOf]) {
      if (stageOf === 0) x = NOTHING;
      const long = [1.15, 1.0, 0.85, 0.75, 1.45][stageOf];
      settle();
      turn = { add: ONE, at: 0, long, done: (k) => smooth((turn!.at - (stageOf === 5 ? 0.35 : 0.2) * (1 - 0.6 ** k)) / (long - (stageOf === 5 ? 0.4 : 0.22))) };
      stageOf++;
    }
    // Every wheel together, gathering speed and losing it again
    const [from, to] = [TIMES.all + 0.9, TIMES.carry - 0.2];
    if (c > from && c < CARRY.from) {
      if (stageOf < 6) { settle(); stageOf = 6; }
      const t = Math.min(1, (c - from) / (to - from));
      const gone = ROUNDS * (t * t * t * (10 - 15 * t + 6 * t * t));
      const whole = Math.min(ROUNDS, Math.floor(gone + 1e-9));
      const now = plus(fraction(5), fraction(-whole, 4));
      const part = gone - whole;
      x = now;
      worn = minus(now, fraction(5));
      turn = part > 1e-6 && whole < ROUNDS ? { add: EVERY, at: 0, long: Infinity, done: () => part } : null;
      fired = smooth(during(to - 0.3, to + 0.8));
    }
    // From …4444 to 0, and the eye goes after the carry
    if (c >= CARRY.from && stageOf < 8) {
      if (stageOf < 7) {
        settle();
        x = fraction(-1);
        turn = { add: ONE, at: 0, long: Infinity, done: () => 0 };
        stageOf = 7;
      }
      const t = c - CARRY.from;
      const inward = CARRY.depth * CARRY.each + 0.5;
      // Far beyond what is seen, the wheels follow faster and faster, so that all of them have turned in the end
      const starts = (k: number) => (k <= CARRY.depth ? k * CARRY.each : CARRY.depth * CARRY.each + 0.5 * (1 - 0.5 ** (k - CARRY.depth)));
      turn!.done = (k) => smooth((t - starts(k)) / CARRY.long);
      const d = (t - 0.45) / CARRY.each;
      depth = t < inward
        ? Math.max(0, d < 1 ? 0.5 * Math.max(0, d) ** 2 : d - 0.5)
        : ((inward - 0.45) / CARRY.each - 0.5) * (1 - smooth((t - inward - 0.1) / CARRY.back));
      fired = smooth((t - inward - 0.1) / CARRY.back);
      if (t > inward + CARRY.back + 0.1) { settle(); stageOf = 8; }
    }
    if (c > TIMES.over - 0.3) begin();
  }

  // ---- where things are
  /** The digits of the chosen number as its wheels now stand, which are not whole while they turn */
  let standing: Digits = digitsOf(x, p);
  /** From the chosen number to the middle of the view, in units of the view */
  const middle = new THREE.Vector2();
  const ease = (k: number) => smooth(k - Math.floor(k));
  const findMiddle = () => {
    const k = Math.floor(depth);
    const [a, b] = [inwards(standing, k, p), inwards(standing, k + 1, p)];
    const f = ease(depth);
    middle.set(-(a[0] + (b[0] - a[0]) * f), -(a[1] + (b[1] - a[1]) * f));
  };
  /** A number at rest, in units of the view from its middle. Null when it is far outside. */
  const offsetOf = (n: Fraction): THREE.Vector2 | null => {
    const start = Math.max(0, Math.floor(depth) - 4);
    if (start > 0 && !same(n, x) && valuation(minus(n, x), p) < start) return null;
    const [a, b] = [inwards(digitsOf(n, p), start, p), inwards(standing, start, p)];
    const k = SHAPE[p].ratio ** (start - depth);
    return new THREE.Vector2((a[0] - b[0]) * k, (a[1] - b[1]) * k).sub(middle);
  };
  const slopeAt = (sx: number, sy: number) => {
    const ray = uniforms.uAhead.value.clone().addScaledVector(uniforms.uRight.value, sx).addScaledVector(uniforms.uUp.value, sy);
    return new THREE.Vector2(ray.x / ray.z, ray.y / ray.z);
  };
  const toScreen = (g: THREE.Vector2) => {
    const d = new THREE.Vector3(g.x, g.y, 0).sub(uniforms.uEye.value);
    const far = d.dot(uniforms.uAhead.value);
    const [u, v] = [d.dot(uniforms.uRight.value) / far / uniforms.uTan.value.x + uniforms.uShift.value.x, d.dot(uniforms.uUp.value) / far / uniforms.uTan.value.y + uniforms.uShift.value.y];
    return { x: (u * 0.5 + 0.5) * size.w, y: (0.5 - v * 0.5) * size.h };
  };
  /** The wheel under a point of the screen: the same walk inwards as the shader makes, with everything at rest */
  const under = (px: number, py: number): Fraction | null => {
    const { ratio, out } = SHAPE[p];
    const u = uniforms;
    const slope = slopeAt(((px / size.w) * 2 - 1 - u.uShift.value.x) * u.uTan.value.x, (1 - (py / size.h) * 2 - u.uShift.value.y) * u.uTan.value.y);
    const q = new THREE.Vector2(u.uEye.value.x, u.uEye.value.y).addScaledVector(slope, -u.uEye.value.z).multiplyScalar(u.uScale.value).add(u.uStart.value)
      .addScaledVector(slope, -(RISE * ratio) / (1 - ratio));
    const found = Array.from({ length: u.uDepth.value }, (_, k) => standing(k));
    if (!found.length && q.length() > EDGE) return null;
    let angle = u.uAngle.value;
    const step = (-2 * Math.PI) / p;
    // As small as a fingertip can mean
    let dots = (size.h / 2) * (1 / (u.uEye.value.length() * TAN)) / u.uScale.value;
    while (dots * ratio > 10) {
      const d = ((Math.round((Math.atan2(q.y, q.x) - angle) / step) % p) + p) % p;
      angle += d * step;
      q.set(q.x - out * Math.cos(angle), q.y - out * Math.sin(angle)).addScaledVector(slope, RISE * ratio).divideScalar(ratio);
      if (q.length() > 1.04) break;
      found.push(d);
      dots *= ratio;
    }
    return fraction(smallest(found, p));
  };

  const place = () => {
    const u = uniforms;
    const lean = Math.min(1.15, Math.max(0.02, view.lean + tilt + (calm ? 0 : 0.035 * Math.sin(clock * 0.31))));
    const round = view.round + yaw + (calm ? 0 : 0.05 * Math.sin(clock * 0.19));
    const top = tall ? Math.min(232, size.h * 0.275) : Math.max(172, size.h * 0.2);
    const foot = tall ? 236 : 84;
    const wide = (TAN * size.w) / size.h;
    u.uTan.value.set(wide, TAN);
    const free = (size.h - top - foot) / size.h;
    const away = Math.max((EDGE * Math.cos(lean) + 0.06) / (TAN * free), (EDGE * (tall ? 1.02 : 1.1)) / wide) / view.close;
    u.uAhead.value.set(-Math.sin(round) * Math.sin(lean), Math.cos(round) * Math.sin(lean), -Math.cos(lean));
    u.uRight.value.set(Math.cos(round), Math.sin(round), 0);
    u.uUp.value.crossVectors(u.uRight.value, u.uAhead.value);
    u.uEye.value.copy(u.uAhead.value).multiplyScalar(-away);
    u.uShift.value.set(0, (foot - top) / size.h);
    u.uWords.value.set((top + (tall ? 8 : 4)) / size.h, (tall ? foot + 44 + 82 * smooth(depth) : 112 + 100 * smooth(depth)) / size.h);
    u.uFull.value = stage.rows / (2 * away * TAN);
    // Few pixels to the inch need more care with edges
    u.uLooks.value = stage.rows / size.h < 1.3 ? 4 : small ? 1 : 2;
  };

  function send() {
    const u = uniforms;
    const { ratio, out } = SHAPE[p];
    const start = Math.max(0, Math.floor(depth) - 4);
    const [a, s, w] = [digitsOf(x, p), digitsOf(turn?.add ?? NOTHING, p), digitsOf(worn, p)];
    const [is, was] = [digitsOf(turn ? plus(x, turn.add) : x, p), digitsOf(minus(x, worn), p)];
    u.uP.value = p;
    u.uRatio.value = ratio;
    u.uOut.value = out;
    u.uDepth.value = start;
    const scale = ratio ** (depth - start);
    const t = inwards(standing, start, p);
    u.uStart.value.set(t[0] + middle.x * scale, t[1] + middle.y * scale);
    u.uScale.value = scale;
    let [carry, back, turned] = [0, 0, 0];
    const dye = (into: THREE.Vector3, digits: Digits) => {
      into.copy(DYES[digits(0)]);
      // As in the shader
      for (let k = 1; k < start; k++) {
        const much = 0.6 ** (k - 1);
        const by = VARY[digits(k)];
        for (const c of [0, 1, 2]) into.setComponent(c, Math.min(-0.03, into.getComponent(c) * by.w ** much + by.getComponent(c) * much));
      }
    };
    for (let k = 0; k < start; k++) {
      carry = a(k) + s(k) + carry >= p ? 1 : 0;
      back = a(k) - w(k) - back < 0 ? 1 : 0;
      turned = (turned + standing(k)) % p;
    }
    u.uAngle.value = TOP - (turned * 2 * Math.PI) / p;
    dye(u.uTintOld.value, was);
    dye(u.uTintNew.value, is);
    const numbers = [was, is].map((d) => smallest(Array.from({ length: start }, (_, k) => d(k)), p));
    const short = p ** start < LONGEST;
    u.uNumber.value.set(short ? Number(numbers[0]) : -1, short ? Number(numbers[1]) : -1, short ? p ** start : 1);
    for (let i = 0; i < LEVELS; i++) {
      u.uPath.value[i] = a(start + i);
      u.uAdd.value[i] = s(start + i);
      u.uWorn.value[i] = w(start + i);
      u.uDone.value[i] = turn ? turn.done(start + i) : 0;
    }
    u.uFired.value = fired;
    const ring = other && !turn && lifted < 0 ? valuation(minus(x, other), p) : -1;
    u.uCarry.value.set(carry, back, Number.isFinite(ring) ? ring : -1);
  }

  function step(dt: number, now: number) {
    clock = now;
    const soft = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    if (turn) turn.at += dt;
    if (opening) perform(now);
    else {
      quiet += dt;
      rested += dt;
      view.lean += (0.5 - view.lean) * soft(1.6);
      view.round -= view.round * soft(1.6);
      view.close += (1 - view.close) * soft(1.6);
      light.count -= light.count * soft(2);
      light.nest += (1 - light.nest) * soft(2);
      light.spark = 1;
      light.dusk += ((nextPrime ? 1.15 : 0) - light.dusk) * soft(nextPrime ? 7 : 2.4);
      if (nextPrime && light.dusk > 1) { setPrime(nextPrime); nextPrime = null; }
      if (holding) { aim += dt * 1.15; depth = aim; quiet = rested = 0; }
      depth += (aim - depth) * soft(3);
      if (Math.abs(aim - depth) < 1e-3) depth = aim;
      if (jump && depth - aim < 0.02) {
        const before = offsetOf(x);
        x = jump.to;
        other = jump.from;
        jump = null;
        standing = digitsOf(x, p);
        findMiddle();
        if (before) hop = { x: before.x, y: before.y, at: 0 };
      }
      if (wantsTimes && depth < 0.01) { wantsTimes = false; depth = aim = 0; x = times(x, p); lifted = 0; }
      if (!calm) {
        if (quiet > nextTold) { say(ABOUT[told++ % ABOUT.length]); nextTold += 12; }
        if (quiet > 45 && aim > 0) aim = 0;
        // Left alone, it goes on counting
        if (rested > PATIENCE && !turn && !jump && lifted < 0 && depth < 0.01) { if (rested < PATIENCE + 1 && quiet < nextTold && told === 0) say(INVITE); addOne(false); rested = PATIENCE - 2.6; }
      }
    }
    if (turn && turn.at >= turn.long) { const { add } = turn; x = plus(x, add); turn = null; if (!opening || stageOf < 6) { worn = NOTHING; fired = 0; } }
    else if (turn && turn.long < Infinity) fired = smooth((turn.at / turn.long - 0.5) / 0.5);

    const digits = digitsOf(x, p);
    standing = turn ? midway(digits, stepsOf(digits, digitsOf(turn.add, p), p), turn.done) : digits;
    findMiddle();
    place();
    send();

    // ---- the disc going into its own medallion
    const u = uniforms;
    const spot = new THREE.Vector2(-middle.x, -middle.y);
    if (lifted >= 0) {
      lifted += dt;
      const { ratio, out } = SHAPE[p];
      const f = smooth((lifted - 0.35) / 2.1);
      const scale = ratio ** f;
      const high = 0.24 * smooth(lifted / 0.9) * (1 - smooth((lifted - 1.5) / 0.95)) + RISE * ratio * f;
      // Shrinking by equal shares in equal times, its middle runs straight to the middle of medallion 0
      const gone = (out * (1 - scale)) / (1 - ratio);
      u.uLifted.value.set(0, gone, scale, high);
      u.uLiftedSeen.value = 1 - smooth((lifted - 2.55) / 0.6);
      const [a, b] = inwards((k) => digits(k + 1), 0, p);
      const slope = slopeAt(0, 0);
      spot.set(a * scale - slope.x * high, gone + b * scale - slope.y * high);
      if (lifted > 3.2) lifted = -1;
    } else u.uLiftedSeen.value = 0;

    // ---- the light, and the lights
    u.uDusk.value = Math.min(1, light.dusk);
    u.uNest.value = light.nest;
    u.uLevel.value = depth;
    u.uCounted.value.set(Math.floor(counted), light.count);
    for (const s of u.uSparks.value) s.z = 0;
    const counting = opening && light.count > 0 && counted >= 1 && counted < 625;
    let many = 1;
    let latest: Fraction | null = null;
    if (counting) {
      const t = now - TIMES.count - 0.5;
      const n = Math.floor(counted) - 1;
      latest = fraction(n);
      // While it can still be followed, the light flies from number to number
      const since = numbersAt(t) - 1 - n;
      const fly = n < 9 ? smooth(since / 0.55) : 1;
      const [a, b] = [offsetOf(fraction(Math.max(0, n - 1)))!, offsetOf(latest)!];
      u.uSparks.value[0].set(a.x + (b.x - a.x) * fly, a.y + (b.y - a.y) * fly, 1);
      if (n >= 9) for (; many < MOST_SPARKS; many++) {
        const before = offsetOf(fraction(Math.max(0, n - many * Math.max(1, Math.round(n / 60)))))!;
        u.uSparks.value[many].set(before.x, before.y, 0.8 - 0.09 * many);
      }
    } else if (light.spark > 0) {
      if (hop) {
        hop.at += dt;
        const f = smooth(hop.at / 0.85);
        spot.lerp(new THREE.Vector2(hop.x, hop.y), 1 - f);
        if (f >= 1) hop = null;
      }
      trail.unshift(spot.clone());
      trail.length = Math.min(trail.length, 24);
      u.uSparks.value[0].set(spot.x, spot.y, light.spark);
      for (let i = 1; i < 5; i++) {
        const back = trail[i * 2];
        if (back && back.distanceTo(spot) > 0.012 && back.distanceTo(spot) < 1.5) u.uSparks.value[i].set(back.x, back.y, 0.26 - 0.045 * i);
      }
    }
    const from = other ? offsetOf(other) : null;
    if (from) u.uSparks.value[MOST_SPARKS - 1].set(from.x, from.y, 0.75);

    // ---- what is written
    const shown = latest ?? x;
    const seen = latest ? digitsOf(shown, p) : digits;
    if (opening && now > TIMES.all + 0.9 && now < TIMES.carry - 0.2) panel.tell('Every wheel, one step at a time', `${inBase(seen, 10)} in base ${p}`);
    else if (opening && stageOf === 7) panel.tell(turn && turn.done(9) < 1 ? '…\u20604444 + 1' : '0', turn && turn.done(9) < 1 ? 'carrying, wheel within wheel' : `${inBase(digitsOf(NOTHING, p), 10)} in base ${p}`);
    else panel.tell(named(shown), `${inBase(seen, 10)} in base ${p}`);
    const quietly = !opening && !nextPrime;
    panel.tag(0, named(x), quietly && !turn && !hop && lifted < 0 ? toScreen(spot) : null);
    panel.tag(1, other ? named(other) : '', quietly && from ? toScreen(from) : null);
  }

  panel.mark(p);
  if (calm) { panel.showFigures(); panel.showControls(); }
  stage.run(step, place);

  // ---- a finger held still, two fingers, or the wheel with Control
  const fingers = new Map<number, { x: number; y: number; from: { x: number; y: number } }>();
  let apart = 0, pinching = false, wait = 0;
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const closer = (factor: number) => { begin(); aim = Math.max(0, aim + Math.log(factor) / -Math.log(SHAPE[p].ratio)); if (jump === null) depth = aim; };
  const press = (e: PointerEvent) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, from: { x: e.clientX, y: e.clientY } });
    clearTimeout(wait);
    swallow = false;
    if (fingers.size === 2) { pinching = true; holding = false; apart = spread(); } else if (fingers.size === 1 && e.button === 0) {
      wait = window.setTimeout(() => { begin(); settle(); holding = true; aim = depth; if (calm) { holding = false; aim = depth = Math.round(depth) + 1; } swallow = true; say(DEEPER(p)); }, 420);
    }
  };
  const move = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    [f.x, f.y] = [e.clientX, e.clientY];
    if (Math.hypot(f.x - f.from.x, f.y - f.from.y) > 6) clearTimeout(wait);
    if (fingers.size === 2) { const now = spread(); if (apart > 0 && now > 0) closer(now / apart); apart = now; }
  };
  const release = (e: PointerEvent) => {
    clearTimeout(wait);
    fingers.delete(e.pointerId);
    if (holding) { holding = false; aim = Math.round(depth + 0.25); }
    if (pinching) swallow = true;
    if (!fingers.size) pinching = false;
  };
  const wheel = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); closer(Math.exp(-e.deltaY * 0.01)); };
  container.addEventListener('pointerdown', press);
  container.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel'] as const) container.addEventListener(type, release);
  container.addEventListener('wheel', wheel, { passive: false });

  return {
    drag(dx, dy) {
      if (pinching || holding) return;
      begin();
      yaw = Math.min(0.9, Math.max(-0.9, yaw - dx * 0.0028));
      tilt = Math.min(0.5, Math.max(-0.46, tilt + dy * 0.0026));
    },
    tap(px, py) {
      if (swallow) { swallow = false; say(DEEPER(p)); return; }
      begin();
      const again = lastTap && Math.hypot(lastTap.x - px, lastTap.y - py) < 1.5;
      lastTap = { x: px, y: py };
      if (again) { addOne(true); return; }
      settle();
      standing = digitsOf(x, p);
      const n = under(px, py);
      if (!n) { lastTap = null; say(INVITE); return; }
      if (same(n, x)) say(tellPlace(n, digitsOf(n, p), p));
      else go(n, x, tellDistance(x, n, p));
    },
    dispose() {
      clearTimeout(wait);
      container.removeEventListener('pointerdown', press);
      container.removeEventListener('pointermove', move);
      for (const type of ['pointerup', 'pointercancel'] as const) container.removeEventListener(type, release);
      container.removeEventListener('wheel', wheel);
      panel.dispose();
      slate.dispose();
      uniforms.uFigures.value.dispose();
      stage.dispose();
    },
  };
}

/** The ten figures in a row, for the shader to write numbers with */
function paintFigures() {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [960, 128];
  const ink = canvas.getContext('2d')!;
  ink.fillStyle = '#000';
  ink.fillRect(0, 0, canvas.width, canvas.height);
  ink.fillStyle = '#fff';
  ink.font = '600 124px Palatino, "Palatino Linotype", "Book Antiqua", "Times New Roman", serif';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  for (let d = 0; d < 10; d++) ink.fillText(`${d}`, 48 + 96 * d, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}
