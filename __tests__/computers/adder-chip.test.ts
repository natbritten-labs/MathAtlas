import { describe, expect, it } from 'vitest';
import { adderChip, arrivals, GATE_TICKS, padNet, type Layer, type Shape } from '@/lib/computers/adder-chip';
import { adderTransition } from '@/lib/computers/adders';
import { busValue, readBus, rippleCarryAdder } from '@/lib/computers/circuits';
import { evaluate, LogicSim, validateCircuit } from '@/lib/computers/logic';

const BITS = 4;
const chip = adderChip(BITS);

/** Which layers a contact or via joins. Silicon is handled apart, because gate lines cut it. */
const JOINS: Partial<Record<Layer, [Layer[], Layer]>> = {
  contact: [['poly', 'n', 'p'], 'm1'], via1: [['m1'], 'm2'], via2: [['m2'], 'm3'], via3: [['m3'], 'm4'],
};
const meet = (a: Shape, b: Shape) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/**
 * Read the circuit back from the rectangles alone, as a chip designer’s checker does: cut the
 * silicon where gate lines cross it, then join everything that touches. The names on the shapes
 * are not used to join anything.
 */
function extract(shapes: Shape[]) {
  const poly = shapes.filter((s) => s.layer === 'poly');
  const pieces: Shape[] = shapes.filter((s) => !['n', 'p', 'well'].includes(s.layer));
  const channels: { type: 'n' | 'p'; gate: Shape; left: Shape; right: Shape }[] = [];
  for (const strip of shapes.filter((s) => s.layer === 'n' || s.layer === 'p')) {
    const lines = poly.filter((l) => meet(l, strip)).sort((a, b) => a.x0 - b.x0);
    const parts = [...lines, null].map((line, i) => ({ ...strip, x0: i ? lines[i - 1].x1 : strip.x0, x1: line ? line.x0 : strip.x1 }));
    pieces.push(...parts);
    lines.forEach((gate, i) => {
      // A gate line has to cross the whole strip to switch it
      expect(gate.y0 < strip.y0 && gate.y1 > strip.y1).toBe(true);
      channels.push({ type: strip.layer as 'n' | 'p', gate, left: parts[i], right: parts[i + 1] });
    });
  }
  const parent = pieces.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  pieces.forEach((a, i) => pieces.forEach((b, j) => {
    const join = JOINS[a.layer];
    const touching = a.layer === b.layer || (join && (join[0].includes(b.layer) || join[1] === b.layer));
    if (i !== j && touching && meet(a, b)) parent[find(i)] = find(j);
  }));
  const node = (s: Shape) => find(pieces.indexOf(s));
  return { pieces, node, transistors: channels.map((c) => ({ type: c.type, gate: node(c.gate), left: node(c.left), right: node(c.right) })) };
}

const found = extract(chip.shapes);
/** The extracted node under a pad */
const at = (id: string) => {
  const p = chip.pads.find((q) => q.id === id)!;
  return found.node(found.pieces.find((s) => s.layer === 'm4' && s.x0 < p.x && s.x1 > p.x && s.y0 < p.y && s.y1 > p.y)!);
};
const powered = (net: string) => {
  const rails = found.pieces.filter((s) => s.layer === 'm1' && s.net === net && s.x1 - s.x0 > chip.width - 0.01);
  expect(rails).toHaveLength(2);
  expect(new Set(rails.map(found.node)).size).toBe(1);
  return found.node(rails[0]);
};

/** Work the bare transistors as switches until nothing changes. Throws if power meets ground. */
function switchLevel(a: number, b: number): number {
  const [vdd, gnd] = [powered('VDD'), powered('GND')];
  const value = new Map<number, 0 | 1>([[vdd, 1], [gnd, 0]]);
  for (let i = 0; i < BITS; i++) { value.set(at(`A${i}`), ((a >> i) & 1) as 0 | 1); value.set(at(`B${i}`), ((b >> i) & 1) as 0 | 1); }
  for (let changed = true; changed;) {
    changed = false;
    for (const t of found.transistors) {
      if (value.get(t.gate) !== (t.type === 'n' ? 1 : 0)) continue;
      const [l, r] = [value.get(t.left), value.get(t.right)];
      if (l !== undefined && r !== undefined && l !== r) throw new Error('short circuit');
      if (l !== undefined && r === undefined) { value.set(t.right, l); changed = true; }
      if (r !== undefined && l === undefined) { value.set(t.left, r); changed = true; }
    }
  }
  let sum = 0;
  for (let i = 0; i <= BITS; i++) { const v = value.get(at(`S${i}`)); expect(v).toBeDefined(); sum += v! << i; }
  return sum;
}

