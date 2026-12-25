type XY = readonly [number, number];

/**
 * The parts of a path that lie in a square box. A dashed line to a point a billion pixels away asks the
 * graphics card for a hundred million dashes and freezes the page, so paths are cut before they are inked.
 */
export function clipPath(points: readonly XY[], lo: number, hi: number): [number, number][][] {
  const out: [number, number][][] = [];
  let run: [number, number][] = [];
  const flush = () => {
    if (run.length > 1) out.push(run);
    run = [];
  };
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    if (![...a, ...b].every(Number.isFinite)) {
      flush();
      continue;
    }
    let [from, to] = [0, 1];
    for (const k of [0, 1]) {
      const d = b[k] - a[k];
      if (d === 0) {
        if (a[k] < lo || a[k] > hi) to = -1;
        continue;
      }
      const [s, t] = [(lo - a[k]) / d, (hi - a[k]) / d];
      from = Math.max(from, Math.min(s, t));
      to = Math.min(to, Math.max(s, t));
    }
    if (from > to) {
      flush();
      continue;
    }
    const at = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (from > 0) flush();
    if (!run.length) run.push(from > 0 ? at(from) : [a[0], a[1]]);
    run.push(to < 1 ? at(to) : [b[0], b[1]]);
    if (to < 1) flush();
  }
  flush();
  return out;
}
