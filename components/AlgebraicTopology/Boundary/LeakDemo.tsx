'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { arrow, Callout, disc, INK, Key, label, Legend, line, signed, Stage, useRunning, useSimLoop } from '../shared/kit';

const P: [number, number][] = [[0.1, 0.5], [0.3, 0.14], [0.32, 0.6], [0.3, 0.9], [0.55, 0.32], [0.6, 0.78], [0.78, 0.12], [0.9, 0.52], [0.8, 0.88]];
const E: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 4], [2, 3], [2, 4], [2, 5], [3, 5], [4, 5], [4, 6], [4, 7], [5, 7], [5, 8], [6, 7], [7, 8]];
/** A tree reaching every junction; each pipe left over closes one loop. */
const TREE = ((): Set<number> => {
  const seen = new Set([0]);
  const t = new Set<number>();
  for (const v of seen) E.forEach(([a, b], e) => {
    const w = a === v ? b : b === v ? a : -1;
    if (w < 0 || seen.has(w)) return;
    seen.add(w);
    t.add(e);
  });
  return t;
})();
const pathTo = (from: number, to: number): [number, number][] => {
  const via = new Map<number, [number, number]>([[from, [-1, 0]]]);
  const queue = [from];
  for (const v of queue) for (const e of TREE) {
    const [a, b] = E[e];
    const w = a === v ? b : b === v ? a : -1;
    if (w < 0 || via.has(w)) continue;
    via.set(w, [e, a === v ? 1 : -1]);
    queue.push(w);
  }
  const out: [number, number][] = [];
  for (let v = to; v !== from; ) {
    const [e, s] = via.get(v)!;
    out.push([e, s]);
    v = s > 0 ? E[e][0] : E[e][1];
  }
  return out;
};
const LOOPS = E.flatMap(([a, b], e) => (TREE.has(e) ? [] : [{ pipe: e, sides: [[e, 1] as [number, number], ...pathTo(b, a)] }]));
const START = [2, 1, 0, 0, 2, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0];
/** Water in pipes: a chain is a flow, its boundary is the leak at every junction. */
export function LeakDemo() {
  const [flow, setFlow] = useState(START);
  const [mode, setMode] = useState<'pipe' | 'loop'>('pipe');
  const [parts, setParts] = useState(false);
  const [running, setRunning] = useRunning();
  const [time, setTime] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState(0);
  useSimLoop((dt) => setTime((t) => t + dt), running, box);
  const leak = useMemo(() => {
    const out = P.map(() => 0);
    E.forEach(([a, b], e) => {
      out[a] -= flow[e];
      out[b] += flow[e];
    });
    return out;
  }, [flow]);
  const tight = leak.every((v) => v === 0);
  const add = (list: readonly (readonly [number, number])[], k = 1) => setFlow((f) => {
    const next = f.slice();
    for (const [e, s] of list) next[e] += s * k;
    return next.every((v) => Math.abs(v) <= 6) ? next : f;
  });
  const seal = () => setFlow((f) => {
    // The pipes outside the tree keep their flow; those of the tree take what is needed to stop every leak.
    const next = f.map((v, e) => (TREE.has(e) ? 0 : v));
    LOOPS.forEach((l) => l.sides.slice(1).forEach(([e, s]) => (next[e] += s * f[l.pipe])));
    return next;
  });
  const nearest = (x: number, y: number, w: number, h: number) => {
    const d = E.map(([a, b]) => {
      const [p, q] = [[P[a][0] * w, P[a][1] * h], [P[b][0] * w, P[b][1] * h]];
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy);
    });
    const e = d.indexOf(Math.min(...d));
    return d[e] < 26 ? e : -1;
  };
  const press = (e: number, back: boolean) => {
    const k = back ? -1 : 1;
    if (mode === 'pipe') return add([[e, k]]);
    const l = LOOPS.find((x) => x.pipe === e) ?? LOOPS.find((x) => x.sides.some(([f]) => f === e))!;
    add(l.sides, k);
  };
  const [back, setBack] = useState(false);
  const coefficients = LOOPS.map((l) => flow[l.pipe]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`A network of pipes. ${tight ? 'Nothing leaks.' : `${leak.filter(Boolean).length} junctions leak.`} Arrow keys choose a pipe, space sends water through it.`}
          height={(w) => Math.min(460, Math.max(310, w * 0.56))}
          draw={(ctx, w, h) => {
            const at = (v: number): [number, number] => [P[v][0] * w, P[v][1] * h];
            E.forEach(([a, b], e) => {
              const f = flow[e];
              const [p, q] = f < 0 ? [at(b), at(a)] : [at(a), at(b)];
              const extra = !TREE.has(e);
              if (e === cursor) line(ctx, ...p, ...q, 'rgba(248, 250, 252, 0.25)', 18);
              line(ctx, ...p, ...q, parts && extra ? '#6b21a8' : '#26324a', 7 + 2 * Math.abs(f));
              if (!f) return;
              const m = (t: number): [number, number] => [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
              const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
              const beads = Math.max(2, Math.round(long / 26));
              for (let i = 0; i < beads; i++) disc(ctx, ...m(((i + ((time * 22 * Math.abs(f)) / long) * beads) % beads) / beads), 2.6 + 0.4 * Math.abs(f), INK.hollow);
              arrow(ctx, ...m(0.48), ...m(0.56), INK.loop, 1, 11);
              label(ctx, String(Math.abs(f)), m(0.4)[0], m(0.4)[1] - 12, INK.loop, 'center');
            });
            P.forEach((_, v) => {
              const [x, y] = at(v);
              const d = leak[v];
              if (d) disc(ctx, x, y, 12 + 3 * Math.sqrt(Math.abs(d)) + 1.5 * Math.sin(4 * time + v), d > 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(251, 146, 60, 0.4)');
              disc(ctx, x, y, 8, d ? (d > 0 ? INK.hollow : INK.wrong) : INK.fill);
              if (d) label(ctx, signed(d, true), x, y - 24, d > 0 ? INK.hollow : INK.wrong, 'center', '600 14px ui-sans-serif, system-ui');
            });
          }}
          pointer={{
            start: (x, y, w, h) => {
              const e = nearest(x, y, w, h);
              if (e >= 0) {
                setCursor(e);
                press(e, back);
              }
              return null;
            },
            move: () => {},
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setCursor((cursor + 1) % E.length);
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setCursor((cursor + E.length - 1) % E.length);
            else if (e.key === ' ' || e.key === 'Enter') press(cursor, back);
            else return;
            e.preventDefault();
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="A tap sends water" value={mode} onValueChange={setMode} options={[{ value: 'pipe', label: 'Tap: one pipe' }, { value: 'loop', label: 'Tap: a whole loop' }]} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={back} onPressedChange={setBack}>Send it the other way</ToggleButton>
          <ToggleButton pressed={parts} onPressedChange={setParts}>Show the pipes that count</ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={tight} onClick={seal}>Stop the leaks</ActionButton>
          <ActionButton onClick={() => setFlow(E.map(() => 0))}>Empty the pipes</ActionButton>
          <ActionButton onClick={() => setRunning(!running)}>{running ? 'Hold still' : 'Let it run'}</ActionButton>
        </div>
        <Legend><Key colour={INK.hollow} dot>water piles up</Key><Key colour={INK.wrong} dot>water has to come from outside</Key><Key colour={INK.fill} dot>as much in as out</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={leak.filter(Boolean).length} label="junctions where the boundary is not zero" alarming={!tight} />
          <DemoStat value={LOOPS.length} label={`independent loops = ${E.length} pipes − ${P.length} junctions + 1`} tone="amber" />
        </div>
        <Callout>{tight ? `No junction leaks. The flow is a cycle, and it is a sum of the ${LOOPS.length} basic loops, taken ${coefficients.map((v) => signed(v)).join(', ')} times.` : `What runs in minus what runs out: ${leak.filter(Boolean).map((v) => signed(v, true)).join(', ')}. These always add up to 0, because every pipe takes from one end what it brings to the other.`}</Callout>
        <DemoNote>The violet pipes are those outside a tree that reaches every junction. Their flows can be chosen freely, and the tree then has only one way to stop all leaks. This is Kirchhoff’s analysis of electric networks from 1847, half a century before homology.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
