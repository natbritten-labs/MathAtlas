import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { CIRCUMRADIUS, FACE_AXES, INRADIUS, leftTurn, lift, nearestCell, palaceCells, ringOf, thirteen, throughCells, times } from '@/lib/polytopes/palace';
import { carry } from '@/lib/polytopes/four';
import { apply, dist, dot, identity, multiply, scale, straighten, sub, turnPlane, unit, type Matrix, type Vec } from '@/lib/polytopes/vec';
import { PALACE_FRAGMENT } from './shaders';

/** When things happen in the opening, in seconds */
const ARRIVE = 8;
const LEAN = 14.5;
const CLOSED = 19.5;
const GROW = 21;
const FULL = 29;
/** Where the eye goes: seconds, how far from the middle */
const WAY: [number, number][] = [[0, 0.84], [6, 0.74], [9.5, 1.65], [19, 1.45], [24, 1.75], [31, 1.55]];
/** Where the red ring points as it runs through the middle: slantwise towards the eye, so that its cells come up on one side */
const LINE = unit([0.86, -0.12, 0.5]);
/** How far along its rings the shape stands when the opening is left out: no strut runs across the middle */
const OPEN_VIEW = 0.24;
/** What each tap tells, and which lights it needs: the ring linked with the chosen one, and a ripple through the shells */
const FACTS: { line: string; linked: number; ripple: boolean }[] = [
  { line: 'Go straight on from this cell, always out through the opposite face. After ten cells you are back where you began.', linked: 0.25, ripple: false },
  { line: 'Counted outwards from this cell, the shells hold 1, 12, 20, 12, 30, 12, 20, 12 and 1 cells. That makes 120.', linked: 0.25, ripple: true },
  { line: 'The blue ring never touches the red one, but they are linked like a chain. All 120 cells fall into twelve such rings.', linked: 1, ripple: false },
  { line: 'Three films meet along every edge, at 120° to one another, and four edges meet at every corner. Real soap foam does the same.', linked: 0.25, ripple: false },
];
/** Without motion the ripple rests on the walls round the first twelve neighbours */
const STILL_RIPPLE = 0.63;
const HINT = 'Drag to turn it in four dimensions. Tap a cell to see where it belongs.';

