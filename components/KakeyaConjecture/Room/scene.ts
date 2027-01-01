import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  coveredArea, crossed, directionOf, FINEST, holderOf, jointArea, PIVOT, slideBlades, SLIVERS, sliverAt,
} from '@/lib/kakeya/fan';
import { type Point } from '@/lib/kakeya/geometry';
import { DELTOID_AREA, DISC_AREA, deltoidNeedle, type Needle } from '@/lib/kakeya/needle';
import { createPanel, type Shape } from './panel';
import { FLAT_VERTEX, VIEW_FRAGMENT } from './shaders';
import { createSilk } from './silk';
import {
  ABOUT, bladesAre, CIRCLE, circleIs, covers, DELTOID, deltoidIs, END, INVITE, ONE, pairIs, tellBlade, TIMES, TURNING, TWO,
} from './words';

/** How far the silk floats over the table */
const HIGH = 0.11;
const HALF = Math.PI / 2;
/** Just inside the quarter turn that one fan holds */
const [LEAST, MOST] = [Math.PI / 4 + 0.003, (3 * Math.PI) / 4 - 0.003];
/** Blades in the fan before it is cut finer */
const FEW = 3;
/** Left alone this long, the room talks about itself, and then this often */
const PATIENCE = 24;
const PAUSE = 11;
/** The branches of a finished tree part about this high above its foot */
const NECK: Point = [0, 0.33];
/** Where the middles of the curves are, up the table. The deltoid’s own centre is nearer its flat side. */
const CENTRE = { circle: 0.45, deltoid: 0.6 };
/** The way the camera faces with the pin of the fan at the foot of the picture */
const UPRIGHT = -Math.PI;

type Curve = 'circle' | 'deltoid';
const isCurve = (shape: Shape): shape is Curve => shape === 'circle' || shape === 'deltoid';

/** The two ways to turn on the spot, at the angle of the needle’s eye from the x-axis */
const TURNS: Record<Curve, (angle: number) => Needle> = {
  circle: (a) => [[0.5 * Math.cos(a), 0.5 * Math.sin(a)], [-0.5 * Math.cos(a), -0.5 * Math.sin(a)]],
  // The module’s deltoid points right. Here it points towards the foot of the table, which is up on the screen.
  deltoid: (a) => { const [p, q] = deltoidNeedle(a + HALF); return [[p[1], -p[0]], [q[1], -q[0]]]; },
};

