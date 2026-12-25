'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { lookaheadAdder, rippleAdder, runCircuit, type Circuit, type GateKind } from '@/lib/logic/puzzles';
import { useJob } from '../shared/useJob';
import { Board, Caption, INK, Key, PixelSvg, Wide, plural, pressable } from '../shared/kit';

const KINDS: GateKind[] = ['and', 'or', 'xor', 'nand', 'nor', 'xnor'];
const SIGN: Record<GateKind, string> = { and: '∧', or: '∨', xor: '⊕', nand: '↑', nor: '↓', xnor: '↔' };
const NAME: Record<GateKind, string> = { and: 'and', or: 'or', xor: 'one, not both', nand: 'not both', nor: 'neither', xnor: 'equal' };
type Faults = Record<number, GateKind>;
const broken = (c: Circuit, f: Faults): Circuit => ({ ...c, gates: c.gates.map((g, i) => (f[i] ? { ...g, kind: f[i] } : g)) });
const number = (bits: readonly number[]) => bits.reduce((s, b, i) => s + b * 2 ** i, 0);

function Wiring({ c, input, faults, onPress, label, n }: { c: Circuit; input: readonly number[]; faults: Faults; onPress: (gate: number) => void; label: string; n: number }) {
  const wires = runCircuit(c, input);
  const depth = c.gates.reduce<number[]>((d, g) => [...d, 1 + Math.max(d[g.a], d[g.b])], Array(c.inputs).fill(0));
  const last = Math.max(...depth) + 1;
  const byColumn = new Map<number, number[]>();
  for (let i = c.inputs; i < depth.length; i++) byColumn.set(depth[i], [...(byColumn.get(depth[i]) ?? []), i]);
  const tallest = Math.max(c.inputs, ...[...byColumn.values()].map((x) => x.length));
  const H = Math.max(230, tallest * 34);
  return (
    <Wide label={label}>
      <div style={{ minWidth: Math.max(280, (last + 1) * 36) }}>
        <PixelSvg height={H} label={label}>
          {(w, h) => {
            const X = (d: number) => 24 + (d / last) * (w - 56);
            const order = [...Array(n).keys()].flatMap((i) => [i, n + i]).concat(2 * n);
            const at = (wire: number) => {
              if (wire < c.inputs) return { x: X(0), y: ((order.indexOf(wire) + 0.5) / c.inputs) * h };
              const col = byColumn.get(depth[wire])!;
              return { x: X(depth[wire]), y: ((col.indexOf(wire) + 0.5) / col.length) * h };
            };
            const ink = (wire: number) => (wires[wire] ? INK.yes : INK.no);
            const run = (from: number, to: { x: number; y: number }, k: string) => {
              const a = at(from);
              return <path key={k} d={`M${a.x},${a.y}C${a.x + (to.x - a.x) * 0.5},${a.y} ${a.x + (to.x - a.x) * 0.5},${to.y} ${to.x},${to.y}`} fill="none" stroke={ink(from)} strokeWidth={wires[from] ? 2.6 : 1.3} strokeDasharray={wires[from] ? undefined : '4 4'} opacity={wires[from] ? 0.9 : 0.5} />;
            };
            const exit = (i: number) => ({ x: w - 20, y: ((i + 0.5) / c.outputs.length) * h });
            return (
              <>
                {c.gates.flatMap((g, i) => {
                  const p = at(c.inputs + i);
                  return [run(g.a, { x: p.x, y: p.y - 5 }, `${i}a`), run(g.b, { x: p.x, y: p.y + 5 }, `${i}b`)];
                })}
                {c.outputs.map((o, i) => run(o, exit(i), `o${i}`))}
                {order.map((wire) => {
                  const p = at(wire);
                  return <g key={wire}><rect x={p.x - 17} y={p.y - 10} width={34} height={20} rx={4} fill={INK.background} stroke={ink(wire)} strokeWidth={1.5} /><text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11.5} fill={INK.text}>{wire === 2 * n ? 'in' : `${wire < n ? 'a' : 'b'}${(wire % n) + 1}`} {wires[wire]}</text></g>;
                })}
                {c.gates.map((g, i) => {
                  const p = at(c.inputs + i);
                  const bad = !!faults[i];
                  return (
                    <g key={i} {...pressable(`Gate ${i + 1}, ${NAME[g.kind]}${bad ? ', changed' : ''}. Press to change it.`, () => onPress(i))}>
                      <circle cx={p.x} cy={p.y} r={17} fill="transparent" />
                      <circle cx={p.x} cy={p.y} r={12} fill={wires[c.inputs + i] ? INK.yes : INK.background} stroke={bad ? INK.bad : ink(c.inputs + i)} strokeWidth={bad ? 4 : 1.8} />
                      <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={wires[c.inputs + i] ? INK.background : INK.text}>{SIGN[g.kind]}</text>
                    </g>
                  );
                })}
                {c.outputs.map((o, i) => <g key={i}><rect x={exit(i).x - 11} y={exit(i).y - 12} width={24} height={24} rx={5} fill={wires[o] ? INK.yes : INK.background} stroke={ink(o)} strokeWidth={2} /><text x={exit(i).x + 1} y={exit(i).y + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={wires[o] ? INK.background : INK.text}>{wires[o]}</text></g>)}
              </>
            );
          }}
        </PixelSvg>
      </div>
    </Wide>
  );
}

