import { describe, expect, it } from 'vitest';

import {
  HALF_SUBSTITUTION,
  PHI,
  RHOMB_SUBSTITUTION,
  apexAngle,
  assembleRhombi,
  countHalves,
  countRhombi,
  deflateHalves,
  deflateTimes,
  edgeDirections,
  halfArea,
  halfBase,
  halfScale,
  halvesOf,
  halvesOfRhomb,
  rhombAngles,
  rhombArea,
  rhombRatio,
  signedHalfArea,
  thinWheel,
  substituteRhombs,
  sun,
  type HalfRhomb,
} from '@/lib/aperiodic/penrose';

describe('the two rhombi and their halves', () => {
  it('gives the fat rhomb angles 72 and 108 and the thin one 36 and 144', () => {
    for (const rhomb of sun()) {
      const angles = rhombAngles(rhomb);
      expect(angles.filter((a) => Math.abs(a - 72) < 1e-9)).toHaveLength(2);
      expect(angles.filter((a) => Math.abs(a - 108) < 1e-9)).toHaveLength(2);
      expect(rhombArea(rhomb)).toBeCloseTo(Math.sin((72 * Math.PI) / 180), 12);
    }
    for (const rhomb of thinWheel()) {
      const angles = rhombAngles(rhomb);
      expect(angles.filter((a) => Math.abs(a - 36) < 1e-9)).toHaveLength(2);
      expect(angles.filter((a) => Math.abs(a - 144) < 1e-9)).toHaveLength(2);
      expect(rhombArea(rhomb)).toBeCloseTo(Math.sin((36 * Math.PI) / 180), 12);
    }
  });

  it('halves a fat rhomb into gnomons and a thin one into golden triangles', () => {
    // The claim in the file header, measured: the fat rhomb's long diagonal is
    // phi, so its halves have sides 1, 1, phi; the thin one's short diagonal is
    // 1/phi, so its halves have sides 1, 1, 1/phi.
    for (const half of halvesOf(sun())) {
      expect(half.kind).toBe('gnomon');
      expect(apexAngle(half)).toBeCloseTo(108, 9);
      expect(halfScale(half)).toBeCloseTo(1, 12);
      expect(halfBase(half)).toBeCloseTo(PHI, 12);
    }
    for (const half of halvesOf(thinWheel())) {
      expect(half.kind).toBe('golden');
      expect(apexAngle(half)).toBeCloseTo(36, 9);
      expect(halfScale(half)).toBeCloseTo(1, 12);
      expect(halfBase(half)).toBeCloseTo(1 / PHI, 12);
    }
  });

  it('labels the two halves of a rhomb as mirror images', () => {
    // Not decoration. The deflation cuts the leg from the apex to `left`, so the
    // order of the base is the tile's handedness, and the two halves of a rhomb
    // must disagree about it or the rhomb's subdivision comes out mirrored
    // instead of two-fold symmetric.
    for (const rhomb of [...sun(), ...thinWheel()]) {
      const [first, second] = halvesOfRhomb(rhomb);
      expect(first.left).toEqual(second.left);
      expect(first.right).toEqual(second.right);
      expect(Math.sign(signedHalfArea(first))).toBe(-Math.sign(signedHalfArea(second)));
    }
  });
});

