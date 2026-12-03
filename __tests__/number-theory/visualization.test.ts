import { describe, it, expect } from 'vitest';
import {
  numberToGridPosition,
  ulamSpiralPosition,
  sacksSpiral,
  hasseDiagramLayout,
} from '@/lib/number-theory/visualization';

describe('numberToGridPosition', () => {
  it('maps index 0 to (0,0)', () => {
    expect(numberToGridPosition(0, 5)).toEqual({ row: 0, col: 0 });
  });

  it('maps correctly in a 5-column grid', () => {
    expect(numberToGridPosition(4, 5)).toEqual({ row: 0, col: 4 });
    expect(numberToGridPosition(5, 5)).toEqual({ row: 1, col: 0 });
    expect(numberToGridPosition(7, 5)).toEqual({ row: 1, col: 2 });
  });
});

describe('ulamSpiralPosition', () => {
  it('places 1 at origin', () => {
    expect(ulamSpiralPosition(1)).toEqual({ x: 0, y: 0 });
  });

  it('places 2 to the right', () => {
    expect(ulamSpiralPosition(2)).toEqual({ x: 1, y: 0 });
  });

  it('places small numbers correctly', () => {
    // From the documented layout:
    //   17  16  15  14  13
    //   18   5   4   3  12
    //   19   6   1   2  11
    //   20   7   8   9  10
    //   21  22  23  24  25
    expect(ulamSpiralPosition(3)).toEqual({ x: 1, y: 1 });
    expect(ulamSpiralPosition(4)).toEqual({ x: 0, y: 1 });
    expect(ulamSpiralPosition(5)).toEqual({ x: -1, y: 1 });
    expect(ulamSpiralPosition(6)).toEqual({ x: -1, y: 0 });
    expect(ulamSpiralPosition(7)).toEqual({ x: -1, y: -1 });
    expect(ulamSpiralPosition(8)).toEqual({ x: 0, y: -1 });
    expect(ulamSpiralPosition(9)).toEqual({ x: 1, y: -1 });
  });

  it('places 10 at (2, -1) — start of shell 2', () => {
    expect(ulamSpiralPosition(10)).toEqual({ x: 2, y: -1 });
  });

  it('places 25 at (2, -2) — end of shell 2', () => {
    expect(ulamSpiralPosition(25)).toEqual({ x: 2, y: -2 });
  });
});

describe('sacksSpiral', () => {
  it('places 0 at origin', () => {
    const pos = sacksSpiral(0);
    expect(pos.x).toBeCloseTo(0);
    expect(pos.y).toBeCloseTo(0);
    expect(pos.r).toBeCloseTo(0);
  });

  it('perfect squares land on positive x-axis', () => {
    // For n = k², theta = 2π*k, which means cos(theta) = 1, sin(theta) = 0
    for (const k of [1, 4, 9, 16, 25]) {
      const pos = sacksSpiral(k);
      const sqrtK = Math.sqrt(k);
      expect(pos.x).toBeCloseTo(sqrtK, 5);
      expect(pos.y).toBeCloseTo(0, 5);
    }
  });

  it('radius equals sqrt(n)', () => {
    const pos = sacksSpiral(7);
    expect(pos.r).toBeCloseTo(Math.sqrt(7));
  });
});

describe('hasseDiagramLayout', () => {
  it('returns correct number of nodes for n=12 (6 divisors)', () => {
    const nodes = hasseDiagramLayout(12);
    expect(nodes).toHaveLength(6);
  });

  it('places 1 at level 0', () => {
    const nodes = hasseDiagramLayout(12);
    const node1 = nodes.find(n => n.value === 1);
    expect(node1).toBeDefined();
    expect(node1!.level).toBe(0);
  });

  it('places primes at level 1', () => {
    const nodes = hasseDiagramLayout(30);
    const node2 = nodes.find(n => n.value === 2);
    const node3 = nodes.find(n => n.value === 3);
    const node5 = nodes.find(n => n.value === 5);
    expect(node2!.level).toBe(1);
    expect(node3!.level).toBe(1);
    expect(node5!.level).toBe(1);
  });

  it('returns 1 node for n=1', () => {
    const nodes = hasseDiagramLayout(1);
    expect(nodes).toHaveLength(1);
    expect(nodes[0].value).toBe(1);
  });

  it('all nodes have the correct divisor values for n=12', () => {
    const nodes = hasseDiagramLayout(12);
    const values = nodes.map(n => n.value).sort((a, b) => a - b);
    expect(values).toEqual([1, 2, 3, 4, 6, 12]);
  });
});
