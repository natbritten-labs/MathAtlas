/**
 * Jared Diamond's continental axes (Guns, Germs, and Steel, 1997): crops and
 * animals domesticated in one place spread easily to places at the same
 * latitude, which share day lengths, seasons and climate, and slowly across
 * latitudes. Here an innovation spreads across a grid of cells: crossing from
 * one cell to a neighbour takes longer the bigger the change in latitude,
 * and the time for it to reach each cell is a shortest path (Dijkstra).
 */

export interface Continent {
  width: number;
  height: number;
  /** land[row][col]; row 0 is the northern edge. */
  land: boolean[][];
  /** Latitude of each row, degrees (positive north). */
  latitude: number[];
}

/**
 * A rectangle of land of the given width and height (in cells) centred on
 * `centreLat`, spanning `degreesPerCell` per row.
 */
export function rectangleContinent(width: number, height: number, centreLat: number, degreesPerCell: number): Continent {
  const land = Array.from({ length: height }, () => new Array(width).fill(true));
  const latitude = Array.from({ length: height }, (_, r) => centreLat + ((height - 1) / 2 - r) * degreesPerCell);
  return { width, height, land, latitude };
}

/**
 * Time to cross from one cell to a neighbour: 1 plus a penalty that grows
 * with the change in latitude, scaled by `sensitivity` (0 means latitude
 * does not matter). Diagonal moves are not allowed.
 */
export function crossingTime(dLat: number, sensitivity: number): number {
  return 1 + sensitivity * Math.abs(dLat);
}

/** Arrival time at every land cell from a start cell; Infinity where unreachable. */
export function spreadTimes(c: Continent, start: [number, number], sensitivity: number): number[][] {
  const T = Array.from({ length: c.height }, () => new Array(c.width).fill(Infinity));
  const [r0, c0] = start;
  if (!c.land[r0]?.[c0]) return T;
  T[r0][c0] = 0;
  // simple binary heap keyed on time
  const heap: [number, number, number][] = [[0, r0, c0]];
  const push = (item: [number, number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [t, r, col] = pop();
    if (t > T[r][col]) continue;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr;
      const nc = col + dc;
      if (nr < 0 || nc < 0 || nr >= c.height || nc >= c.width || !c.land[nr][nc]) continue;
      const nt = t + crossingTime(c.latitude[nr] - c.latitude[r], sensitivity);
      if (nt < T[nr][nc]) {
        T[nr][nc] = nt;
        push([nt, nr, nc]);
      }
    }
  }
  return T;
}

/** Time until the given fraction of land cells has adopted. */
export function timeToCover(times: number[][], fraction: number): number {
  const all = times.flat().filter((t) => Number.isFinite(t)).sort((a, b) => a - b);
  if (all.length === 0) return Infinity;
  return all[Math.min(all.length - 1, Math.max(0, Math.ceil(fraction * all.length) - 1))];
}