describe('the adder drawn as a chip', () => {
  it('adds every pair of numbers when its bare rectangles are read as transistors and wires', () => {
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) expect(switchLevel(a, b)).toBe(a + b);
  });

  it('joins each signal into one piece of wiring, and never two signals together', () => {
    const nodeOf = new Map<string, Set<number>>();
    const netOf = new Map<number, Set<string>>();
    for (const s of found.pieces) {
      if (!s.net) continue;
      const k = found.node(s);
      nodeOf.set(s.net, (nodeOf.get(s.net) ?? new Set()).add(k));
      netOf.set(k, (netOf.get(k) ?? new Set()).add(s.net));
    }
    for (const [net, nodes] of nodeOf) expect([net, nodes.size]).toEqual([net, 1]);
    for (const nets of netOf.values()) expect([...nets]).toHaveLength(1);
    // Every wire carries a signal of the simulated circuit, and every signal has a wire
    const signals = chip.circuit.gates.filter((g) => g.kind !== 'OUTPUT').map((g) => g.id);
    expect(new Set([...nodeOf.keys()].filter((n) => n !== 'VDD'))).toEqual(new Set(signals));
  });

  it('leaves room between different wires of one layer', () => {
    const wires = chip.shapes.filter((s) => s.net && !s.layer.startsWith('via') && s.layer !== 'contact');
    for (const a of wires) for (const b of wires) {
      if (a.layer !== b.layer || a.net === b.net) continue;
      expect(Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1)).toBeGreaterThan(0.1);
    }
  });

  it('follows every signal from where it is made to every part of its wiring', () => {
    const reached = arrivals(chip);
    chip.shapes.forEach((s, i) => {
      const r = reached[i];
      expect(Boolean(r)).toBe(s.net !== '');
      if (r) expect(r.x > s.x0 && r.x < s.x1 && r.y > s.y0 && r.y < s.y1).toBe(true);
    });
    // A signal can only arrive at a gate line after it has travelled, and no path beats a straight one
    for (const [i, s] of chip.shapes.entries()) {
      if (s.layer !== 'poly') continue;
      const sources = chip.shapes.map((t, k) => ({ t, r: reached[k] })).filter(({ t, r }) => t.net === s.net && r?.far === 0);
      const straight = Math.min(...sources.map(({ r }) => Math.abs(r!.x - reached[i]!.x) + Math.abs(r!.y - reached[i]!.y)));
      expect(reached[i]!.far).toBeGreaterThan(0);
      expect(reached[i]!.far).toBeGreaterThanOrEqual(straight - 1e-9);
    }
  });

  it('has as many transistors as the gates need', () => {
    // Six for an AND or an OR, and twelve for this exclusive or, of which each place has two
    expect(found.transistors).toHaveLength(BITS * (3 * 6 + 2 * 12));
    expect(chip.transistors).toHaveLength(found.transistors.length);
  });

  it('simulates in step with the adder of the lessons', () => {
    expect(validateCircuit(chip.circuit)).toBeNull();
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
      const values = evaluate(chip.circuit, { ...busValue('A', BITS, a), ...busValue('B', BITS, b) });
      expect(readBus((id) => values.get(padNet(id, BITS))!, 'S', BITS + 1)).toBe(BigInt(a + b));
    }
    const sim = new LogicSim(chip.circuit, { record: true });
    for (const [id, v] of Object.entries({ ...busValue('A', BITS, 15), ...busValue('B', BITS, 0) })) sim.set(id, v);
    sim.run();
    const start = sim.time + 1;
    sim.set('B0', 1, start);
    sim.run();
    const zero = BigInt(0);
    const slow = adderTransition(rippleCarryAdder(BITS), BITS, [BigInt(15), zero, 0], [BigInt(15), BigInt(1), 0]);
    for (const net of ['fa0_c', 'fa1_c', 'fa2_c', 'fa3_c', 'fa3_s']) {
      const events = sim.history![sim.ids.indexOf(net)].filter((e) => e.time >= start);
      expect(events.map((e) => [(e.time - start) / GATE_TICKS, e.value])).toEqual(slow.history.get(net)!.map((e) => [e.time, e.value]));
    }
  });
});