export function TwoAdders() {
  const [n, setN] = useState(3);
  const [a, setA] = useState(5);
  const [b, setB] = useState(3);
  const [carry, setCarry] = useState(0);
  const [faults, setFaults] = useState<[Faults, Faults]>([{}, { 14: 'and' }]);
  const plain = useMemo(() => [rippleAdder(n), lookaheadAdder(n)] as const, [n]);
  const circuits = useMemo(() => [broken(plain[0], faults[0]), broken(plain[1], faults[1])] as const, [plain, faults]);
  const top = 2 ** n - 1;
  const [x, y] = [Math.min(a, top), Math.min(b, top)];
  const input = [...Array.from({ length: n }, (_, i) => (x >> i) & 1), ...Array.from({ length: n }, (_, i) => (y >> i) & 1), carry];
  const { state, start } = useJob('compare');
  const key = JSON.stringify([n, faults]);
  const asked = state?.key === key ? state : null;
  const answer = asked?.value;
  const outs = circuits.map((c) => {
    const w = runCircuit(c, input);
    return number(c.outputs.map((o) => w[o]));
  });
  const counted = Object.keys(faults[0]).length + Object.keys(faults[1]).length;
  const press = (which: 0 | 1) => (gate: number) => {
    const old = plain[which].gates[gate].kind;
    const now = faults[which][gate] ?? old;
    const next = KINDS[(KINDS.indexOf(now) + 1) % KINDS.length];
    const mine = { ...faults[which] };
    if (next === old) delete mine[gate];
    else mine[gate] = next;
    setFaults(which ? [faults[0], mine] : [mine, faults[1]]);
  };
  const plant = () => {
    const which = Math.random() < 0.5 ? 0 : 1;
    const gate = Math.floor(Math.random() * plain[which].gates.length);
    const kinds = KINDS.filter((k) => k !== plain[which].gates[gate].kind);
    const f: Faults = { [gate]: kinds[Math.floor(Math.random() * kinds.length)] };
    setFaults(which ? [{}, f] : [f, {}]);
  };
  // Show the input that the solver found as soon as it arrives.
  const found = answer?.input;
  useEffect(() => {
    if (!found) return;
    const m = (found.length - 1) / 2;
    setA(number(found.slice(0, m)));
    setB(number(found.slice(m, 2 * m)));
    setCarry(found[2 * m]);
  }, [found]);
  return (
    <DemoFrame>
      <Board>
        <div className="space-y-3">
          <Caption>First design: each column waits for the carry of the one before. Its answer: <strong style={{ color: outs[0] === x + y + carry ? INK.good : INK.bad }}>{outs[0]}</strong></Caption>
          <Wiring c={circuits[0]} input={input} faults={faults[0]} onPress={press(0)} label="Adder that passes the carry along" n={n} />
          <Caption>Second design: every carry is worked out at once. Its answer: <strong style={{ color: outs[1] === x + y + carry ? INK.good : INK.bad }}>{outs[1]}</strong></Caption>
          <Wiring c={circuits[1]} input={input} faults={faults[1]} onPress={press(1)} label="Adder that works the carries out ahead" n={n} />
        </div>
        <Key items={[[INK.yes, '1: solid wire'], [INK.no, '0: dashed wire'], [INK.bad, 'a gate you changed']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={asked?.status === 'running'} onClick={() => start(key, { p: circuits[0], q: circuits[1] })}>Do they ever disagree?</ActionButton>
          <ActionButton onClick={plant}>Hide a fault somewhere</ActionButton>
          <ActionButton disabled={!counted} onClick={() => setFaults([{}, {}])}>Repair every gate</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="First number, a" value={x} min={0} max={top} onValueChange={setA} />
          <LabeledSlider label="Second number, b" value={y} min={0} max={top} onValueChange={setB} />
          <LabeledSlider label="Carry in" value={carry} min={0} max={1} onValueChange={setCarry} />
          <LabeledSlider label="Bits in each number" value={n} min={1} max={5} onValueChange={(k) => { setN(k); setFaults([{}, {}]); }} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={x + y + carry} label="the right answer" />
          <DemoStat value={`${plain[0].gates.length}, ${plain[1].gates.length}`} label="gates in each design" />
          <DemoStat value={(2 ** (2 * n + 1)).toLocaleString('en-US')} label="possible inputs" />
        </div>
        <DemoCallout tone={answer?.status === 'same' ? 'emerald' : answer?.status === 'different' ? 'rose' : undefined}>
          {asked?.status === 'failed' ? <>The search broke down. Please try again.</> : asked && !answer ? <>Searching …</> : answer?.status === 'same' ? <>They never disagree. The solver proved it with {plural(answer.answer.conflicts, 'clash', 'clashes')} instead of trying every input.{counted ? ' Your changes made no difference to any answer.' : ''}</> : answer?.status === 'different' ? <>Yes. Here is an input where they differ, found among {(2 ** (2 * n + 1)).toLocaleString('en-US')}. The sliders are set to it now.</> : answer ? <>The solver gave up without an answer.</> : outs[0] !== outs[1] ? <>On this input the designs already disagree.</> : <>On this input both say {outs[0]}. That proves little: there are {(2 ** (2 * n + 1)).toLocaleString('en-US')} inputs. {counted ? `And ${plural(counted, 'gate has', 'gates have')} been changed.` : 'Press a gate to change what it does.'}</>}
        </DemoCallout>
        <DemoNote>The question handed to the solver is: “Is there an input on which some output differs?” If there is none, the circuits are the same function. Chip makers check designs this way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
