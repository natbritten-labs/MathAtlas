import { describe, expect, it } from 'vitest';
import { THEOREMS, checkProof, findTheorem, typedLine } from '@/lib/proofs/proof-builder';

const lines = (id: string, ids: string[]) => {
  const t = findTheorem(id);
  return ids.map((x) => t.pool.find((l) => l.id === x)!);
};

describe('The direct-proof checker', () => {
  it('accepts every model proof', () => {
    for (const t of THEOREMS) {
      const r = checkProof(t, lines(t.id, t.model));
      expect(r.complete).toBe(true);
      expect(r.lines.every((l) => l.status === 'ok')).toBe(true);
    }
  });

  it('catches a wrong expansion with the true expansion', () => {
    const t = findTheorem('odd-product');
    const r = checkProof(t, lines(t.id, ['assume', 'def', 'sub', 'wrong']));
    expect(r.lines[3].status).toBe('error');
    expect(r.lines[3].message).toContain('4ab + 2a + 2b + 1');
  });

  it('refuses to assume the conclusion, or to reuse a letter', () => {
    const t = findTheorem('odd-product');
    expect(checkProof(t, lines(t.id, ['assume-goal'])).lines[0].status).toBe('error');
    expect(checkProof(t, lines(t.id, ['assume', 'def-same'])).lines[1].status).toBe('error');
    const d = findTheorem('divides-transitive');
    expect(checkProof(d, lines(d.id, ['assume', 'def-same'])).lines[1].message).toMatch(/letter k/);
  });

  it('needs the form shown before concluding', () => {
    const t = findTheorem('odd-product');
    const r = checkProof(t, lines(t.id, ['assume', 'def', 'sub', 'expand', 'conclude']));
    expect(r.lines[4].status).toBe('error');
    expect(r.complete).toBe(false);
  });

  it('flags examples and algebra before the definitions', () => {
    const t = findTheorem('three-consecutive');
    const r = checkProof(t, lines(t.id, ['ex', 'sum']));
    expect(r.lines[0].status).toBe('warning');
    expect(r.lines[1].status).toBe('error');
  });

  it('checks typed lines symbolically', () => {
    const t = findTheorem('odd-product');
    const base = lines(t.id, ['assume', 'def', 'sub']);
    const good = checkProof(t, [...base, typedLine('= 2(2ab + a + b) + 1', 0), ...lines(t.id, ['conclude'])]);
    expect(good.complete).toBe(true);
    const bad = checkProof(t, [...base, typedLine('= 2(2ab + a) + 1', 0)]);
    expect(bad.lines[3].status).toBe('error');
    const unknown = checkProof(t, [...base, typedLine('= 2z', 0)]);
    expect(unknown.lines[3].message).toMatch(/not been introduced/);
    const junk = checkProof(t, [...base, typedLine('1/0', 0)]);
    expect(junk.lines[3].status).toBe('error');
  });

  it('rejects, without throwing, a typed line that outgrows the limits once definitions are substituted', () => {
    const t = findTheorem('odd-product');
    const base = lines(t.id, ['assume', 'def']);
    for (const text of ['(mn)^20', '(m + n)^30']) {
      const r = checkProof(t, [...base, typedLine(text, 0)]);
      expect(r.lines[2].status).toBe('error');
      expect(r.lines[2].message).toMatch(/Too large to expand/);
      expect(r.complete).toBe(false);
    }
  });
});
