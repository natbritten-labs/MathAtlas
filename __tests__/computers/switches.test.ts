import { describe, expect, it } from 'vitest';
import {
  cmosGate,
  compoundCost,
  complementaryStage,
  conducts,
  dual,
  evalExpr,
  evalStages,
  exprText,
  flipTop,
  layoutNet,
  parseExpr,
  pathNodes,
  pullDownOf,
  seriesDepth,
  stageInputs,
  stageValue,
  switches,
  transistorCount,
  type Expr,
  type Inputs,
  type SwitchNet,
} from '@/lib/computers/switches';

const n = (name: string, id: string): SwitchNet => ({ kind: 'switch', id, type: 'n', literal: { name, negated: false } });
const rows = (vars: string[]): Inputs[] =>
  Array.from({ length: 1 << vars.length }, (_, r) => Object.fromEntries(vars.map((v, k) => [v, ((r >> (vars.length - 1 - k)) & 1) as 0 | 1])));

describe('switch networks', () => {
  it('series is AND and parallel is OR', () => {
    const s: SwitchNet = { kind: 'series', id: 's', parts: [n('A', 'a'), n('B', 'b')] };
    const p: SwitchNet = { kind: 'parallel', id: 'p', parts: [n('A', 'a'), n('B', 'b')] };
    for (const r of rows(['A', 'B'])) {
      expect(conducts(s, r)).toBe(r.A === 1 && r.B === 1);
      expect(conducts(p, r)).toBe(r.A === 1 || r.B === 1);
    }
  });

  it('p-type switches close on 0, and complemented literals invert', () => {
    expect(conducts({ kind: 'switch', id: 'x', type: 'p', literal: { name: 'A', negated: false } }, { A: 0 })).toBe(true);
    expect(conducts({ kind: 'switch', id: 'x', type: 'n', literal: { name: 'A', negated: true } }, { A: 0 })).toBe(true);
    expect(conducts({ kind: 'switch', id: 'x', type: 'p', literal: { name: 'A', negated: true } }, { A: 0 })).toBe(false);
  });

  it('the path holds exactly the conducting branches', () => {
    const net: SwitchNet = { kind: 'series', id: 's', parts: [n('A', 'a'), { kind: 'parallel', id: 'p', parts: [n('B', 'b'), n('C', 'c')] }] };
    expect([...pathNodes(net, { A: 1, B: 0, C: 1 })].sort()).toEqual(['a', 'c', 'p', 's']);
    expect(pathNodes(net, { A: 0, B: 1, C: 1 }).size).toBe(0);
  });

  it('the dual conducts exactly when the original does not (with switch types swapped)', () => {
    const net: SwitchNet = { kind: 'series', id: 's', parts: [n('A', 'a'), { kind: 'parallel', id: 'p', parts: [n('B', 'b'), n('C', 'c')] }] };
    const d = dual(net);
    expect(d.kind).toBe('parallel');
    for (const r of rows(['A', 'B', 'C'])) expect(conducts(d, r)).toBe(!conducts(net, r));
  });

  it('measures series depth', () => {
    const net: SwitchNet = { kind: 'series', id: 's', parts: [n('A', 'a'), { kind: 'parallel', id: 'p', parts: [n('B', 'b'), { kind: 'series', id: 't', parts: [n('C', 'c'), n('D', 'd')] }] }] };
    expect(seriesDepth(net)).toBe(3);
    expect(seriesDepth(dual(net))).toBe(2);
  });
});

