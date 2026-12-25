/**
 * A finite stand-in for Vitali's set. Call two points of a circle of length 1 friends when they differ
 * by a multiple of 1/N. Every class of friends has one member in [0, 1/N); choose any one member of each
 * class. The chosen set has length 1/N, and its N turns by multiples of 1/N tile the circle.
 */
export type Choice = readonly number[];

/** The arcs of the chosen set turned by k/N, as [from, to] in turns. choice[c] picks the friend for the cth sliver. */
export function chosenArcs(choice: Choice, N: number, k = 0): [number, number][] {
  const w = 1 / (N * choice.length);
  return choice.map((j, c) => {
    const from = (((j + k) % N) + N) % N / N + c * w;
    return [from, from + w];
  });
}
/** How many of the N turned copies cover a point. */
export function coveredBy(choice: Choice, N: number, x: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < N; k++) if (chosenArcs(choice, N, k).some(([a, b]) => x >= a && x < b)) out.push(k);
  return out;
}

/** Whether an odd number of the first n binary digits of x are 1. */
export function oddDigits(x: number, n: number): boolean {
  let odd = false;
  for (let i = 0, r = x; i < n; i++) {
    r *= 2;
    if (r >= 1) {
      odd = !odd;
      r -= 1;
    }
  }
  return odd;
}
/** Length of the part of [0, x] where the count of 1s among the first n digits is odd. */
export function oddLength(x: number, n: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return n === 0 ? 0 : 0.5;
  let sum = 0;
  let odd = false;
  let size = 1;
  let r = x;
  for (let i = 0; i < n; i++) {
    size /= 2;
    r *= 2;
    if (r >= 1) {
      // The whole left half lies below x: half of it is odd, unless no digits remain to vary.
      sum += i === n - 1 ? (odd ? size : 0) : size / 2;
      odd = !odd;
      r -= 1;
    }
  }
  return sum + (odd ? r * size : 0);
}
