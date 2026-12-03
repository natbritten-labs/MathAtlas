import { describe, expect, it } from 'vitest';
import {
  CONFIGURATIONS,
  NUM_COLORS,
  countDirectExtensions,
  extendRingColoring,
  innerIndices,
  ringColoringPatterns,
  ringIndices,
  type Configuration,
} from '@/lib/four-color-theorem/reducible-configs';

function degrees(config: Configuration): number[] {
  const deg = config.vertices.map(() => 0);
  for (const { from, to } of config.edges) {
    deg[from]++;
    deg[to]++;
  }
  return deg;
}

function hasEdge(config: Configuration, a: number, b: number): boolean {
  return config.edges.some(
    (e) => (e.from === a && e.to === b) || (e.from === b && e.to === a),
  );
}

/** Rename colors in order of first use, so equivalent colorings share a key. */
function patternKey(coloring: number[]): string {
  const seen = new Map<number, number>();
  return coloring
    .map((c) => {
      if (!seen.has(c)) seen.set(c, seen.size);
      return seen.get(c);
    })
    .join('');
}

/**
 * Every way to group cyclically ordered segments into blocks so that each
 * block holds segments of one type and no two blocks cross. Each grouping is
 * one way the Kempe chains outside the ring could join the segments up.
 */
function nonCrossingGroupings(segmentTypes: number[]): number[][] {
  const groupings: number[][] = [];
  const block: number[] = [];
  const crosses = () => {
    const m = block.length;
    for (let a = 0; a < m; a++)
      for (let b = a + 1; b < m; b++)
        for (let c = b + 1; c < m; c++)
          for (let d = c + 1; d < m; d++)
            if (block[a] === block[c] && block[b] === block[d] && block[a] !== block[b]) return true;
    return false;
  };
  const build = (blockCount: number) => {
    const i = block.length;
    if (i === segmentTypes.length) {
      groupings.push([...block]);
      return;
    }
    for (let b = 0; b <= blockCount; b++) {
      if (b < blockCount && segmentTypes[block.indexOf(b)] !== segmentTypes[i]) continue;
      block.push(b);
      if (!crosses()) build(Math.max(blockCount, b + 1));
      block.pop();
    }
  };
  build(0);
  return groupings;
}

const COLOR_PAIRINGS: [number[], number[]][] = [
  [[0, 1], [2, 3]],
  [[0, 2], [1, 3]],
  [[0, 3], [1, 2]],
];

/**
 * D-reducibility: start from the ring colorings that extend directly, then
 * repeatedly add any ring coloring that Kempe chain swaps are certain to turn
 * into one already known to work. "Certain" means some pairing of the colors
 * works for every non-crossing arrangement of chains outside the ring, which
 * is at least as strict as what a real planar graph allows.
 */
function isDReducible(config: Configuration): boolean {
  const n = ringIndices(config).length;
  const patterns = ringColoringPatterns(n);
  const good = new Set(
    patterns.filter((p) => extendRingColoring(config, p) !== null).map(patternKey),
  );

  const fixableWith = (p: number[], [ab, cd]: [number[], number[]]): boolean => {
    const type = p.map((c) => (ab.includes(c) ? 0 : 1));
    const segment = new Array<number>(n).fill(0);
    if (type.some((t) => t !== type[0])) {
      let start = 0;
      while (type[start] === type[(start - 1 + n) % n]) start++;
      let s = -1;
      for (let q = 0; q < n; q++) {
        const i = (start + q) % n;
        if (q === 0 || type[i] !== type[(i - 1 + n) % n]) s++;
        segment[i] = s;
      }
    }
    const segmentTypes: number[] = [];
    segment.forEach((s, i) => {
      segmentTypes[s] = type[i];
    });

    return nonCrossingGroupings(segmentTypes).every((grouping) => {
      const blocks = Math.max(...grouping) + 1;
      for (let mask = 1; mask < 1 << blocks; mask++) {
        const swapped = p.map((c, i) => {
          if (!((mask >> grouping[segment[i]]) & 1)) return c;
          const pair = ab.includes(c) ? ab : cd;
          return pair[0] === c ? pair[1] : pair[0];
        });
        if (good.has(patternKey(swapped))) return true;
      }
      return false;
    });
  };

  let changed = true;
  while (changed) {
    changed = false;
    for (const p of patterns) {
      if (good.has(patternKey(p))) continue;
      if (COLOR_PAIRINGS.some((pairing) => fixableWith(p, pairing))) {
        good.add(patternKey(p));
        changed = true;
      }
    }
  }
  return good.size === patterns.length;
}

/** A wheel: one hub of the given degree inside a ring of that many vertices. */
function wheel(degree: number): Configuration {
  const ring = Array.from({ length: degree }, (_, i) => i + 1);
  return {
    name: `Degree-${degree} vertex`,
    description: '',
    vertices: [
      { x: 0, y: 0, isRing: false, label: 'v' },
      ...ring.map((i) => ({ x: i, y: 0, isRing: true, label: `r${i}` })),
    ],
    edges: [
      ...ring.map((to) => ({ from: 0, to })),
      ...ring.map((from, i) => ({ from, to: ring[(i + 1) % degree] })),
    ],
    ringColors: [],
  };
}

