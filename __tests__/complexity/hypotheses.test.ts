import { describe, expect, it } from 'vitest';
import {
  EQUIVALENCE_EDGES,
  HYPOTHESES,
  WEB_EDGES,
  WEB_NODES,
  WEB_VIEWBOX,
  descendants,
  lostBounds,
  nodeById,
  rootsOf,
} from '@/lib/complexity/hypotheses';

describe('the fine-grained web', () => {
  it('has unique ids, complete cards and positions inside the view box', () => {
    const ids = WEB_NODES.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const n of WEB_NODES) {
      for (const field of [n.name, n.statement, n.best, n.lower, n.reference]) expect(field.length).toBeGreaterThan(3);
      expect(n.lines.length).toBeGreaterThan(0);
      expect(n.x).toBeGreaterThan(50);
      expect(n.x).toBeLessThan(WEB_VIEWBOX.width - 50);
      expect(n.y).toBeGreaterThan(20);
      expect(n.y).toBeLessThan(WEB_VIEWBOX.height - 20);
    }
  });

  it('has exactly the three source hypotheses, none depending on another', () => {
    const hyps = WEB_NODES.filter((n) => n.kind === 'hypothesis').map((n) => n.id).sort();
    expect(hyps).toEqual([...HYPOTHESES].sort());
    for (const h of HYPOTHESES) {
      expect(WEB_EDGES.some(([, b]) => b === h)).toBe(false);
      for (const g of HYPOTHESES) if (g !== h) expect(descendants(h).has(g)).toBe(false);
    }
  });

  it('edges join existing nodes, and every problem rests on exactly one hypothesis', () => {
    for (const [a, b] of WEB_EDGES) {
      expect(nodeById(a)).toBeDefined();
      expect(nodeById(b)?.kind).toBe('problem');
    }
    for (const n of WEB_NODES.filter((x) => x.kind === 'problem')) expect(rootsOf(n.id)).toHaveLength(1);
    for (const key of EQUIVALENCE_EDGES) {
      const [a, b] = key.split('-');
      expect(WEB_EDGES.some(([x, y]) => x === a && y === b)).toBe(true);
    }
  });

  it('is acyclic', () => {
    for (const n of WEB_NODES) expect(descendants(n.id).has(n.id)).toBe(false);
  });

  it('SETH holds down OV and, through it, the string and graph problems', () => {
    expect([...descendants('seth')].sort()).toEqual(['diameter', 'edit', 'frechet', 'lcs', 'ov']);
    expect(rootsOf('edit')).toEqual(['seth']);
    expect(rootsOf('collinear')).toEqual(['threesum']);
  });

  it('assuming a hypothesis false removes exactly its dependents’ bounds', () => {
    expect(lostBounds(new Set())).toEqual(new Set());
    expect(lostBounds(new Set(['threesum']))).toEqual(new Set(['collinear']));
    expect(lostBounds(new Set(['seth'])).size).toBe(5);
    // the OV hypothesis can outlive SETH
    expect(lostBounds(new Set(['seth']), true).size).toBe(0);
    expect(lostBounds(new Set(['seth', 'apsp']), true)).toEqual(descendants('apsp'));
  });
});