describe('deflation', () => {
  it('shrinks every triangle by exactly 1/phi and keeps it Robinson', () => {
    let halves = halvesOf(sun());
    for (let step = 1; step <= 5; step++) {
      halves = deflateHalves(halves);
      const expected = PHI ** -step;
      for (const half of halves) {
        expect(halfScale(half)).toBeCloseTo(expected, 10);
        expect(Math.hypot(half.apex.x - half.right.x, half.apex.y - half.right.y)).toBeCloseTo(
          expected,
          10,
        );
        if (half.kind === 'golden') {
          expect(halfBase(half) / expected).toBeCloseTo(1 / PHI, 9);
          expect(apexAngle(half)).toBeCloseTo(36, 8);
        } else {
          expect(halfBase(half) / expected).toBeCloseTo(PHI, 9);
          expect(apexAngle(half)).toBeCloseTo(108, 8);
        }
      }
    }
  });

  it('preserves area, so the children really do partition the parent', () => {
    let halves = halvesOf(sun());
    const before = halves.reduce((sum, half) => sum + halfArea(half), 0);
    expect(before).toBeCloseTo(5 * Math.sin((72 * Math.PI) / 180), 12);
    for (let step = 0; step < 5; step++) {
      halves = deflateHalves(halves);
      expect(halves.reduce((sum, half) => sum + halfArea(half), 0)).toBeCloseTo(before, 9);
    }
  });

  it('flips handedness at every step, alternating with the tiles', () => {
    // Exactly half the triangles are listed one way round and half the other,
    // at every generation, because they come in rhomb-halving pairs.
    let halves = halvesOf(sun());
    for (let step = 0; step <= 5; step++) {
      const clockwise = halves.filter((h) => signedHalfArea(h) < 0).length;
      expect(clockwise * 2).toBe(halves.length);
      halves = deflateHalves(halves);
    }
  });

  it('matches the substitution matrix it claims', () => {
    const seeds: Record<'golden' | 'gnomon', HalfRhomb> = {
      golden: halvesOf(thinWheel())[0],
      gnomon: halvesOf(sun())[0],
    };
    for (const kind of ['golden', 'gnomon'] as const) {
      expect(countHalves(deflateHalves([seeds[kind]]))).toEqual(HALF_SUBSTITUTION[kind]);
    }
  });

  it('has largest eigenvalue phi^2 on the rhombi', () => {
    const trace = RHOMB_SUBSTITUTION.fat.fat + RHOMB_SUBSTITUTION.thin.thin;
    const determinant =
      RHOMB_SUBSTITUTION.fat.fat * RHOMB_SUBSTITUTION.thin.thin -
      RHOMB_SUBSTITUTION.fat.thin * RHOMB_SUBSTITUTION.thin.fat;
    expect(trace).toBe(3);
    expect(determinant).toBe(1);
    const larger = (trace + Math.sqrt(trace * trace - 4 * determinant)) / 2;
    expect(larger).toBeCloseTo(PHI ** 2, 12);
    expect(larger).toBeCloseTo((3 + Math.sqrt(5)) / 2, 12);
  });
});

describe('the halves go back together as rhombi', () => {
  // Measured on the sun seed. `unpaired` is the boundary: it grows by phi per
  // step, a perimeter, while the tile count grows by phi^2.
  const SUN: { tiles: number; paired: number; unpaired: number }[] = [
    { tiles: 10, paired: 5, unpaired: 0 },
    { tiles: 30, paired: 10, unpaired: 10 },
    { tiles: 80, paired: 35, unpaired: 10 },
    { tiles: 210, paired: 95, unpaired: 20 },
    { tiles: 550, paired: 260, unpaired: 30 },
    { tiles: 1440, paired: 695, unpaired: 50 },
    { tiles: 3770, paired: 1845, unpaired: 80 },
    { tiles: 9870, paired: 4870, unpaired: 130 },
  ];

  it('pairs every interior triangle with one of its own kind', () => {
    let halves = halvesOf(sun());
    SUN.forEach((expected, step) => {
      if (step > 0) halves = deflateHalves(halves);
      const assembly = assembleRhombi(halves);
      expect(halves).toHaveLength(expected.tiles);
      expect(assembly.mismatched).toBe(0);
      expect(assembly.rhombi).toHaveLength(expected.paired);
      expect(assembly.unpaired).toHaveLength(expected.unpaired);
      expect(assembly.rhombi.length * 2 + assembly.unpaired.length).toBe(halves.length);
    });
  });

  it('leaves only a boundary unpaired, growing by phi and not by phi^2', () => {
    // 20, 30, 50, 80, 130. Step to step that is 1.5, 1.667, 1.6, 1.625 — it
    // wobbles, because the boundary is a polygon and not a real number — but
    // over four steps it multiplies by 6.5, and 6.5^(1/4) = 1.5967 against
    // phi = 1.618. The tiles meanwhile multiply by phi^2 each step.
    const unpaired = SUN.slice(3).map((row) => row.unpaired);
    const tiles = SUN.slice(3).map((row) => row.tiles);
    for (let i = 1; i < unpaired.length; i++) {
      expect(unpaired[i] / unpaired[i - 1]).toBeGreaterThanOrEqual(1.5);
      expect(unpaired[i] / unpaired[i - 1]).toBeLessThan(1.7);
      expect(tiles[i] / tiles[i - 1]).toBeGreaterThan(2.5);
      expect(tiles[i] / tiles[i - 1]).toBeLessThan(2.7);
    }
    const steps = unpaired.length - 1;
    const mean = (unpaired[steps] / unpaired[0]) ** (1 / steps);
    expect(mean).toBeCloseTo(1.5967, 3);
    expect(Math.abs(mean - PHI)).toBeLessThan(0.03);

    // and so the unpaired fraction falls away
    expect(SUN[3].unpaired / SUN[3].tiles).toBeCloseTo(0.0952, 4);
    expect(SUN[7].unpaired / SUN[7].tiles).toBeCloseTo(0.0132, 4);
  });

  it('works from the thin-wheel seed too', () => {
    let halves = halvesOf(thinWheel());
    for (let step = 0; step <= 6; step++) {
      const assembly = assembleRhombi(halves);
      expect(assembly.mismatched).toBe(0);
      halves = deflateHalves(halves);
    }
  });

  it('rebuilds rhombi with the right angles and areas', () => {
    const assembly = assembleRhombi(deflateTimes(halvesOf(sun()), 3));
    const scale = PHI ** -3;
    expect(assembly.rhombi.length).toBeGreaterThan(0);
    for (const rhomb of assembly.rhombi) {
      const angles = rhombAngles(rhomb).sort((a, b) => a - b);
      if (rhomb.kind === 'fat') {
        expect(angles[0]).toBeCloseTo(72, 8);
        expect(angles[3]).toBeCloseTo(108, 8);
        expect(rhombArea(rhomb)).toBeCloseTo(Math.sin((72 * Math.PI) / 180) * scale ** 2, 10);
      } else {
        expect(angles[0]).toBeCloseTo(36, 8);
        expect(angles[3]).toBeCloseTo(144, 8);
        expect(rhombArea(rhomb)).toBeCloseTo(Math.sin((36 * Math.PI) / 180) * scale ** 2, 10);
      }
    }
  });

  it('survives a round trip through rhombi and back to halves', () => {
    const assembly = assembleRhombi(deflateTimes(halvesOf(sun()), 3));
    const again = halvesOf(assembly.rhombi);
    expect(again).toHaveLength(assembly.rhombi.length * 2);
    expect(assembleRhombi(again).rhombi).toHaveLength(assembly.rhombi.length);
  });
});