describe('ring coloring patterns', () => {
  it('counts colorings of a cycle up to renaming the colors', () => {
    expect(ringColoringPatterns(4)).toHaveLength(4);
    expect(ringColoringPatterns(5)).toHaveLength(10);
    expect(ringColoringPatterns(6)).toHaveLength(31);
    expect(ringColoringPatterns(7)).toHaveLength(91);
  });

  it('only produces proper colorings', () => {
    for (const p of ringColoringPatterns(7)) {
      p.forEach((c, i) => expect(c).not.toBe(p[(i + 1) % p.length]));
    }
  });
});

describe('extendRingColoring', () => {
  it('finds the leftover color for a degree-4 vertex', () => {
    expect(extendRingColoring(wheel(4), [0, 1, 2, 1])).toEqual([{ vertexIndex: 0, color: 3 }]);
  });

  it('returns null when the ring already uses all four colors around a vertex', () => {
    expect(extendRingColoring(wheel(4), [0, 1, 2, 3])).toBeNull();
  });

  it('rejects an improper ring coloring', () => {
    expect(extendRingColoring(wheel(4), [0, 0, 1, 2])).toBeNull();
  });
});

describe('D-reducibility check', () => {
  it('accepts a degree-4 vertex', () => {
    expect(isDReducible(wheel(4))).toBe(true);
  });

  it('rejects a lone degree-5 vertex, where Kempe’s argument breaks down', () => {
    expect(isDReducible(wheel(5))).toBe(false);
  });
});

describe.each(CONFIGURATIONS)('$name', (config) => {
  const ring = ringIndices(config);
  const inner = innerIndices(config);
  const deg = degrees(config);

  it('has a ring that is a cycle with no chords', () => {
    ring.forEach((v, i) => {
      for (let j = i + 1; j < ring.length; j++) {
        const consecutive = j === i + 1 || (i === 0 && j === ring.length - 1);
        expect(hasEdge(config, v, ring[j])).toBe(consecutive);
      }
    });
  });

  it('has no duplicate edges or loops', () => {
    const keys = config.edges.map(({ from, to }) => [from, to].sort((a, b) => a - b).join('-'));
    expect(new Set(keys).size).toBe(keys.length);
    config.edges.forEach(({ from, to }) => expect(from).not.toBe(to));
  });

  it('joins every ring vertex to the inside', () => {
    for (const v of ring) {
      expect(inner.some((u) => hasEdge(config, u, v))).toBe(true);
    }
  });

  it('starts from a proper ring coloring that uses valid colors', () => {
    expect(config.ringColors).toHaveLength(ring.length);
    config.ringColors.forEach((c, i) => {
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThan(NUM_COLORS);
      expect(c).not.toBe(config.ringColors[(i + 1) % ring.length]);
    });
  });

  it('animates to a coloring with no two adjacent vertices the same color', () => {
    const steps = extendRingColoring(config);
    expect(steps).not.toBeNull();
    expect(steps!.map((s) => s.vertexIndex).sort((a, b) => a - b)).toEqual(inner);

    const colors = config.vertices.map(() => -1);
    ring.forEach((v, i) => {
      colors[v] = config.ringColors[i];
    });
    for (const { vertexIndex, color } of steps!) colors[vertexIndex] = color;

    expect(colors.every((c) => c >= 0 && c < NUM_COLORS)).toBe(true);
    for (const { from, to } of config.edges) {
      expect(colors[from]).not.toBe(colors[to]);
    }
  });

  it('is reducible', () => {
    expect(isDReducible(config)).toBe(true);
  });

  it('has inner vertices of the degrees its name claims', () => {
    const innerDegrees = inner.map((v) => deg[v]);
    const expected: Record<string, number[]> = {
      'Degree-4 Vertex': [4],
      'Diamond Pair': [4, 4],
      'Birkhoff Diamond': [5, 5, 5, 5],
      'Degree-6 Vertex with Three Degree-5 Neighbors': [6, 5, 5, 5],
    };
    expect(innerDegrees).toEqual(expected[config.name]);
  });
});

describe('direct extension counts shown in the demo', () => {
  it('matches the known count for the Birkhoff diamond', () => {
    const birkhoff = CONFIGURATIONS.find((c) => c.name === 'Birkhoff Diamond')!;
    expect(countDirectExtensions(birkhoff)).toEqual({ extend: 16, total: 31 });
  });

  it('leaves some ring colorings needing Kempe swaps in every configuration', () => {
    for (const config of CONFIGURATIONS) {
      const { extend, total } = countDirectExtensions(config);
      expect(extend).toBeGreaterThan(0);
      expect(extend).toBeLessThan(total);
    }
  });
});
