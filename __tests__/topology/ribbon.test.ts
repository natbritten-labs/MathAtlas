import { describe, expect, it } from 'vitest';
import { linkingNumber, resampleClosed, ribbonFrame, twist, writhe } from '@/lib/topology/ribbon';
import { DNA_PARAMS, computeForces, createRod, refreshWrithe, relax, rodEnergy } from '@/lib/topology/rodSim';
import {
  applyPassage,
  knotInvariant,
  loopLinking,
  loopWrithe,
  makeCatenane,
  makePlasmid,
  makeTrefoil,
  planStrandPassage,
  smoothLoop,
} from '@/lib/topology/dnaTopology';

function sample(f: (t: number) => number[], n: number): Float64Array {
  const out = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) out.set(f((2 * Math.PI * i) / n), 3 * i);
  return out;
}

const trefoil = (n: number) =>
  sample((t) => {
    const r = 2 + Math.cos(3 * t);
    return [r * Math.cos(2 * t), r * Math.sin(2 * t), Math.sin(3 * t)];
  }, n);

const bumpyLoop = (n: number) =>
  sample((t) => [Math.cos(t) * (3 + Math.cos(5 * t)), Math.sin(t) * (3 + 0.5 * Math.sin(2 * t)), Math.sin(3 * t + 0.3)], n);

describe('writhe and linking number', () => {
  it('a planar circle has zero writhe', () => {
    expect(writhe(sample((t) => [Math.cos(t), Math.sin(t), 0], 200))).toBeCloseTo(0, 12);
  });

  it('writhe changes sign under reflection', () => {
    const c = bumpyLoop(240);
    const mirrored = c.map((v, i) => (i % 3 === 2 ? -v : v));
    expect(writhe(c)).not.toBeCloseTo(0, 2);
    expect(writhe(mirrored)).toBeCloseTo(-writhe(c), 10);
  });

  it('converges as the polygon is refined', () => {
    expect(writhe(trefoil(800))).toBeCloseTo(writhe(trefoil(1600)), 3);
  });

  it('counts the Hopf link once and unlinked circles zero times', () => {
    const a = sample((t) => [Math.cos(t), Math.sin(t), 0], 120);
    const hopf = sample((t) => [1 + Math.cos(t), 0, Math.sin(t)], 120);
    const apart = sample((t) => [5 + Math.cos(t), 0, Math.sin(t)], 120);
    expect(Math.abs(linkingNumber(a, hopf))).toBeCloseTo(1, 8);
    expect(linkingNumber(a, apart)).toBeCloseTo(0, 8);
  });
});

describe('twist and the Călugăreanu–White–Fuller theorem', () => {
  it('a flat ring whose ribbon turns k times has twist ±k', () => {
    const n = 300;
    const k = 3;
    const ring = sample((t) => [Math.cos(t), Math.sin(t), 0], n);
    const U = new Float64Array(n * 3);
    for (let i = 0; i < n; i++) {
      const t = (2 * Math.PI * i) / n;
      U.set([Math.cos(k * t) * Math.cos(t), Math.cos(k * t) * Math.sin(t), Math.sin(k * t)], 3 * i);
    }
    const tw = twist(ring, U);
    expect(Math.abs(tw)).toBeCloseTo(k, 6);
    // With no writhe, the twist is the linking number of the ribbon's edges.
    expect(linkingNumber(ring, ring.map((v, i) => v + 0.05 * U[i]))).toBeCloseTo(tw, 6);
  });

  it('Tw + Wr equals the integer linking number of the ribbon edges', () => {
    for (const curve of [trefoil(400), bumpyLoop(360)]) {
      for (const lk of [-4, 0, 3, 11]) {
        const frame = ribbonFrame(curve, lk);
        // Linking number of the centreline with a nearby parallel curve, by the Gauss integral.
        const edge = curve.map((v, i) => v + 0.04 * frame.normals[i]);
        const gauss = linkingNumber(curve, edge);
        expect(gauss).toBeCloseTo(lk, 6);
        expect(Math.abs(frame.tw + frame.wr - lk)).toBeLessThan(0.01);
        // The twist reported equals the twist measured afresh from the frame.
        expect(twist(curve, frame.normals)).toBeCloseTo(frame.tw, 10);
      }
    }
  });

  it('keeps the ribbon perpendicular to the curve', () => {
    const curve = bumpyLoop(200);
    const { normals, tangents } = ribbonFrame(curve, 2);
    for (let i = 0; i < 200; i++) {
      const dot = normals[3 * i] * tangents[3 * i] + normals[3 * i + 1] * tangents[3 * i + 1] + normals[3 * i + 2] * tangents[3 * i + 2];
      expect(Math.abs(dot)).toBeLessThan(1e-9);
    }
  });

  it('resampling passes through the original points', () => {
    const c = bumpyLoop(40);
    const r = resampleClosed(c, 40, 4);
    for (let i = 0; i < 40; i++) {
      for (let k = 0; k < 3; k++) expect(r[3 * 4 * i + k]).toBeCloseTo(c[3 * i + k], 12);
    }
  });
});

