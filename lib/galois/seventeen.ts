/** Drawing a regular 17-gon with ruler and compasses, by the method of Herbert Richmond (1893), and what a circle and a line give. */
type P2 = readonly [number, number];
export type Mark =
  | { kind: 'point'; at: P2; name: string }
  | { kind: 'line'; a: P2; b: P2; faint?: boolean }
  | { kind: 'circle'; o: P2; r: number; faint?: boolean }
  | { kind: 'arc'; o: P2; r: number; from: number; to: number; faint?: boolean };
export interface Act { say: string; marks: Mark[]; roots?: number }
const angle = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const go = (a: P2, dir: number, r: number): P2 => [a[0] + r * Math.cos(dir), a[1] + r * Math.sin(dir)];
/** Where the line from a in a direction meets the horizontal axis. */
const onAxis = (a: P2, dir: number): P2 => [a[0] - (a[1] * Math.cos(dir)) / Math.sin(dir), 0];
/** Arcs that halve an angle at o between two directions. */
function halve(o: P2, u: number, v: number, r: number): Mark[] {
  const [a, b] = [go(o, u, r), go(o, v, r)];
  const w = (u + v) / 2;
  const reach = 0.75 * r + 0.02;
  const about = (c: P2): Mark => { const t = go(o, w, r * Math.cos((v - u) / 2) + Math.sqrt(Math.max(0, reach ** 2 - (r * Math.sin((v - u) / 2)) ** 2))); const d = angle(c, t); return { kind: 'arc', o: c, r: reach, from: d - 0.35, to: d + 0.35, faint: true }; };
  return [{ kind: 'arc', o, r, from: Math.min(u, v) - 0.1, to: Math.max(u, v) + 0.1, faint: true }, about(a), about(b)];
}
export interface Drawing { acts: Act[]; third: P2; fifth: P2 }
export function drawSeventeen(): Drawing {
  const O: P2 = [0, 0];
  const A: P2 = [1, 0];
  const B: P2 = [0, 1];
  const J: P2 = [0, 0.25];
  const down = -Math.PI / 2;
  const toA = angle(J, A);
  const half = (down + toA) / 2;
  const quarter = (down + half) / 2;
  const E = onAxis(J, quarter);
  const right = quarter - Math.PI / 2;
  const F = onAxis(J, quarter - Math.PI / 4);
  const M: P2 = [(A[0] + F[0]) / 2, 0];
  const s = A[0] - M[0];
  const K: P2 = [0, Math.sqrt(s * s - M[0] * M[0])];
  const e = Math.hypot(K[0] - E[0], K[1] - E[1]);
  const N3: P2 = [E[0] + e, 0];
  const N5: P2 = [E[0] - e, 0];
  const up = (n: P2): P2 => [n[0], Math.sqrt(1 - n[0] * n[0])];
  const [P3, P5] = [up(N3), up(N5)];
  const step = angle(O, P5) - angle(O, P3);
  // From corner 3 to corner 5 is two sides; halving gives corner 4, and that gap walks round.
  const corners = Array.from({ length: 17 }, (_, k) => go(O, (step / 2) * k, 1));
  const acts: Act[] = [
    { say: 'Draw a circle with a level line through its middle O. It meets the circle at A, the first corner.', marks: [{ kind: 'circle', o: O, r: 1 }, { kind: 'line', a: [-1.25, 0], b: [1.25, 0], faint: true }, { kind: 'point', at: O, name: 'O' }, { kind: 'point', at: A, name: 'A' }] },
    { say: 'Raise the upright through O. It meets the circle at B.', marks: [{ kind: 'arc', o: [-1, 0], r: 1.35, from: 0.55, to: 0.95, faint: true }, { kind: 'arc', o: A, r: 1.35, from: Math.PI - 0.95, to: Math.PI - 0.55, faint: true }, { kind: 'line', a: [0, -1.25], b: [0, 1.25], faint: true }, { kind: 'point', at: B, name: 'B' }] },
    { say: 'Halve OB, and halve it again, for the point J with OJ a quarter of OB. Join J to A. By Pythagoras JA is √17 quarters long: here is the first square root.', roots: 1, marks: [{ kind: 'line', a: J, b: A }, { kind: 'point', at: J, name: 'J' }] },
    { say: 'Halve the angle OJA.', marks: [...halve(J, down, toA, 0.2), { kind: 'line', a: J, b: onAxis(J, half), faint: true }] },
    { say: 'Halve the lower half again. The new line meets OA at E, and the angle OJE is a quarter of OJA.', roots: 2, marks: [...halve(J, down, half, 0.2), { kind: 'line', a: J, b: E }, { kind: 'point', at: E, name: 'E' }] },
    { say: 'On the other side of JE mark an angle of 45°: a right angle, halved. Its line meets the axis at F.', marks: [{ kind: 'line', a: J, b: go(J, right, 0.42), faint: true }, ...halve(J, right, quarter, 0.13), { kind: 'line', a: J, b: F }, { kind: 'point', at: F, name: 'F' }] },
    { say: 'Draw the circle that has FA as a diameter. It crosses the upright at K.', roots: 3, marks: [{ kind: 'point', at: M, name: 'M' }, { kind: 'circle', o: M, r: s }, { kind: 'point', at: K, name: 'K' }] },
    { say: 'Draw the circle about E through K. It meets the axis at two points, N and N′.', roots: 4, marks: [{ kind: 'circle', o: E, r: e }, { kind: 'point', at: N3, name: 'N' }, { kind: 'point', at: N5, name: 'N′' }] },
    { say: 'Raise uprights at N and N′. They meet the big circle at corners 3 and 5 of the 17-gon.', marks: [{ kind: 'line', a: N3, b: P3 }, { kind: 'line', a: N5, b: P5 }, { kind: 'point', at: P3, name: 'P_{3}' }, { kind: 'point', at: P5, name: 'P_{5}' }] },
    { say: 'Halve the arc from corner 3 to corner 5 to get corner 4. Two neighbours are known, so the compasses can walk that step all the way round.', marks: [...corners.map((c, k): Mark => ({ kind: 'line', a: c, b: corners[(k + 1) % 17] })), ...corners.flatMap((c, k): Mark[] => (k && k !== 3 && k !== 5 ? [{ kind: 'point', at: c, name: '' }] : []))] },
  ];
  return { acts, third: P3, fifth: P5 };
}
