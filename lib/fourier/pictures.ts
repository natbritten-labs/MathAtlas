/**
 * Pictures drawn with one line, for circles to draw. Each is a list of places the line goes
 * through, joined by a smooth curve. They were drawn for MathAtlas.
 */
import type { Pt } from './epicycles';

interface Picture {
  name: string;
  /** It ends where it began */
  line: Pt[];
}

const between = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

/** Round the line off, as a hand would: the average place over a short stretch either side */
function soften(line: Pt[], closed: boolean, reach = 2.2, step = 0.35): Pt[] {
  const even: Pt[] = [];
  let left = 0;
  for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
    const [a, b] = [line[i], line[(i + 1) % line.length]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < long; left += step) even.push(between(a, b, left / long));
    left -= long;
  }
  const n = even.length;
  const wide = Math.round((2 * reach) / step);
  return even.map((_, i): Pt => {
    // An open line keeps its two ends
    const far = closed ? wide : Math.min(wide, i, n - 1 - i);
    let [x, y, all] = [0, 0, 0];
    for (let k = -far; k <= far; k++) {
      const [px, py] = even[(i + k + n) % n];
      const w = Math.exp(-0.5 * ((k * step) / reach) ** 2);
      x += px * w;
      y += py * w;
      all += w;
    }
    return [x / all, y / all];
  });
}

/** A smooth curve through the points (centripetal Catmull–Rom, which never loops between close points) */
function smoothThrough(points: readonly Pt[], closed: boolean, steps = 14): Pt[] {
  const n = points.length;
  const at = (i: number): Pt => {
    if (closed) return points[(i + n) % n];
    if (i < 0) return [2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1]];
    if (i >= n) return [2 * points[n - 1][0] - points[n - 2][0], 2 * points[n - 1][1] - points[n - 2][1]];
    return points[i];
  };
  const out: Pt[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const gap = (p: Pt, q: Pt) => Math.max(1e-6, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])));
    const [t1, t2, t3] = [gap(a, b), gap(a, b) + gap(b, c), gap(a, b) + gap(b, c) + gap(c, d)];
    for (let s = 0; s < steps; s++) {
      const t = t1 + ((t2 - t1) * s) / steps;
      const mix = (p: Pt, q: Pt, from: number, to: number): Pt => {
        const f = (t - from) / (to - from);
        return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      };
      const [ab, bc, cd] = [mix(a, b, 0, t1), mix(b, c, t1, t2), mix(c, d, t2, t3)];
      out.push(mix(mix(ab, bc, 0, t2), mix(bc, cd, t1, t3), t1, t2));
    }
  }
  if (!closed) out.push(points[n - 1]);
  return soften(out, closed);
}

/**
 * The hind edge of a wing. Between each tip and the next, the line runs up into the wing to `roots`
 * and comes back the same way, so that a single fine line parts two feathers. `bow` bends those lines.
 */
function feathers(tips: Pt[], roots: Pt[], bow: number, depth = 0.93): Pt[] {
  const out: Pt[] = [tips[0]];
  roots.forEach((root, i) => {
    const edge = between(root, between(tips[i], tips[i + 1], 0.55), depth);
    const parting = [0, 0.25, 0.5, 0.75, 1].map((f): Pt => {
      const [x, y] = between(edge, root, f);
      const bend = bow * 4 * f * (1 - f);
      return [x + (edge[1] - root[1]) * bend, y - (edge[0] - root[0]) * bend];
    });
    // A point given twice makes a corner
    out.push(edge, ...parting, ...parting.slice(0, -1).reverse(), edge);
    // Round the next tip to where the parting after it begins
    const last = i === roots.length - 1;
    const after = last ? tips[i + 1] : between(roots[i + 1], between(tips[i + 1], tips[i + 2], 0.55), depth);
    if (last) out.push(after);
    else out.push(...[0.16, 0.34, 0.5, 0.66, 0.84].map((f): Pt => {
      const [x, y] = between(edge, after, f);
      const [mx, my] = between(edge, after, 0.5);
      const swell = Math.pow(4 * f * (1 - f), 0.6);
      return [x + (tips[i + 1][0] - mx) * swell, y + (tips[i + 1][1] - my) * swell];
    }));
  });
  return out;
}

const HUMMINGBIRD: Pt[] = [
  // the bill, the crown and the nape
  [132, 57], [114, 56.5], [94, 54.5], [78, 53], [70, 55.5], [62, 61.5], [51, 64], [40, 61], [32, 53], [27, 45],
  // the far wing
  [27, 60], [33, 82], [41, 106],
  ...feathers([[46, 134], [31, 125], [19, 111], [10, 94], [5, 76]], [[25, 82], [18, 73], [13, 64], [10, 56]], 0.05),
  [10, 50], [12, 42],
  // the near wing
  [2, 54], [-18, 73], [-48, 90], [-82, 99],
  ...feathers(
    [[-116, 102], [-111, 84], [-102, 66.5], [-90, 50], [-75, 35.5], [-58, 24], [-40, 16]],
    [[-40, 76], [-32, 65], [-25, 54], [-19, 43.5], [-14, 34], [-10, 26]], 0.07,
  ),
  [-24, 11], [-12, 7],
  // down the back to the tail
  [-19, -8], [-28, -24], [-40, -42],
  ...feathers([[-60, -70], [-49, -78], [-37, -82], [-25, -82]], [[-33, -44], [-28, -45], [-23, -45]], 0.02),
  [-21, -61], [-15, -45],
  // up the belly, the breast and the throat
  [-2, -36], [14, -26], [28, -12], [37, 4], [42, 20], [48, 33], [57, 42.5], [67, 47],
  // a small ring for the eye, and out along the bill
  [69, 52], [66, 57], [60, 58], [56, 54], [58, 49.5], [64, 48.5], [76, 50.2], [94, 52.8], [114, 55.6],
];