/** The camera’s part in the opening: when, which way it faces, how far it leans over, how close it is, and how soft the distance */
const moves = (paired: number): [time: number, round: number, lean: number, close: number, soft: number][] => [
  [0, UPRIGHT + 0.42, 0.62, 1.16, 0.5],
  [5.4, UPRIGHT + 0.06, 0.36, 1, 0],
  [11.2, UPRIGHT - 0.12, 0.40, 1, 0],
  [14.2, UPRIGHT, 0.50, 1, 0],
  [20.4, UPRIGHT + 0.22, 0.40, 1, 0],
  [23.4, UPRIGHT + 0.6, 0.90, 1.75, 0.8],
  [26.6, -1.75, 0.98, 1.6, 1],
  [30.6, paired, 0.40, 1, 0],
];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > container.clientWidth;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.5, threshold: 0.85 }, sharpness: { max: small ? 2 : 1.5, min: 0.8 }, glow: 0.1,
  });
  if (!stage) return null;
  /** The two trees stand side by side, or on a narrow screen one stands and one lies, which fills it better */
  const PAIRED = tall ? 0 : -Math.PI / 4;
  const MOVES = moves(PAIRED);
  const { renderer, scene, size } = stage;

  const [eye, right, up, ahead] = Array.from({ length: 4 }, () => new THREE.Vector3());
  const tan = new THREE.Vector2(), shift = new THREE.Vector2();
  const lamp = new THREE.Vector3();
  const camera = {
    uEye: { value: eye }, uRight: { value: right }, uUp: { value: up }, uAhead: { value: ahead }, uTan: { value: tan }, uShift: { value: shift },
    uHigh: { value: HIGH }, uLamp: { value: lamp },
  };
  const silk = createSilk(renderer, small, camera);
  const kinds = { circle: silk.prepare(TURNS.circle), deltoid: silk.prepare(TURNS.deltoid) };
  const uniforms = {
    ...camera, uSilk: { value: silk.cloth }, uDye: { value: silk.dye }, uTrace: { value: silk.trace }, uGround: { value: silk.ground },
    uPool: { value: new THREE.Vector2(0, 0.45) }, uWords: { value: new THREE.Vector2(0.2, 0.1) }, uFocus: { value: new THREE.Vector2(1, 0) },
    uNeedle: { value: new THREE.Vector4(0, 1, 0, -1) }, uLift: { value: new THREE.Vector2(0.02, 0.018) },
    uGhost: { value: new THREE.Vector4() }, uGhostly: { value: 0 }, uSwept: { value: new THREE.Vector3() }, uRim: { value: new THREE.Vector3() },
    uPins: { value: new THREE.Vector4(0, 1, ...crossed([0, 1])) }, uPinned: { value: new THREE.Vector2() },
  };
  scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: VIEW_FRAGMENT, uniforms, depthTest: false, depthWrite: false })));

  // ---- the state of the table
  let shape: Shape = calm ? 'two' : 'circle';
  let k = calm ? FINEST : FEW;
  let share = calm ? 1 : 0;
  /** Where a button is taking the slide */
  let bound: number | null = null;
  /** How far the first fan is spread, and how far the second has been brought across it */
  let open = calm ? 1 : 0;
  let twin = calm ? 1 : 0;
  /** Angle of the needle’s eye from its middle */
  let angle = calm ? 1.86 : 2.2;
  let turnedFrom = angle;
  let opening = !calm;
  let quiet = 0;
  let told = 0;
  let nextTold = PATIENCE;
  let tilt = 0, yaw = 0;
  let chosen: { from: number; each: number; second: boolean } | null = null;
  let lastTap: { x: number; y: number; turn: number } | null = null;
  let holding = 0;
  let clock = 0;
  /** Seconds since the last picture */
  let lastStep = 0;
  /** What the camera does now, and the part of the table it frames, measured across and up the screen */
  const view = { round: calm ? PAIRED : MOVES[0][1], lean: 0.4, close: 1, soft: 0 };
  let frame: { x: number; y: number; w: number; h: number } | null = null;

  const target = new Float64Array(SLIVERS);
  const shifts = slideBlades(k, share).slice();
  const rustle = new Float32Array(SLIVERS);
  const lit = new Float32Array(2 * SLIVERS);
  /** A number for every blade, so that no two are dyed quite the same */
  const own = Float32Array.from(lit, (_, i) => (Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1).map((x) => Math.abs(x));
  let area = coveredArea(shifts);
  let stale = true, wasPair = false, pictures = 0;
  let last = { place: 0, second: false };
  const middle = new THREE.Vector2(0, CENTRE.circle);
  let seen = angle;
  let rim = 0, swept = 0;
  let drawn: Curve = 'circle';

  const panel = createPanel(container, tall, {
    shape(which) {
      begin();
      say({ circle: CIRCLE, deltoid: DELTOID, one: ONE, two: TWO }[which]);
      // Pressing the fan that already lies there opens it, or slides it together again
      if (!isCurve(which)) bound = which === shape && share > 0.5 ? 0 : 1;
      if (calm && bound !== null) { share = bound; bound = null; }
      setShape(which);
    },
    cuts(n) {
      begin();
      k = n;
      // The blade that was lit is no longer a whole blade
      if (chosen) say(INVITE);
      chosen = null;
      if (isCurve(shape)) setShape('two');
    },
    slide(x) { begin(); share = x; bound = null; if (isCurve(shape)) setShape('two'); },
  });

  function setShape(which: Shape) {
    if (which === shape) return;
    shape = which;
    turnedFrom = angle;
    chosen = null;
    if (which === 'one') angle = Math.min(MOST, Math.max(LEAST, ((angle % Math.PI) + Math.PI) % Math.PI));
  }

  /** The visitor has taken over */
  function begin() {
    quiet = 0;
    nextTold = PATIENCE;
    if (!opening) return;
    opening = false;
    panel.showFigures();
    panel.showControls();
  }

  /** What the table is doing `c` seconds into the opening */
  function perform(c: number) {
    const during = (from: number, to: number) => Math.min(1, Math.max(0, (c - from) / (to - from)));
    if (c < TIMES.deltoid) {
      setShape('circle');
      angle = 2.2 + Math.PI * smooth(during(1.2, TIMES.deltoid - 0.7));
    } else if (c < TIMES.fan) {
      setShape('deltoid');
      angle = 2.2 + Math.PI + Math.PI * smooth(during(TIMES.deltoid + 0.3, TIMES.fan - 0.3));
    } else if (c < TIMES.second + 2.6) {
      setShape('one');
      angle = HALF + 0.70 * Math.cos((c - TIMES.fan - 1.9) * (c < TIMES.finer ? 0.72 : 0.62));
      if (c < TIMES.fan + 1.9) angle = HALF + 0.7;
      const cut = TIMES.finer + 1.3;
      if (c < cut) {
        k = FEW;
        share = during(TIMES.slide + 0.8, TIMES.finer - 0.9) * (1 - smooth(during(TIMES.finer, cut - 0.1)));
      } else {
        k = FINEST;
        share = during(cut + 0.1, TIMES.second + 0.2);
      }
    } else {
      setShape('two');
      angle += 0.32 * lastStep * smooth(during(TIMES.second + 3, TIMES.second + 5));
    }
    if (c > TIMES.enough) panel.showFigures();
    if (c > TIMES.over - 0.4) begin();
    const next = Math.max(1, MOVES.findIndex(([time]) => time > c));
    const [a, b] = c >= MOVES[MOVES.length - 1][0] ? [MOVES[MOVES.length - 1], MOVES[MOVES.length - 1]] : [MOVES[next - 1], MOVES[next]];
    const go = a === b ? 1 : smooth((c - a[0]) / (b[0] - a[0]));
    [view.round, view.lean, view.close, view.soft] = [1, 2, 3, 4].map((i) => a[i] + (b[i] - a[i]) * go);
  }
  /** Where a point of one of the fans lies on the table */
  const onTable = (p: Point, second: boolean): Point => (second ? crossed(p) : p);

  // ---- the view
  const place = (dt: number) => {
    const lean = Math.min(1.1, Math.max(0.05, view.lean + tilt + (calm ? 0 : 0.012 * Math.sin(clock * 0.21))));
    const round = view.round + yaw + (calm ? 0 : 0.02 * Math.sin(clock * 0.16));
    const [sin, cos] = [Math.sin(round), Math.cos(round)];
    let [l, r, b, t] = [Infinity, -Infinity, Infinity, -Infinity];
    const hold = ([x, y]: Point, spare = 0) => {
      const [across, along] = [cos * x - sin * y, sin * x + cos * y];
      l = Math.min(l, across - spare); r = Math.max(r, across + spare); b = Math.min(b, along - spare); t = Math.max(t, along + spare);
    };
    if (shape === 'circle') hold([0, CENTRE.circle], 0.555);
    // The three points of the deltoid are three quarters of a needle from its centre
    else if (shape === 'deltoid') for (const turn of [0, 1, 2]) hold([0.75 * Math.sin((turn * 2 * Math.PI) / 3), CENTRE.deltoid - 0.75 * Math.cos((turn * 2 * Math.PI) / 3)], 0.03);
    else for (let i = 0; i < SLIVERS; i += i === SLIVERS - 1 ? 1 : 7 * 73) for (const p of sliverAt(i, shifts[i])) {
      hold(p);
      if (shape === 'two') hold(crossed(p));
    }
    const want = { x: (l + r) / 2, y: (b + t) / 2, w: r - l, h: t - b };
    if (!frame || calm) frame = want;
    // Draw back quickly, so that nothing is cut off, and come closer slowly
    const ease = (now: number, then: number, out = 2.2) => now + (then - now) * (1 - Math.exp(-dt * (then > now ? out : 2.2)));
    frame = { x: ease(frame.x, want.x), y: ease(frame.y, want.y), w: ease(frame.w, want.w, 10), h: ease(frame.h, want.h, 10) };

    const top = tall ? Math.min(226, size.h * 0.27) : Math.max(172, size.h * 0.215);
    const foot = tall ? 262 : 118;
    const scale = view.close * Math.min((size.h - top - foot) / (frame.h * Math.cos(lean) * 1.06), (size.w * (tall ? 0.97 : 0.9)) / (frame.w * 1.04));
    tan.set((0.3 * size.w) / size.h, 0.3);
    const away = size.h / (0.6 * scale);
    ahead.set(sin * Math.sin(lean), cos * Math.sin(lean), -Math.cos(lean));
    right.set(cos, -sin, 0);
    up.crossVectors(right, ahead);
    // Close up, it looks at the neck, where the blades crowd together
    const near = smooth((view.close - 1) / 0.7);
    const [x, y] = [cos * frame.x + sin * frame.y, -sin * frame.x + cos * frame.y];
    eye.set(x + (NECK[0] - x) * near, y + (NECK[1] - y) * near, HIGH).addScaledVector(ahead, -away);
    // The middle of the free part of the screen
    shift.set(0, 1 - (top + (size.h - foot)) / size.h);
    uniforms.uWords.value.set((top - 20) / size.h, (foot - 20) / size.h);
    uniforms.uFocus.value.set(away, view.soft > 0.01 ? view.soft * 7 : 0);
    uniforms.uPool.value.set(x, y);
    silk.uniforms.uPixel.value = (0.6 * away) / stage.rows / Math.cos(lean);
    // The lamp hangs behind the left shoulder of whoever is looking
    const sway = calm ? 0 : 0.35 * Math.sin(clock * 0.23);
    lamp.set(x, y, 1.7).addScaledVector(right, -0.9 + sway).add(new THREE.Vector3(sin, cos, 0).multiplyScalar(0.95));
  };
  /** A place on the silk under a point of the screen */
  const under = (x: number, y: number) => {
    const [nx, ny] = [((x / size.w) * 2 - 1 - shift.x) * tan.x, (1 - (y / size.h) * 2 - shift.y) * tan.y];
    const ray = ahead.clone().addScaledVector(right, nx).addScaledVector(up, ny);
    const far = (HIGH - eye.z) / ray.z;
    return new THREE.Vector2(eye.x + ray.x * far, eye.y + ray.y * far);
  };

  /** Slivers in one blade now */
  const each = () => SLIVERS / 2 ** k;
  const light = (place: number, much: number) => {
    const g = each(), from = place - (place % g);
    for (let i = from; i < from + g; i++) lit[i] = Math.max(lit[i], much);
  };

  function step(dt: number, now: number) {
    clock = now;
    lastStep = dt;
    const soft = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    const flat = isCurve(shape);
    if (opening) perform(now);
    else if (!calm) {
      quiet += dt;
      if (quiet > nextTold) { say(ABOUT[told++ % ABOUT.length]); nextTold += PAUSE; }
      // Left alone, the needle goes on finding its way through every direction
      if (quiet > PATIENCE) chosen = null;
      if (quiet > 5 && !chosen) {
        if (shape === 'one') angle += (HALF + 0.7 * Math.cos(now * 0.27) - angle) * (1 - Math.exp(-dt * 0.8));
        else angle += dt * 0.32;
      }
      view.round += ((shape === 'two' ? PAIRED : flat ? UPRIGHT : 0) - view.round) * soft(1.6);
      view.lean += (0.4 - view.lean) * soft(1.6);
      view.close += (1 - view.close) * soft(1.6);
      view.soft -= view.soft * soft(1.6);
    } else view.round = shape === 'two' ? PAIRED : flat ? UPRIGHT : 0;
    if (bound !== null) {
      const go = dt / 3.4;
      share = bound > share ? Math.min(bound, share + go) : Math.max(bound, share - 1.6 * go);
      if (share === bound) bound = null;
    }

    // ---- the silk
    const inFan = !isCurve(shape);
    open = calm ? +inFan : Math.min(1, Math.max(0, open + (inFan ? dt / 1.9 : -dt / 0.8)));
    twin = calm ? +(shape === 'two') : Math.min(1, Math.max(0, twin + (shape === 'two' ? dt / 2.4 : -dt / 0.8)));
    slideBlades(k, share, target);
    let moving = 0;
    const held = holderOf(angle);
    const was = shifts[held.sliver];
    const glow = soft(7);
    for (let i = 0; i < SLIVERS; i++) {
      const by = (target[i] - shifts[i]) * soft(9);
      shifts[i] += by;
      moving = Math.max(moving, Math.abs(by));
      const speed = calm ? 0 : Math.min(1, Math.abs(by) / dt / 0.45);
      rustle[i] += (speed - rustle[i]) * glow;
    }
    // A needle lying on a blade goes with it
    if (inFan) {
      const [a, b] = [was, shifts[held.sliver]].map((x) => onTable([x, 0], held.second));
      middle.x += b[0] - a[0];
      middle.y += b[1] - a[1];
    }
    // The area is counted again for every picture while it changes, and once more, finely, when it has settled
    const pair = twin === 1;
    pictures++;
    if (moving > 1e-7 || pair !== wasPair) {
      if (!pair) area = coveredArea(shifts); else if (pictures % 2 || pair !== wasPair) area = jointArea(shifts, 160);
      stale = true;
    } else if (stale) { area = pair ? jointArea(shifts, 1500) : coveredArea(shifts, 480); stale = false; }
    wasPair = pair;

    const g = each();
    const fade = calm ? 1 : Math.exp(-dt * 1.5);
    for (let i = 0; i < 2 * SLIVERS; i++) lit[i] *= fade;
    if (inFan && open === 1) {
      const at = held.sliver;
      const [a, b] = at < last.place ? [at, last.place] : [last.place, at];
      const from = held.second ? SLIVERS : 0;
      // Every blade that the needle passed through since the last picture
      if (!calm && held.second === last.second && b - a < 90) for (let i = a; i <= b; i += g) light(from + i, 0.35);
      light(from + at, chosen ? 0.9 : 0.5);
      last = { place: at, second: held.second };
    }
    if (chosen) light(chosen.from + (chosen.second ? SLIVERS : 0), 0.9);

    let count = 0;
    if (open > 0) for (const second of twin > 0 ? [0, 1] : [0]) {
      let from = 0;
      for (let i = 1; i <= SLIVERS; i++) {
        const joined = i < SLIVERS && Math.abs(shifts[i] - shifts[i - 1]) < 2e-5;
        if (i % g && joined) continue;
        const at = second * SLIVERS + from;
        silk.pieces.set([from, i, shifts[from], +joined], 4 * count);
        silk.looks.set([lit[at], rustle[from], own[at], second], 4 * count);
        count++;
        from = i;
      }
    }
    const s = silk.uniforms;
    s.uOpen.value = smooth(open * 1.15 - 0.15);
    const laid = smooth(twin * 1.05);
    s.uSecond.value.set(HALF * laid, 0.22 * Math.sin(Math.PI * laid), smooth(twin * 6) * smooth(open * 5));
    silk.draw(count);
    const pinned = (1 - smooth(share * 14)) * smooth(open * 5);
    uniforms.uPinned.value.set(pinned, twin === 1 ? pinned : 0);

    // ---- the needle
    let goal: Point;
    if (isCurve(shape)) {
      const [p, q] = TURNS[shape](angle);
      goal = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + CENTRE[shape]];
    } else {
      const top = sliverAt(held.sliver, shifts[held.sliver])[2];
      goal = onTable([top[0] - 0.5 * Math.cos(held.angle), top[1] - 0.5 * Math.sin(held.angle)], held.second);
    }
    const close = soft(holding > 0 ? 24 : 11);
    seen += (angle + 2 * Math.PI * Math.round((seen - angle) / (2 * Math.PI)) - seen) * close;
    const gap = Math.hypot(goal[0] - middle.x, goal[1] - middle.y);
    middle.x += (goal[0] - middle.x) * close;
    middle.y += (goal[1] - middle.y) * close;
    holding -= dt;
    // Going from one blade to another, it is lifted
    const lift = calm || !inFan ? 0 : Math.min(0.08, 1.1 * Math.max(0, gap - 0.015));
    const ground = inFan ? HIGH + 0.03 : 0.004;
    const high = uniforms.uLift.value;
    high.y += (0.016 + lift - high.y) * soft(9);
    high.x += (ground + high.y - high.x) * soft(6);
    const [cos, sin] = [Math.cos(seen), Math.sin(seen)];
    uniforms.uNeedle.value.set(middle.x + 0.5 * cos, middle.y + 0.5 * sin, -cos, -sin);

    // ---- the curves and what has been swept
    const curve = isCurve(shape) ? shape : null;
    if (curve && curve !== drawn) {
      // The last one goes before the next one comes
      rim -= rim * soft(9);
      swept -= swept * soft(9);
      if (rim < 0.03) { drawn = curve; turnedFrom = Math.min(turnedFrom, angle); }
    } else {
      rim += ((curve ? 1 : 0) - rim) * soft(curve ? 2.5 : 1.1);
      // The wash dries slowly when the needle has gone
      swept += ((curve ? 1 : 0) - swept) * soft(curve ? 4 : 0.8);
      if (curve) {
        let [from, to] = [Math.min(turnedFrom, angle), Math.max(turnedFrom, angle)];
        if (calm) from = to - Math.PI;
        if (to - from > Math.PI) { if (angle >= to) from = to - Math.PI; else to = from + Math.PI; turnedFrom = angle === to ? from : to; }
        const base = Math.floor(from / Math.PI) * Math.PI;
        silk.sweep(kinds[curve], from - base, to - base);
        uniforms.uSwept.value.y = angle - base;
      }
    }
    uniforms.uSwept.value.x = swept;
    uniforms.uSwept.value.z = CENTRE[drawn];
    uniforms.uRim.value.set(drawn === 'circle' ? 0 : 1, rim, CENTRE[drawn]);

    // ---- where the chosen blade was
    uniforms.uGhostly.value += ((chosen && share > 0.02 ? 1 : 0) - uniforms.uGhostly.value) * soft(4);
    if (chosen) {
      const x = ((chosen.from + chosen.each / 2) * 2) / SLIVERS - 1;
      uniforms.uGhost.value.set(...onTable([x, 0], chosen.second), ...onTable([0, 1], chosen.second));
    }

    place(dt);
    if (isCurve(shape)) panel.tell(shape === 'circle' ? circleIs(DISC_AREA) : deltoidIs(DELTOID_AREA), TURNING);
    else panel.tell(covers(area), pair ? pairIs(2 ** k) : bladesAre(2 ** k, area));
    panel.set(k, share);
    panel.mark(shape);
  }

  if (calm) { opening = false; panel.showFigures(); panel.showControls(); }
  stage.run(step, () => { silk.size(Math.round(size.w * (stage.rows / size.h)), Math.round(stage.rows)); place(1); });

  const turn = (by: number) => {
    if (chosen) say(INVITE);
    chosen = null;
    angle += by;
    if (shape !== 'one') return;
    if (angle < LEAST || angle > MOST) say(END);
    angle = Math.min(MOST, Math.max(LEAST, angle));
  };
  /** Whether this press began on the needle */
  let grip: boolean | null = null;
  let gripAt = 0;

  return {
    drag(dx, dy, at) {
      begin();
      if (!at) {
        if (dx) turn(Math.sign(dx) * -0.045);
        if (dy) tilt = Math.min(0.4, Math.max(-0.35, tilt + dy * 0.0022));
        return;
      }
      const stamp = performance.now();
      const [p, q] = [under(at.x - dx, at.y - dy), under(at.x, at.y)];
      // A pause this long means the finger was lifted
      if (stamp - gripAt > 400) grip = null;
      gripAt = stamp;
      if (grip === null) {
        const n = uniforms.uNeedle.value;
        const along = Math.min(1, Math.max(0, (p.x - n.x) * n.z + (p.y - n.y) * n.w));
        grip = Math.hypot(p.x - n.x - along * n.z, p.y - n.y - along * n.w) < (small ? 0.14 : 0.09);
      }
      if (grip) {
        // All the needles of an open fan meet at its pin, and those of a tree nearly meet at its neck
        const { second } = holderOf(angle);
        const centre: Point = isCurve(shape) ? [0, CENTRE[shape]] : onTable([0, 1 + (NECK[1] - 1) * smooth(share)], shape === 'two' && second);
        const [ax, ay, bx, by] = [p.x - centre[0], p.y - centre[1], q.x - centre[0], q.y - centre[1]];
        // Near that point the smallest movement would spin it
        const round = (ax * by - ay * bx) / Math.max(0.05, Math.hypot(ax, ay) * Math.hypot(bx, by));
        holding = 0.25;
        turn(Math.min(0.3, Math.max(-0.3, round)));
      } else {
        yaw = Math.min(0.6, Math.max(-0.6, yaw - dx * 0.0014));
        tilt = Math.min(0.4, Math.max(-0.35, tilt + dy * 0.0012));
      }
    },
    tap(x, y) {
      begin();
      grip = null;
      if (isCurve(shape)) { say(shape === 'circle' ? CIRCLE : DELTOID); return; }
      const p = under(x, y);
      const g = each();
      const found: { from: number; second: boolean; off: number }[] = [];
      for (const second of shape === 'two' ? [true, false] : [false]) {
        // The same place on the fan before it was turned
        const [u, v] = second ? [p.y - PIVOT[1] + PIVOT[0], PIVOT[0] + PIVOT[1] - p.x] : [p.x, p.y];
        const height = Math.min(0.98, Math.max(0.02, v));
        for (let from = 0; from < SLIVERS; from += g) {
          const [a, , top] = sliverAt(from, shifts[from]);
          const wide = ((2 * g) / SLIVERS) * (1 - height);
          const off = Math.abs(u - (a[0] * (1 - height) + top[0] * height + wide / 2));
          found.push({ from, second, off: Math.max(0, off - wide / 2) + Math.abs(v - height) + 1e-3 * off });
        }
      }
      found.sort((a, b) => a.off - b.off);
      // Tapping the same place again goes on to the next blade there
      const again = lastTap && Math.hypot(lastTap.x - x, lastTap.y - y) < 14;
      lastTap = { x, y, turn: again ? lastTap!.turn + 1 : 0 };
      const here = found.filter((f) => f.off < found[0].off + 0.012);
      const { from, second } = here[lastTap.turn % here.length];
      chosen = { from, each: g, second };
      // The middle of the blade
      const line = (g === 1 ? directionOf(from) : Math.atan2(1, 1 - ((from + g / 2) * 2) / SLIVERS)) + (second ? HALF : 0);
      // The nearer of the two ways round
      angle = line + Math.PI * Math.round((angle - line) / Math.PI);
      const facing = shape === 'two' ? PAIRED : 0;
      const degrees = THREE.MathUtils.euclideanModulo(line - (HALF - facing) + HALF, Math.PI) - HALF;
      say(tellBlade(from / g + 1, 2 ** k, shape === 'two' ? second : null, THREE.MathUtils.radToDeg(degrees), share > 0.02));
    },
    dispose() {
      panel.dispose();
      silk.dispose();
      stage.dispose();
    },
  };
}
