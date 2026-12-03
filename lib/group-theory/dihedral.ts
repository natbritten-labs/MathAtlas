/**
 * Dihedral group construction with geometric meaning
 */

import { compose, identity, generateGroup, type Permutation } from '@/lib/galois/groups';
import { applyRotation, applyReflection } from './geometry';

interface DihedralElement {
  permutation: Permutation;
  label: string;
  isRotation: boolean;
  rotationIndex: number; // 0..n-1
  reflectionAxis?: number; // which axis, if reflection
}

/**
 * Build the dihedral group D_n with full geometric annotations
 */
export function buildDihedralGroup(n: number): DihedralElement[] {
  const rot = applyRotation(n, 1);
  const ref = applyReflection(n);
  const elements = generateGroup([rot, ref]);
  const id = identity(n);

  const result: DihedralElement[] = [];

  // Classify each element as rotation or reflection
  for (const el of elements) {
    // Check if it's a rotation: det of corresponding matrix is +1
    // For permutations of polygon vertices, rotations are even permutations
    // Simpler: check if el = rot^k for some k
    let isRot = false;
    let rotIdx = 0;
    let current = [...id];
    for (let k = 0; k < n; k++) {
      if (current.every((v, i) => v === el[i])) {
        isRot = true;
        rotIdx = k;
        break;
      }
      current = compose(current, rot);
    }

    if (isRot) {
      result.push({
        permutation: el,
        label: rotIdx === 0 ? 'e' : rotIdx === 1 ? 'r' : `r${rotIdx}`,
        isRotation: true,
        rotationIndex: rotIdx,
      });
    } else {
      // It's a reflection: el = s * r^k for some k
      // Find k by composing: ref^{-1} * el = rot^k
      const refInv = ref; // reflection is its own inverse
      const remainder = compose(refInv, el);
      let k = 0;
      current = [...id];
      for (let j = 0; j < n; j++) {
        if (current.every((v, i) => v === remainder[i])) {
          k = j;
          break;
        }
        current = compose(current, rot);
      }
      result.push({
        permutation: el,
        label: k === 0 ? 's' : `sr${k}`,
        isRotation: false,
        rotationIndex: k,
        reflectionAxis: k,
      });
    }
  }

  // Sort: rotations first (by index), then reflections (by index)
  result.sort((a, b) => {
    if (a.isRotation !== b.isRotation) return a.isRotation ? -1 : 1;
    return a.rotationIndex - b.rotationIndex;
  });

  return result;
}