const transpose = (m: Matrix): number[][] => m[0].map((_, i) => m.map((row) => row[i]));
const vec4 = (v: Vec) => new THREE.Vector4(v[0], v[1], v[2], v[3]);
const write = (into: THREE.Matrix4, m: Matrix) => into.set(...(m.flat() as Parameters<THREE.Matrix4['set']>));

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.4, threshold: 0.7 }, sharpness: { max: 1.5, min: 0.6 }, glow: 0.35,
  });
  if (!stage) return null;
  const cells = palaceCells();
  const seed = nearestCell([0, 0, 0, 1]);
  const axis = FACE_AXES[0];
  const uniforms = {
    uAspect: { value: 1 }, uTan: { value: 0.5 }, uShift: { value: 0.16 }, uPixel: { value: 0.001 }, uShow: { value: 0 }, uClock: { value: 0 },
    uEye: { value: new THREE.Vector3() }, uLook: { value: new THREE.Matrix3() },
    uFace: { value: FACE_AXES.map((v) => new THREE.Vector3(v[0], v[1], v[2])) },
    uReach: { value: new THREE.Vector2() }, uCorner: { value: new THREE.Vector2() }, uMeet: { value: 0.5 }, uSize: { value: 1 },
    uLoose: { value: !calm }, uCell: { value: Array.from({ length: 13 }, () => new THREE.Matrix4()) }, uHere: { value: new Array<number>(13).fill(0) }, uGap: { value: 1 },
    uTurn: { value: new THREE.Matrix4() }, uStart: { value: new THREE.Vector4() }, uSeed: { value: vec4(cells[seed]) }, uGrown: { value: new THREE.Vector2(9, 9) },
    uRingA: { value: vec4(cells[seed]) }, uRingB: { value: vec4([...axis, 0]) }, uLit: { value: vec4(cells[seed]) },
    uGlow: { value: new THREE.Vector3(0, 0, 0) }, uChosen: { value: 0 }, uWave: { value: 0 },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: PALACE_FRAGMENT, uniforms, depthTest: false, depthWrite: false })));

  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(30rem,84vw) 9rem at 50% max(8.3rem,calc(7.5svh + 4rem)),rgb(4 5 12/.8),rgb(4 5 12/.74) 40%,rgb(4 5 12/.5) 64%,rgb(4 5 12/.2) 84%,transparent)';
  container.appendChild(shade);

  // ---- where the eye is, and how the shape is turned
  /** Turns by hand, and slowly by itself: from the shape's own directions to the room's */
  let hand: number[][] = carry([...axis, 0], [...LINE, 0]);
  let flow = calm ? OPEN_VIEW : 0;
  let turned: number[][] = identity(4);
  const drift = { x: 0, y: 0 };
  const speed = calm ? 0 : 1;
  const eye = [0, 0, 1];
  const aim = { right: [1, 0, 0], up: [0, 1, 0], ahead: [0, 0, -1] };
  const place = (far: number, clock: number) => {
    const [a, b] = calm ? [0.35, 0.2] : [0.35 + 0.12 * Math.sin(clock * 0.07), 0.2 + 0.07 * Math.sin(clock * 0.11)];
    [eye[0], eye[1], eye[2]] = [far * Math.sin(a) * Math.cos(b), far * Math.sin(b), far * Math.cos(a) * Math.cos(b)];
    aim.ahead = [-Math.sin(a) * Math.cos(b), -Math.sin(b), -Math.cos(a) * Math.cos(b)];
    aim.right = [Math.cos(a), 0, -Math.sin(a)];
    aim.up = [-Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)];
    const [r, u, h] = [aim.right, aim.up, aim.ahead];
    uniforms.uLook.value.set(r[0], u[0], h[0], r[1], u[1], h[1], r[2], u[2], h[2]);
  };
  const along = (x: number, y: number): number[] => {
    const [sx, sy] = [((2 * x) / stage.size.w - 1) * uniforms.uAspect.value * uniforms.uTan.value, (1 - (2 * y) / stage.size.h + uniforms.uShift.value) * uniforms.uTan.value];
    return unit([0, 1, 2].map((i) => sx * aim.right[i] + sy * aim.up[i] + aim.ahead[i]));
  };
  const way = (clock: number) => {
    const i = WAY.findIndex(([at]) => at > clock);
    if (i < 0) return WAY[WAY.length - 1][1];
    const [[t0, a], [t1, b]] = [WAY[i - 1], WAY[i]];
    return a + (b - a) * smooth((clock - t0) / (t1 - t0));
  };

  let clock = 0;
  let skipped = calm;
  let taps = 0;
  let hint = 0;
  /** The cell chosen by tapping. The old ring goes dark first, and the new one lights up from the chosen cell. */
  let chosen: { cell: number; axis: number; fact: number; at: number; shown: boolean } | null = null;

  /** How a cell looks from the eye: where its middle is in the room, and its size next to its distance */
  const look = (cell: number) => {
    const p = apply(turned, cells[cell]);
    const at = p.slice(0, 3).map((v) => v / Math.max(1e-3, 1 + p[3]));
    const from = sub(at, eye);
    const ahead = dot(from, aim.ahead);
    const inView = ahead > 0 && Math.abs(dot(from, aim.up) / ahead / uniforms.uTan.value - uniforms.uShift.value) < 0.8 && Math.abs(dot(from, aim.right)) < 0.9 * uniforms.uTan.value * uniforms.uAspect.value * ahead;
    return { inView, size: (0.17 * (1 + dot(at, at))) / dist(at, eye) };
  };
  /** The first cell under the finger that is seen whole, and the ring through it that shows best, with the ring linked to it if that is lit too */
  const pick = (x: number, y: number, both: boolean) => {
    const under = throughCells(eye, along(x, y), transpose(turned)).slice(1).map(({ cell }) => ({ cell, ...look(cell) }));
    const { cell } = under.find((c) => c.inView && c.size < 0.36) ?? under.reduce((a, b) => (b.size < a.size ? b : a));
    const seen = cells.map((_, i) => look(i).inView);
    const shows = FACE_AXES.map((_, i) => {
      const ring = ringOf(cell, i);
      const red = ring.filter((c) => seen[c]).length;
      // The linked ring lies at right angles to two neighbours on this one, and so to all of it
      const blue = cells.filter((c, k) => seen[k] && Math.abs(dot(c, cells[ring[0]])) < 1e-6 && Math.abs(dot(c, cells[ring[1]])) < 1e-6).length;
      return both ? Math.min(red, blue) + 0.01 * red : red;
    });
    return { cell, axis: shows.indexOf(Math.max(...shows)) };
  };

  stage.run((dt, time) => {
    clock = time;
    const t = skipped ? 1e3 : Math.max(0, time);
    const lean = smooth((t - LEAN) / (CLOSED - LEAN));
    const loose = t < GROW;
    // Too small an angle would drown in rounding; this one leaves the gaps within a fiftieth of a degree
    const r = loose ? Math.max(0.012, INRADIUS * lean) : INRADIUS;
    const size = Math.tan(r / 2) / Math.tan(INRADIUS / 2);
    const corner = Math.atan((Math.tan(r) * Math.tan(CIRCUMRADIUS)) / Math.tan(INRADIUS));
    uniforms.uReach.value.set(Math.cos(r), Math.sin(r));
    uniforms.uCorner.value.set(Math.cos(corner), Math.sin(corner));
    uniforms.uMeet.value = Math.cos(r) ** 2 / Math.sqrt(5) + Math.sin(r) ** 2;
    uniforms.uSize.value = size;
    uniforms.uLoose.value = loose;
    uniforms.uGap.value = 1 - lean;
    uniforms.uShow.value = calm ? 1 : smooth(time / 2);
    uniforms.uClock.value = calm ? 0 : time;

    // By itself it turns along its own rings: every point travels at the same speed
    flow += dt * speed * 0.085 * smooth((t - FULL + 4) / 7);
    hand = straighten(multiply(turnPlane(4, 0, 3, drift.x * dt), multiply(turnPlane(4, 1, 3, drift.y * dt), hand)));
    drift.x *= Math.exp(-dt * 2.2);
    drift.y *= Math.exp(-dt * 2.2);
    const spin = loose || t < FULL ? turnPlane(4, 0, 2, 0.1 * (t - GROW)) : identity(4);
    turned = multiply(hand, leftTurn([...scale(axis, Math.sin(flow)), Math.cos(flow)]));
    if (!skipped) turned = multiply(spin, turned);
    write(uniforms.uTurn.value, turned);

    const far = way(t) * (stage.size.w < stage.size.h ? 1.12 : 1) * size;
    place(far, time);
    uniforms.uEye.value.set(eye[0], eye[1], eye[2]);
    if (loose) {
      const away = (k: number) => 1.5 * r * (1 - smooth((t - ARRIVE - 0.28 * k) / 2.6));
      thirteen(r, away).forEach((m, i) => {
        write(uniforms.uCell.value[i], multiply(turned, transpose(m)));
        uniforms.uHere.value[i] = i ? smooth((t - ARRIVE - 0.28 * (i - 1)) / 1.6) : 1;
      });
    }
    const back = transpose(turned);
    const start = cells[nearestCell(apply(back, lift(eye)))];
    uniforms.uStart.value.set(start[0], start[1], start[2], start[3]);
    const grown = 0.55 + (3.6 - 0.55) * ((t - GROW) / (FULL - GROW));
    uniforms.uGrown.value.set(grown, grown - 0.12);

    // ---- the lit rings
    const glow = uniforms.uGlow.value;
    if (chosen) {
      const s = time - chosen.at;
      if (!chosen.shown && (calm || s > 0)) {
        chosen.shown = true;
        const c = cells[chosen.cell];
        uniforms.uLit.value.copy(vec4(c));
        uniforms.uRingA.value.copy(vec4(c));
        uniforms.uRingB.value.copy(vec4(times(c, [...FACE_AXES[chosen.axis], 0])));
        uniforms.uChosen.value = 0;
      }
      const { linked, ripple } = FACTS[chosen.fact];
      if (calm) {
        glow.set(9, 1, linked);
        uniforms.uChosen.value = 1;
      } else if (!chosen.shown) {
        glow.y *= Math.exp(-dt * 9);
        glow.z *= Math.exp(-dt * 9);
        uniforms.uChosen.value *= Math.exp(-dt * 9);
      } else {
        glow.set(s * 1.7, smooth(s / 2.5), linked * smooth((s - 1) / 3));
        uniforms.uChosen.value = smooth(s / 0.5) * (0.4 + 0.6 * Math.exp(-s / 2.5));
      }
      uniforms.uWave.value = !ripple || !chosen.shown ? 0 : calm ? STILL_RIPPLE : s < 7.5 ? 0.15 + 0.5 * s : 0;
    } else {
      const on = smooth((t - FULL) / 5);
      glow.set(9 * on, on, on);
      uniforms.uChosen.value = 0;
    }
    if (hint && time > hint) { hint = 0; say(HINT); }
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    uniforms.uTan.value = aspect < 1 ? 0.72 : 0.6;
    uniforms.uPixel.value = (2 * uniforms.uTan.value) / stage.rows;
  });

  return {
    drag(dx, dy) {
      const k = 1.5 / stage.size.h;
      // While it is still being built, only an ordinary turn, which leaves the first cell in the middle
      if (!skipped && clock < FULL) {
        hand = multiply(turnPlane(4, 0, 2, -dx * k), multiply(turnPlane(4, 1, 2, -dy * k), hand));
        return;
      }
      hand = straighten(multiply(turnPlane(4, 0, 3, -dx * k), multiply(turnPlane(4, 1, 3, dy * k), hand)));
      if (!calm) { drift.x = -dx * k * 9; drift.y = dy * k * 9; }
    },
    tap(x, y) {
      if (!skipped && clock < FULL) flow = OPEN_VIEW;
      skipped = true;
      const fact = taps++ % FACTS.length;
      chosen = { ...pick(x, y, FACTS[fact].linked === 1), fact, at: calm ? clock : clock + 0.35, shown: false };
      say(FACTS[chosen.fact].line);
      hint = clock + 14;
    },
    dispose() {
      shade.remove();
      stage.dispose();
    },
  };
}
