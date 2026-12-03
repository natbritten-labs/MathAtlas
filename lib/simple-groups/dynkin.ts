/**
 * Dynkin diagram geometry: node positions, bonds, and the symmetries used to
 * twist groups of Lie type. Conventions follow Bourbaki; an arrow on a
 * multiple bond points toward the short root.
 */

import type { DynkinType, Twist } from './lie-type';

interface Bond {
  a: number;
  b: number;
  /** 1, 2 or 3 lines. */
  multiplicity: number;
  /** Index of the short-root end, for multiple bonds. */
  shortEnd?: number;
  /** Text label instead of lines (used for the I₂(8) diagram). */
  label?: string;
}

export interface Diagram {
  nodes: { x: number; y: number }[];
  bonds: Bond[];
  /** Name of the root system, e.g. "C₃". */
  name: string;
  /** Draw a double ring on these nodes (the BCₙ end node). */
  doubled?: number[];
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) =>
  String(k)
    .split('')
    .map((c) => SUB[Number(c)])
    .join('');

function chain(k: number): Diagram {
  return {
    nodes: Array.from({ length: k }, (_, i) => ({ x: i, y: 0 })),
    bonds: Array.from({ length: Math.max(0, k - 1) }, (_, i) => ({ a: i, b: i + 1, multiplicity: 1 })),
    name: '',
  };
}

/** The Dynkin diagram of a type, with rank n for the classical types. */
export function dynkinDiagram(type: DynkinType, n: number): Diagram {
  switch (type) {
    case 'A':
      return { ...chain(n), name: `A${sub(n)}` };
    case 'B': {
      const d = chain(n);
      d.bonds[n - 2] = { a: n - 2, b: n - 1, multiplicity: 2, shortEnd: n - 1 };
      return { ...d, name: `B${sub(n)}` };
    }
    case 'C': {
      const d = chain(n);
      d.bonds[n - 2] = { a: n - 2, b: n - 1, multiplicity: 2, shortEnd: n - 2 };
      return { ...d, name: `C${sub(n)}` };
    }
    case 'D': {
      if (n === 4) {
        // Drawn with three-fold symmetry so triality is a rotation.
        const arm = (deg: number) => ({ x: Math.cos((deg * Math.PI) / 180), y: -Math.sin((deg * Math.PI) / 180) });
        return {
          nodes: [arm(180), { x: 0, y: 0 }, arm(60), arm(-60)],
          bonds: [
            { a: 0, b: 1, multiplicity: 1 },
            { a: 1, b: 2, multiplicity: 1 },
            { a: 1, b: 3, multiplicity: 1 },
          ],
          name: 'D₄',
        };
      }
      const d = chain(n - 2);
      const hub = n - 3;
      d.nodes.push({ x: hub + 0.75, y: -0.75 }, { x: hub + 0.75, y: 0.75 });
      d.bonds.push({ a: hub, b: n - 2, multiplicity: 1 }, { a: hub, b: n - 1, multiplicity: 1 });
      return { ...d, name: `D${sub(n)}` };
    }
    case 'E6':
    case 'E7':
    case 'E8': {
      const rank = Number(type[1]);
      // Bourbaki: chain α1 α3 α4 … α_rank, with α2 attached to α4.
      const d = chain(rank - 1);
      d.nodes.push({ x: 2, y: 1 });
      d.bonds.push({ a: 2, b: rank - 1, multiplicity: 1 });
      return { ...d, name: `E${sub(rank)}` };
    }
    case 'F4': {
      const d = chain(4);
      d.bonds[1] = { a: 1, b: 2, multiplicity: 2, shortEnd: 2 };
      return { ...d, name: 'F₄' };
    }
    case 'G2':
      return {
        nodes: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ],
        bonds: [{ a: 0, b: 1, multiplicity: 3, shortEnd: 0 }],
        name: 'G₂',
      };
  }
}

type MotionKind = 'flipVertical' | 'flipHorizontal' | 'rotate120';

export interface Symmetry {
  /** permutation[i] = node that i moves to. */
  permutation: number[];
  /** How to animate it: a half-turn in 3D about a vertical or horizontal axis, or a rotation in the plane. */
  motion: MotionKind;
  /** x of the vertical axis, for flipVertical. */
  axis: number;
  /** The diagram folded along the symmetry (the relative root system). */
  folded: Diagram;
  /** For each folded node, the orbit (see orbitIndex) it comes from. */
  foldedOrbits: number[];
  /** True for the Suzuki–Ree symmetries, which swap long and short roots. */
  swapsLengths: boolean;
}

