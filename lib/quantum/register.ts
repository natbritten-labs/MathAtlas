/**
 * A register of six qubits as 64 real amplitudes, and Grover's search on it, built from H, X and controlled Z gates.
 * Qubit 0 is the first digit of the bitstring and the largest place of the index, as in the module's circuit lessons.
 */
export const QUBITS = 6;
export const ANSWERS = 2 ** QUBITS;
/** Rounds that make the marked answer most likely: the whole number nearest π/4 √64 */
export const BEST_ROUNDS = Math.round((Math.PI / 4) * Math.sqrt(ANSWERS));

type Register = Float64Array;

/** The value of one qubit in this answer */
export const bitOf = (answer: number, qubit: number) => (answer >> (QUBITS - 1 - qubit)) & 1;
export const bits = (answer: number) => answer.toString(2).padStart(QUBITS, '0');

/** Puts a 2 × 2 real matrix [[a, b], [c, d]] on one qubit */
function gate(state: Register, qubit: number, [a, b, c, d]: number[]) {
  const bit = 1 << (QUBITS - 1 - qubit);
  for (let i = 0; i < ANSWERS; i++) {
    if (i & bit) continue;
    const [zero, one] = [state[i], state[i | bit]];
    state[i] = a * zero + b * one;
    state[i | bit] = c * zero + d * one;
  }
}
const H = [Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, -Math.SQRT1_2];
const X = [0, 1, 1, 0];
const everyQubit = (state: Register, matrix: number[]) => { for (let q = 0; q < QUBITS; q++) gate(state, q, matrix); };
/** Z on the last qubit if all the others are 1 */
const controlledZ = (state: Register) => { state[ANSWERS - 1] *= -1; };

/** All six qubits read 0, then H on each: every answer has the same amplitude */
export function equalMixture(): Register {
  const state = new Float64Array(ANSWERS);
  state[0] = 1;
  everyQubit(state, H);
  return state;
}

/** Turns the sign of one answer: X on every qubit that is 0 in it, controlled Z, and the X gates again */
export function mark(state: Register, answer: number): Register {
  const next = state.slice();
  const flip = () => { for (let q = 0; q < QUBITS; q++) if (!bitOf(answer, q)) gate(next, q, X); };
  flip();
  controlledZ(next);
  flip();
  return next;
}

/** Reflects every amplitude about the average. The gates give this with all signs turned, which no reading can tell; here they are turned back. */
export function mirror(state: Register): Register {
  const next = state.slice();
  everyQubit(next, H);
  everyQubit(next, X);
  controlledZ(next);
  everyQubit(next, X);
  everyQubit(next, H);
  return next.map((a) => -a);
}

export const average = (state: ArrayLike<number>) => Array.from(state).reduce((sum, a) => sum + a, 0) / state.length;

/** Reads all six qubits: an answer drawn with its amplitude squared as its chance */
export function read(state: Register, random: () => number): number {
  let left = random() * state.reduce((sum, a) => sum + a * a, 0);
  let last = 0;
  for (let i = 0; i < ANSWERS; i++) {
    if (state[i] === 0) continue;
    last = i;
    left -= state[i] ** 2;
    if (left < 0) break;
  }
  return last;
}