describe('elastic rod model', () => {
  it('twist forces are the gradient of the twist energy (Fuller’s formula)', () => {
    const pts = Array.from({ length: 60 }, (_, i) => {
      const t = (2 * Math.PI * i) / 60;
      const r = 2 + Math.cos(3 * t);
      return [3 * r * Math.cos(2 * t), 3 * r * Math.sin(2 * t), 3 * Math.sin(3 * t)];
    });
    const rod = createRod([{ points: pts, dLk: 3 }], 1);
    const p = { bend: 0.7, twist: 1, stretch: 0, diameter: 0.01, repulsion: 0 };
    computeForces(rod, p);
    const F = rod.force.slice();
    const h = 1e-5;
    for (const k of [3, 50, 100, 151]) {
      const x = rod.pos[k];
      rod.pos[k] = x + h;
      refreshWrithe(rod);
      const up = rodEnergy(rod, p);
      rod.pos[k] = x - h;
      refreshWrithe(rod);
      const down = rodEnergy(rod, p);
      rod.pos[k] = x;
      const numeric = -(up.bend + up.twist - down.bend - down.twist) / (2 * h);
      expect(Math.abs(F[k] - numeric)).toBeLessThan(0.05 * Math.abs(numeric) + 1e-4);
    }
  });

  it('a slightly underwound circle stays flat; a strongly underwound one buckles into negative writhe', () => {
    const gentle = makePlasmid(-1);
    relax(gentle, DNA_PARAMS, 3000);
    expect(Math.abs(loopWrithe(gentle, 0))).toBeLessThan(0.05);

    const strong = makePlasmid(-4);
    relax(strong, DNA_PARAMS, 3000);
    const wr = loopWrithe(strong, 0);
    expect(wr).toBeLessThan(-2);
    expect(wr).toBeGreaterThan(-4);
    // Lk never changed: it is still Lk0 − 4, now split between Tw and Wr.
    expect(strong.loops[0].dLk).toBe(-4);

    const over = makePlasmid(4);
    relax(over, DNA_PARAMS, 3000);
    expect(loopWrithe(over, 0)).toBeGreaterThan(2);
  });
});

describe('strand passage', () => {
  it('unties the trefoil', () => {
    const rod = makeTrefoil();
    expect(knotInvariant(smoothLoop(rod, 0, 2))?.alexander).toEqual([1, -1, 1]);
    const plan = planStrandPassage(rod, 'unknot', 10)!;
    expect(plan).not.toBeNull();
    applyPassage(rod, rod.pos.slice(), plan, 1);
    expect(knotInvariant(smoothLoop(rod, 0, 2))?.alexander).toEqual([1]);
  });

  it('unlinks the catenane', () => {
    const rod = makeCatenane();
    expect(Math.abs(loopLinking(rod, 0, 1))).toBeCloseTo(1, 6);
    const plan = planStrandPassage(rod, 'unlink', 8)!;
    applyPassage(rod, rod.pos.slice(), plan, 1);
    expect(loopLinking(rod, 0, 1)).toBeCloseTo(0, 6);
  });

  it('changes the writhe of a supercoil by about 2, toward relaxation', () => {
    const rod = makePlasmid(-4);
    relax(rod, DNA_PARAMS, 3000);
    const before = loopWrithe(rod, 0);
    const plan = planStrandPassage(rod, 'any', 4.5)!;
    expect(plan).not.toBeNull();
    applyPassage(rod, rod.pos.slice(), plan, 1);
    const jump = loopWrithe(rod, 0) - before;
    expect(Math.round(jump)).toBe(2);
  });
});