/** A leaf: out along its middle and back, and then round its edge. `wide` swells the two sides. */
function leaf(foot: Pt, tip: Pt, curl: number, wide: number): Pt[] {
  const [dx, dy] = [tip[0] - foot[0], tip[1] - foot[1]];
  const place = (f: number, out: number): Pt => {
    const side = curl * 4 * f * (1 - f) + out;
    return [foot[0] + dx * f - dy * side, foot[1] + dy * f + dx * side];
  };
  const steps = [0.06, 0.14, 0.23, 0.32, 0.41, 0.5, 0.59, 0.68, 0.77, 0.86, 0.94];
  const edge = (f: number) => wide * Math.pow(Math.sin(Math.PI * Math.pow(f, 0.85)), 0.9);
  const middle = [0.2, 0.4, 0.6, 0.78].map((f) => place(f, 0));
  return [
    foot, foot, ...middle, ...middle.slice(0, -1).reverse(), foot, foot,
    ...steps.map((f) => place(f, edge(f))), tip, tip, ...steps.slice().reverse().map((f) => place(f, -edge(f))), foot, foot,
  ];
}

/** Rings of petals about a middle, each ring smaller and set between the petals of the last, ending in a curl */
function petals(middle: Pt, from: number): Pt[] {
  const out: Pt[] = [];
  let turn = from;
  const put = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    out.push([middle[0] + r * Math.cos(a), middle[1] + r * Math.sin(a)]);
  };
  // [how many petals, their size, how far round each one goes]
  for (const [many, size, wide] of [[5, 64, 74], [5, 49, 77], [4, 35, 98], [3, 22.5, 124]]) {
    for (let i = 0; i < many; i++) {
      // Out of the fold, over a lip that is fullest past its middle, and into the next fold, where the line turns a corner
      put(turn, size * 0.76);
      for (const u of [0, 0.03, 0.08, 0.15, 0.23, 0.32, 0.41, 0.5, 0.59, 0.68, 0.77, 0.85, 0.92, 0.97]) put(turn + wide * u, size * (0.76 + 0.27 * Math.pow(Math.sin(Math.PI * u), 0.55) + 0.05 * u));
      turn += wide;
    }
    turn += 8;
  }
  for (let i = 0; i <= 11; i++) put(turn + i * 44, 14.5 * (1 - i / 13));
  return out;
}

// From the foot of the stem up to the flower, and round into the middle of it
const ROSE: Pt[] = [
  [-136, -62], [-112, -56], [-90, -44],
  ...leaf([-70, -28], [-104, 40], 0.1, 0.25),
  [-52, -14], [-34, -4],
  ...leaf([-20, 2], [38, -56], -0.1, 0.25),
  [-4, 9],
  ...petals([62, 40], 205),
];

// One half of a butterfly, from its head to its tail, and then the same back up the other side
const BUTTERFLY: Pt[] = (() => {
  const feeler: Pt[] = [[3, 36], [9, 52], [19, 68], [32, 80], [42, 84], [47, 80], [44, 75.5]];
  const half: Pt[] = [
    ...feeler, ...feeler.slice(1, -1).reverse(), [4, 34],
    [6, 25], [18, 40], [42, 61], [74, 77], [104, 85],
    ...feathers([[124, 82], [122, 64], [114, 47], [105, 31], [95, 16]], [[42, 46], [38, 38], [34, 30], [30, 22]], -0.05, 0.95),
    [72, 9], [40, 8], [12, 8],
    [34, 3], [60, -2],
    ...feathers([[80, -9], [83, -26], [76, -43], [64, -58]], [[36, -8], [33, -16], [28, -23]], -0.04, 0.95),
    // its tail
    [60, -66], [58, -76], [57, -86], [54, -93], [50, -93], [47, -86], [45.5, -76], [42, -66], [35, -56], [26, -45], [18, -33], [11, -21], [6, -10], [4.5, -22], [3, -38],
  ];
  return [[0, 34], ...half, [0, -50], ...half.slice().reverse().map(([x, y]): Pt => [-x, y])];
})();

/** At an even pace, because the middle of this line needs as much care as its ends */
const thereAndBack = (line: Pt[]) => [...line, ...line.slice(1, -1).reverse()];

export const PICTURES: Picture[] = [
  { name: 'hummingbird', line: smoothThrough(HUMMINGBIRD, true) },
  { name: 'rose', line: thereAndBack(smoothThrough(ROSE, false)) },
  { name: 'butterfly', line: smoothThrough(BUTTERFLY, true) },
];