/** The diagram symmetry behind a twist, or null if there is none. */
export function twistSymmetry(type: DynkinType, n: number, twist: Twist): Symmetry | null {
  if (twist === 'none') return null;
  const reverse = (k: number) => Array.from({ length: k }, (_, i) => k - 1 - i);

  if (twist === 'flip' && type === 'A' && n >= 2) {
    const m = Math.ceil(n / 2);
    let folded: Diagram;
    if (n % 2 === 1) {
      // A_{2m−1} folds to C_m: the fixed middle node is the long root.
      folded = chain(m);
      if (m >= 2) folded.bonds[m - 2] = { a: m - 2, b: m - 1, multiplicity: 2, shortEnd: m - 2 };
      folded.name = `C${sub(m)}`;
    } else {
      folded = { ...chain(m), name: `BC${sub(m)}`, doubled: [m - 1] };
    }
    return {
      permutation: reverse(n),
      motion: 'flipVertical',
      axis: (n - 1) / 2,
      folded,
      foldedOrbits: Array.from({ length: m }, (_, i) => i),
      swapsLengths: false,
    };
  }

  if (twist === 'flip' && type === 'D') {
    const perm = Array.from({ length: n }, (_, i) => i);
    let folded: Diagram;
    if (n === 4) {
      perm[2] = 3;
      perm[3] = 2;
    } else {
      perm[n - 2] = n - 1;
      perm[n - 1] = n - 2;
    }
    folded = chain(n - 1);
    folded.bonds[n - 3] = { a: n - 3, b: n - 2, multiplicity: 2, shortEnd: n - 2 };
    folded = { ...folded, name: `B${sub(n - 1)}` };
    return {
      permutation: perm,
      motion: 'flipHorizontal',
      axis: 0,
      folded,
      foldedOrbits: Array.from({ length: n - 1 }, (_, i) => i),
      swapsLengths: false,
    };
  }

  if (twist === 'triality' && type === 'D' && n === 4) {
    return {
      permutation: [3, 1, 0, 2],
      motion: 'rotate120',
      axis: 0,
      folded: {
        nodes: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ],
        // Centre node stays long; the three merged arms are short.
        bonds: [{ a: 0, b: 1, multiplicity: 3, shortEnd: 1 }],
        name: 'G₂',
      },
      foldedOrbits: [1, 0],
      swapsLengths: false,
    };
  }

  if (twist === 'flip' && type === 'E6') {
    // Chain α1 α3 α4 α5 α6 at x = 0…4, α2 at index 5 below α4.
    const folded = chain(4);
    folded.bonds[1] = { a: 1, b: 2, multiplicity: 2, shortEnd: 2 };
    return {
      permutation: [4, 3, 2, 1, 0, 5],
      motion: 'flipVertical',
      axis: 2,
      folded: { ...folded, name: 'F₄' },
      foldedOrbits: [3, 2, 1, 0],
      swapsLengths: false,
    };
  }

  if (twist === 'special') {
    if (type === 'B' && n === 2)
      return {
        permutation: [1, 0],
        motion: 'flipVertical',
        axis: 0.5,
        folded: { ...chain(1), name: 'rank 1' },
        foldedOrbits: [0],
        swapsLengths: true,
      };
    if (type === 'G2')
      return {
        permutation: [1, 0],
        motion: 'flipVertical',
        axis: 0.5,
        folded: { ...chain(1), name: 'rank 1' },
        foldedOrbits: [0],
        swapsLengths: true,
      };
    if (type === 'F4')
      return {
        permutation: [3, 2, 1, 0],
        motion: 'flipVertical',
        axis: 1.5,
        folded: {
          nodes: [
            { x: 0, y: 0 },
            { x: 1.4, y: 0 },
          ],
          bonds: [{ a: 0, b: 1, multiplicity: 1, label: '8' }],
          name: 'I₂(8)',
        },
        foldedOrbits: [0, 1],
        swapsLengths: true,
      };
  }
  return null;
}

/** Orbits of the symmetry on nodes, as an orbit index per node. */
export function orbitIndex(nodeCount: number, permutation: number[] | null): number[] {
  const out = new Array<number>(nodeCount).fill(-1);
  let k = 0;
  for (let i = 0; i < nodeCount; i++) {
    if (out[i] >= 0) continue;
    for (let j = i; out[j] < 0; j = permutation ? permutation[j] : j) out[j] = k;
    k++;
  }
  return out;
}
