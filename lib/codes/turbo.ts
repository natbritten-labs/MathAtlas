/**
 * A small turbo code: the message goes through a recursive convolutional encoder twice, once in order
 * and once shuffled. Each half has its own decoder, and they pass each other their opinions about every
 * message bit. All opinions are log-likelihood ratios: positive favours 0, and size is confidence.
 */
const STATES = 4;

/** Recursive encoder with feedback 1 + D + D² and feedforward 1 + D² (7 and 5 in octal). */
function rscStep(state: number, bit: number): { parity: number; next: number } {
  const s1 = state >> 1;
  const s2 = state & 1;
  const fed = bit ^ s1 ^ s2;
  return { parity: fed ^ s2, next: (fed << 1) | s1 };
}

const STEP = Array.from({ length: STATES }, (_, s) => [rscStep(s, 0), rscStep(s, 1)]);

export function rscParity(bits: readonly number[]): number[] {
  let s = 0;
  return bits.map((b) => {
    const { parity, next } = STEP[s][b];
    s = next;
    return parity;
  });
}

export interface TurboWord {
  message: number[];
  first: number[];
  second: number[];
}

/** Rate one third: the message, its checks, and the checks of the shuffled message. */
export const turboEncode = (bits: readonly number[], order: readonly number[]): TurboWord => ({
  message: [...bits], first: rscParity(bits), second: rscParity(order.map((i) => bits[i])),
});

/**
 * Forward–backward decoding of one constituent code (the BCJR algorithm in its max-log form, which keeps
 * the best path instead of summing over all of them). Returns what the code alone adds to our opinion of
 * each bit: the "extrinsic" part, with the inputs subtracted.
 */
export function halfDecode(system: readonly number[], parity: readonly number[], prior: readonly number[]): number[] {
  const n = system.length;
  const lean = (llr: number, bit: number) => (bit ? -llr : llr) / 2;
  const alpha: number[][] = [[0, -Infinity, -Infinity, -Infinity]];
  for (let t = 0; t < n; t++) {
    const next = new Array<number>(STATES).fill(-Infinity);
    for (let s = 0; s < STATES; s++)
      for (const u of [0, 1]) {
        const e = STEP[s][u];
        next[e.next] = Math.max(next[e.next], alpha[t][s] + lean(system[t] + prior[t], u) + lean(parity[t], e.parity));
      }
    const top = Math.max(...next);
    alpha.push(next.map((v) => v - top));
  }
  const out = new Array<number>(n).fill(0);
  let beta = new Array<number>(STATES).fill(0);
  for (let t = n - 1; t >= 0; t--) {
    const best = [-Infinity, -Infinity];
    const back = new Array<number>(STATES).fill(-Infinity);
    for (let s = 0; s < STATES; s++)
      for (const u of [0, 1]) {
        const e = STEP[s][u];
        const viaParity = lean(parity[t], e.parity) + beta[e.next];
        best[u] = Math.max(best[u], alpha[t][s] + viaParity);
        back[s] = Math.max(back[s], viaParity + lean(system[t] + prior[t], u));
      }
    out[t] = best[0] - best[1];
    const top = Math.max(...back);
    beta = back.map((v) => v - top);
  }
  return out;
}

export interface TurboRound {
  /** Who spoke: decoder 1 or 2. */
  decoder: 1 | 2;
  /** Total opinion on each message bit after they spoke. */
  opinion: number[];
}

/** Run `rounds` half-rounds, starting with decoder 1. Inputs are channel log-likelihood ratios. */
export function turboDecode(llr: { message: readonly number[]; first: readonly number[]; second: readonly number[] }, order: readonly number[], rounds: number): TurboRound[] {
  const n = order.length;
  let from1 = new Array<number>(n).fill(0);
  let from2 = new Array<number>(n).fill(0);
  const out: TurboRound[] = [];
  // Max-log opinions run overconfident; damping by 0.75 is the usual remedy.
  const DAMP = 0.75;
  for (let r = 0; r < rounds; r++) {
    if (r % 2 === 0) from1 = halfDecode(llr.message, llr.first, from2).map((v) => v * DAMP);
    else {
      const shuffled = halfDecode(order.map((i) => llr.message[i]), llr.second, order.map((i) => from1[i])).map((v) => v * DAMP);
      from2 = new Array<number>(n).fill(0);
      order.forEach((i, j) => (from2[i] = shuffled[j]));
    }
    out.push({ decoder: r % 2 === 0 ? 1 : 2, opinion: llr.message.map((v, i) => v + from1[i] + from2[i]) });
  }
  return out;
}
