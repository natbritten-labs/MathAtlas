/** People round a table: seatings that differ only by a turn, or a turn and a reflection, count as one. */

export const turn = (seats: readonly number[], by: number): number[] => seats.map((_, i) => seats[(((i - by) % seats.length) + seats.length) % seats.length]);
export const mirror = (seats: readonly number[]): number[] => [seats[0], ...seats.slice(1).reverse()];

/** Every different seating that turning (and perhaps reflecting) the table produces. */
export function sameTable(seats: readonly number[], flips: boolean): number[][] {
  const seen = new Set<string>();
  const out: number[][] = [];
  for (const start of flips ? [seats, mirror(seats)] : [seats]) {
    for (let k = 0; k < seats.length; k++) {
      const s = turn(start, k);
      if (seen.has(s.join())) continue;
      seen.add(s.join());
      out.push(s);
    }
  }
  return out;
}

/** The one seating that stands for its whole group: person 0 on seat 0, and the smaller of the two directions. */
export function standardSeating(seats: readonly number[], flips: boolean): number[] {
  return sameTable(seats, flips).sort((a, b) => {
    const i = a.findIndex((v, k) => v !== b[k]);
    return i < 0 ? 0 : a[i] - b[i];
  })[0];
}