describe('the golden ratio in the counts', () => {
  it('grows the triangle counts exactly as the matrix says', () => {
    let halves = halvesOf(sun());
    for (let step = 0; step < 6; step++) {
      const before = countHalves(halves);
      halves = deflateHalves(halves);
      const after = countHalves(halves);
      expect(after.golden).toBe(before.golden + before.gnomon);
      expect(after.gnomon).toBe(before.golden + 2 * before.gnomon);
    }
  });

  it('drives the fat-to-thin ratio to phi', () => {
    // The sun is five fat rhombi, so the ratio starts at infinity and comes down.
    const counts = [{ fat: 5, thin: 0 }];
    for (let i = 0; i < 20; i++) counts.push(substituteRhombs(counts[counts.length - 1]));
    const ratios = counts.slice(2).map(rhombRatio);
    for (let i = 1; i < 15; i++) {
      expect(Math.abs(ratios[i] - PHI)).toBeLessThan(Math.abs(ratios[i - 1] - PHI));
    }
    expect(ratios[ratios.length - 1]).toBeCloseTo(PHI, 12);
  });

  it('shows the same ratio in the geometry, boundary and all', () => {
    // Measured on real patches, so the boundary counts and the approach is not
    // monotone: the errors run 0.2847, 0.0963, 0.0180, 0.0440, 0.0194, 0.0068,
    // 0.0054 for three through eight deflations. Asserting a decrease at every
    // step would be asserting something false; what is true is that the error is
    // under a twentieth from four steps on, and falls to under a hundredth.
    const measured = [2, 3, 4, 5, 6, 7, 8].map((steps) =>
      rhombRatio(countRhombi(assembleRhombi(deflateTimes(halvesOf(sun()), steps)).rhombi)),
    );
    const errors = measured.map((r) => Math.abs(r - PHI));
    expect(errors[0]).toBeCloseTo(0.2847, 3);
    for (let i = 2; i < errors.length; i++) expect(errors[i]).toBeLessThan(0.05);
    expect(errors[5]).toBeLessThan(0.007);
    expect(errors[6]).toBeLessThan(0.006);
    expect(measured[measured.length - 1]).toBeCloseTo(PHI, 1);
  });

  it('shows it in the triangles too, which have no boundary problem', () => {
    const halves = deflateTimes(halvesOf(sun()), 7);
    const counts = countHalves(halves);
    expect(counts.gnomon / counts.golden).toBeCloseTo(PHI, 4);
  });

  it('uses exactly five edge directions, the multiples of 36 degrees', () => {
    // Ten directions, five once opposite ones are identified.
    const assembly = assembleRhombi(deflateTimes(halvesOf(sun()), 4));
    const directions = edgeDirections(assembly.rhombi, 1e-6);
    expect(directions).toHaveLength(5);
    for (let i = 1; i < directions.length; i++) {
      expect(directions[i] - directions[i - 1]).toBeCloseTo(36, 6);
    }
  });
});
