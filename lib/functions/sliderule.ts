/**
 * A slide rule. Distances along it are logarithms: on the C and D scales the number x sits a fraction
 * log₁₀ x of the way along, so sliding one scale along the other adds logarithms, which multiplies.
 * Positions are measured in scale lengths from D's left end.
 */

export type ScaleName = 'A' | 'B' | 'CI' | 'C' | 'D' | 'L';

/** Where x sits on a scale, 0 to 1 (valid for 1 ≤ x ≤ 10, or 1 to 100 on A and B, 0 to 1 on L). */
export function place(scale: ScaleName, x: number): number {
  switch (scale) {
    case 'A':
    case 'B':
      return Math.log10(x) / 2;
    case 'CI':
      return 1 - Math.log10(x);
    case 'L':
      return x;
    default:
      return Math.log10(x);
  }
}

/** The number at a position on a scale. */
export function read(scale: ScaleName, position: number): number {
  switch (scale) {
    case 'A':
    case 'B':
      return 10 ** (2 * position);
    case 'CI':
      return 10 ** (1 - position);
    case 'L':
      return position;
    default:
      return 10 ** position;
  }
}

export interface Tick {
  value: number;
  at: number;
  /** 0 = numbered, 1 = half-way, 2 = small. */
  size: 0 | 1 | 2;
}

/** The marks of a scale. `fine` adds the closest divisions, for wide screens. */
export function ticksFor(scale: ScaleName, fine: boolean): Tick[] {
  const out: Tick[] = [];
  const push = (value: number, size: 0 | 1 | 2) => out.push({ value, at: place(scale, value), size });
  if (scale === 'L') {
    for (let i = 0; i <= 100; i++) if (fine || i % 2 === 0) push(i / 100, i % 10 === 0 ? 0 : i % 5 === 0 ? 1 : 2);
    return out;
  }
  const decades = scale === 'A' || scale === 'B' ? 2 : 1;
  for (let d = 0; d < decades; d++) {
    // Twentieths of a unit, thinned out where the scale gets crowded.
    for (let i = 20; i < 200; i++) {
      const crowded = i >= 100 || decades === 2;
      const every = fine ? (crowded ? 2 : 1) : crowded ? 10 : 4;
      if (i % every !== 0 && i % 10 !== 0) continue;
      push((i / 20) * 10 ** d, i % 20 === 0 ? 0 : i % 10 === 0 ? 1 : 2);
    }
  }
  push(10 ** decades, 0);
  return out;
}

export interface Setting {
  /** How far the slide is pushed to the right. */
  slide: number;
  cursor: number;
}

/**
 * Set the rule to multiply two numbers between 1 and 10: an end of C goes over a on D, the cursor over
 * b on C. When the answer would run off the end, the right-hand end of C is used instead and the
 * answer is ten times the reading.
 */
export function settingToMultiply(a: number, b: number): Setting & { tens: 0 | 1 } {
  const [pa, pb] = [place('D', a), place('C', b)];
  return pa + pb <= 1 ? { slide: pa, cursor: pa + pb, tens: 0 } : { slide: pa - 1, cursor: pa + pb - 1, tens: 1 };
}

/** Set the rule to divide a by b: b on C goes over a on D, and the answer is under an end of C. */
export function settingToDivide(a: number, b: number): Setting & { tens: 0 | -1 } {
  const slide = place('D', a) - place('C', b);
  return slide >= 0 ? { slide, cursor: slide, tens: 0 } : { slide, cursor: slide + 1, tens: -1 };
}

/**
 * The worst relative error of an answer when each of `settings` alignments can be out by `slip`
 * millimetres on a scale `length` millimetres long. Equal slips cost equal percentages everywhere.
 */
export const readingError = (slip: number, length: number, settings = 3) => 10 ** ((settings * slip) / length) - 1;

/** Put a position on the nearest step of a ruler that can only be set to within `slip` of `length`. */
export const slipTo = (position: number, slip: number, length: number) => Math.round((position * length) / slip) * (slip / length);