describe('CMOS gates', () => {
  const truth = (kind: Parameters<typeof cmosGate>[0], vars: string[]) => rows(vars).map((r) => evalStages(cmosGate(kind), r).values.Y);

  it('compute NOT, NAND, NOR, AND, OR and NAND3, never floating or shorted', () => {
    expect(truth('NOT', ['A'])).toEqual([1, 0]);
    expect(truth('NAND', ['A', 'B'])).toEqual([1, 1, 1, 0]);
    expect(truth('NOR', ['A', 'B'])).toEqual([1, 0, 0, 0]);
    expect(truth('AND', ['A', 'B'])).toEqual([0, 0, 0, 1]);
    expect(truth('OR', ['A', 'B'])).toEqual([0, 1, 1, 1]);
    expect(truth('NAND3', ['A', 'B', 'C'])).toEqual([1, 1, 1, 1, 1, 1, 1, 0]);
  });

  it('count transistors: 2, 4, 4, 6, 6, 6', () => {
    expect(['NOT', 'NAND', 'NOR', 'AND', 'OR', 'NAND3'].map((k) => transistorCount(cmosGate(k as 'NOT')))).toEqual([2, 4, 4, 6, 6, 6]);
    expect(stageInputs(cmosGate('AND'))).toEqual(['A', 'B']);
  });

  it('a NAND with a series pull-up floats, and a NOR with a parallel pull-up shorts', () => {
    const [nand] = cmosGate('NAND');
    const bad = { ...nand, pullUp: flipTop(nand.pullUp) };
    expect(rows(['A', 'B']).map((r) => stageValue(bad, r))).toEqual([1, 'Z', 'Z', 0]);
    const [nor] = cmosGate('NOR');
    const bad2 = { ...nor, pullUp: flipTop(nor.pullUp) };
    expect(rows(['A', 'B']).map((r) => stageValue(bad2, r))).toEqual([1, 'short', 'short', 0]);
  });
});

describe('expressions', () => {
  const ok = (t: string): Expr => {
    const r = parseExpr(t);
    if ('error' in r) throw new Error(r.error);
    return r.expr;
  };

  it('parses precedence, juxtaposition and complements', () => {
    expect(exprText(ok('A·B + C'))).toBe('A·B + C');
    expect(exprText(ok('a(b+c)'))).toBe('A·(B + C)');
    expect(exprText(ok("A'B + ¬C"))).toBe('A′·B + C′');
    expect(evalExpr(ok('A*B|C'), { A: 0, B: 1, C: 1 })).toBe(1);
  });

  it('rejects malformed input with a message', () => {
    for (const t of ['', 'A+', '(A', 'A)', 'Z', '¬(A+B)', '(A+B)\'', 'A$B', 'A'.repeat(13), 'x'.repeat(200)]) {
      const r = parseExpr(t);
      expect('error' in r).toBe(true);
    }
  });

  it('a compound gate computes NOT of its expression for every input', () => {
    for (const t of ['A·B + C', 'A·(B + C·D)', "A'·B + A·B'", 'A + B + C + D']) {
      const e = ok(t);
      const stage = complementaryStage('Y', pullDownOf(e));
      for (const r of rows(['A', 'B', 'C', 'D'])) expect(stageValue(stage, r)).toBe(evalExpr(e, r) ? 0 : 1);
    }
  });

  it('costs two transistors per literal, plus inverters', () => {
    expect(compoundCost(ok('A·B + C'))).toEqual({ compound: 6, separate: 14, inverters: 0, stack: 2 });
    expect(compoundCost(ok("A'·B + A·B'")).compound).toBe(12);
    expect(compoundCost(ok('A·B·C·D·E')).stack).toBe(5);
  });
});

describe('layout', () => {
  it('places every switch once inside the bounding box', () => {
    const net = pullDownOf((parseExpr('A·(B + C·D) + E') as { expr: Expr }).expr);
    const l = layoutNet(net);
    expect(l.switches.map((s) => s.id).sort()).toEqual(switches(net).map((s) => s.id).sort());
    for (const s of l.switches) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x + 1).toBeLessThanOrEqual(l.width + 1e-9);
      expect(s.y + 1).toBeLessThanOrEqual(l.height + 1e-9);
    }
    for (const w of l.wires) for (const v of [w.x1, w.x2, w.y1, w.y2]) expect(Number.isFinite(v)).toBe(true);
  });

  it('lights rail pieces only toward conducting branches', () => {
    const net: SwitchNet = { kind: 'parallel', id: 'p', parts: [n('A', 'a'), n('B', 'b')] };
    const l = layoutNet(net);
    const lit = pathNodes(net, { A: 1, B: 0 });
    const rail = l.wires.filter((w) => w.y1 === w.y2 && w.y1 === 0);
    const litRail = rail.filter((w) => w.lit.some((id) => lit.has(id)));
    expect(litRail.length).toBe(1);
    expect(Math.min(litRail[0].x1, litRail[0].x2)).toBe(0.5);
  });
});
