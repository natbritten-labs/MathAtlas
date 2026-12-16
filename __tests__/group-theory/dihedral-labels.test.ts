import { describe, expect, it } from 'vitest';
import { getAllSymmetries } from '@/lib/group-theory/geometry';
import { buildDihedralGroup } from '@/lib/group-theory/dihedral';

type Perm = number[];

/** a ∘ b: apply b first, then a (as the Group Theory demos compose). */
const compose = (a: Perm, b: Perm): Perm => b.map((bi) => a[bi]);

const SUP = ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const rLabel = (k: number) => (k === 0 ? 'e' : `r${SUP[k]}`);
const srLabel = (k: number) => (k === 0 ? 's' : k === 1 ? 'sr¹' : `sr${SUP[k]}`);

function table(n: number) {
  const symmetries = getAllSymmetries(n);
  const byLabel = new Map(symmetries.map((s) => [s.label, s.permutation]));
  const get = (label: string) => {
    const perm = byLabel.get(label);
    if (!perm) throw new Error(`No element labelled ${label}`);
    return perm;
  };
  const labelOf = (perm: Perm) =>
    symmetries.find((s) => s.permutation.every((v, i) => v === perm[i]))?.label;
  return { symmetries, get, labelOf };
}

describe.each([3, 4, 5, 6])('getAllSymmetries labels for D%i', (n) => {
  const { symmetries, get } = table(n);
  const s = get('s');

  it('lists e, the rotations, then the reflections', () => {
    expect(symmetries.map((x) => x.label)).toEqual([
      ...Array.from({ length: n }, (_, k) => (k === 1 ? 'r' : rLabel(k))),
      ...Array.from({ length: n }, (_, k) => srLabel(k)),
    ]);
  });

  it('labels s ∘ rᵏ as srᵏ', () => {
    for (let k = 0; k < n; k++) {
      const rk = k === 0 ? get('e') : get(k === 1 ? 'r' : rLabel(k));
      expect(get(srLabel(k))).toEqual(compose(s, rk));
    }
  });

  it('satisfies s ∘ rᵏ ∘ s = r⁻ᵏ', () => {
    for (let k = 1; k < n; k++) {
      const rk = get(k === 1 ? 'r' : rLabel(k));
      const inv = n - k === 1 ? get('r') : get(rLabel(n - k));
      expect(compose(compose(s, rk), s)).toEqual(inv);
    }
  });

  it('agrees with the labels built by buildDihedralGroup', () => {
    for (const el of buildDihedralGroup(n)) {
      if (el.isRotation) continue;
      const k = el.rotationIndex;
      expect(get(srLabel(k))).toEqual(el.permutation);
    }
  });
});

describe('D3 products shown in the Closure demo', () => {
  const { get, labelOf } = table(3);

  it('s * r² = sr²', () => {
    expect(labelOf(compose(get('s'), get('r²')))).toBe('sr²');
  });

  it('r² * s = sr¹', () => {
    expect(labelOf(compose(get('r²'), get('s')))).toBe('sr¹');
  });

  it('e * sr² = sr²', () => {
    expect(labelOf(compose(get('e'), get('sr²')))).toBe('sr²');
  });
});
