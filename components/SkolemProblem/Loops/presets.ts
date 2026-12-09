/** Loops `while (c·x > 0) x = A·x` shared by the loop-termination demos. */

export interface LoopPreset {
  id: string;
  label: string;
  A: number[][];
  c: number[];
  /** A starting point for the step-by-step demo. */
  x: number[];
  note: string;
}

export const LOOP_PRESETS: readonly LoopPreset[] = [
  { id: 'rotation', label: 'Rotate and scale', A: [[3, -4], [4, 3]], c: [1, 0], x: [5, 1], note: 'eigenvalues 3 ± 4i: every start leaves the half-plane' },
  { id: 'fibonacci', label: 'Fibonacci', A: [[1, 1], [1, 0]], c: [1, 0], x: [1, 1], note: 'eigenvalues φ and −1/φ: starts near the φ direction run forever' },
  { id: 'golden', label: 'Golden, but negative wins', A: [[0, 1], [1, -1]], c: [1, 0], x: [89, 55], note: 'eigenvalues 1/φ and −φ: only an irrational start runs forever' },
  { id: 'shear', label: 'Countdown', A: [[2, -1], [1, 0]], c: [1, 0], x: [30, 31], note: 'a double eigenvalue 1: c·xₙ falls by a fixed amount each step' },
  { id: 'jordan', label: 'Hidden growth', A: [[2, 1], [0, 2]], c: [0, 1], x: [1, 1], note: 'eigenvalue 2 twice, and c cannot see its eigenvector' },
  { id: 'flip', label: 'Sign flip', A: [[-2, 1], [0, -1]], c: [1, 1], x: [3, 2], note: 'eigenvalues −2 and −1: the guard changes sign every step' },
];

export const presetById = (id: string): LoopPreset => LOOP_PRESETS.find((p) => p.id === id) ?? LOOP_PRESETS[0];
