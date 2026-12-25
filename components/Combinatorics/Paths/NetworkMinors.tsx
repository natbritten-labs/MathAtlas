'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/combinatorics/random';
import { apartRoutes, networkMatrix, smallDeterminant, threeLineNetwork } from '@/lib/combinatorics/walkers';
import { DemoCallout, INK, Stage, Words, clamp, several, tint } from '../shared/kit';

const START = [1, 2, 1, 2, 1, 1, 1, 1, 2];
const CHOICES: { rows: number[]; cols: number[] }[] = [1, 2, 3].flatMap((size) => {
  const sets = [1, 2, 4, 3, 5, 6, 7].map((m) => [0, 1, 2].filter((i) => m & (1 << i))).filter((s) => s.length === size);
  return sets.flatMap((rows) => sets.map((cols) => ({ rows, cols })));
});
const same = (a: readonly number[], b: readonly number[]) => a.join() === b.join();
const num = (v: number) => (Number.isInteger(v) ? String(v) : Number(v.toFixed(2)).toString());

/** A network of roads with weights. Every minor of its matrix is a sum over routes that do not touch, so none can be negative. */
export function NetworkMinors() {
  const [weights, setWeights] = useState<readonly number[]>(START);
  const [rows, setRows] = useState<readonly number[]>([1, 2]);
  const [cols, setCols] = useState<readonly number[]>([1, 2]);
  const [which, setWhich] = useState(0);
  const [held, setHeld] = useState(1);
  const rng = useRef(makeRng(4));
  const net = useMemo(() => threeLineNetwork(weights), [weights]);
  const matrix = useMemo(() => networkMatrix(net), [net]);
  const families = useMemo(() => apartRoutes(net, rows, cols), [net, rows, cols]);
  const minor = smallDeterminant(rows.map((r) => cols.map((c) => matrix[r][c])));
  const now = families.length ? families[which % families.length] : null;
  const adjustable = net.roads.map((r, i) => ({ ...r, i })).filter((r) => !r.fixed);
  // The slanting roads and the three in the middle, in the order of `weights`.
  const order = [...adjustable.filter((r) => net.spots[r.from][1] !== net.spots[r.to][1]).slice(0, 3), ...adjustable.filter((r) => net.spots[r.from][1] === net.spots[r.to][1]), ...adjustable.filter((r) => net.spots[r.from][1] !== net.spots[r.to][1]).slice(3)];
  const set = (n: number, v: number) => setWeights(weights.map((x, i) => (i === n ? clamp(Math.round(v * 2) / 2, 0.5, 5) : x)));
  const choose = (r: readonly number[], c: readonly number[]) => {
    setRows(r);
    setCols(c);
    setWhich(0);
  };
  const toggle = (list: readonly number[], v: number) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v].sort((a, b) => a - b));
  const pick = (side: 'rows' | 'cols', v: number) => {
    // Keep as many starts as ends: the other side gives way.
    const mine = toggle(side === 'rows' ? rows : cols, v);
    if (!mine.length) return;
    const theirs = side === 'rows' ? cols : rows;
    const fitted = theirs.length > mine.length ? theirs.slice(0, mine.length) : theirs.length < mine.length ? [0, 1, 2].filter((x) => theirs.includes(x) || (x === [0, 1, 2].find((y) => !theirs.includes(y)))).slice(0, mine.length) : theirs;
    choose(side === 'rows' ? mine : fitted, side === 'rows' ? fitted : mine);
  };
  const from = useRef(0);
  const view = useRef<(i: number) => [number, number]>(() => [0, 0]);
  return (
    <DemoFrame>
      <Stage<{ n: number; y: number }>
        height={(w) => (w < 480 ? 270 : 330)}
        label={`A network of three lines with nine roads of adjustable weight: ${weights.map(num).join(', ')}`}
        drag={{
          start: (x, y) => {
            let best = -1;
            let near = 26;
            order.forEach((r, n) => {
              const [a, b] = [view.current(r.from), view.current(r.to)];
              const d = Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y);
              if (d < near) [near, best] = [d, n];
            });
            if (best < 0) return null;
            setHeld(best);
            from.current = weights[best];
            return { n: best, y };
          },
          move: (_, y, s) => set(s.n, from.current + (s.y - y) / 22),
        }}
      >
        {(w, h) => {
          const [left, right] = [34, w - 34];
          const at = (i: number): [number, number] => [left + ((right - left) * net.spots[i][0]) / 8.6, 44 + ((h - 82) * net.spots[i][1]) / 2];
          view.current = at;
          return (
            <>
              {net.roads.map((r, i) => {
                const [a, b] = [at(r.from), at(r.to)];
                return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK.muted} strokeWidth={r.fixed ? 2 : 1.5 + 1.6 * r.weight} />;
              })}
              {now?.routes.map((route, i) => route.map((road) => {
                const r = net.roads[road];
                const [a, b] = [at(r.from), at(r.to)];
                return <line key={`${i},${road}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={tint(rows[i])} strokeWidth={r.fixed ? 5 : 3 + 1.6 * r.weight} strokeLinecap="round" />;
              }))}
              {order.map((r, n) => {
                const [a, b] = [at(r.from), at(r.to)];
                const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
                return (
                  <g key={n} role="button" tabIndex={0} data-keyboard-scope="" aria-label={`Road ${n + 1}, weight ${num(weights[n])}. Up and down arrow keys change it`} className="cursor-ns-resize focus-visible:outline-2 focus-visible:outline-yellow-300"
                    onFocus={() => setHeld(n)}
                    onKeyDown={(e) => {
                      const by = { ArrowUp: 0.5, ArrowDown: -0.5 }[e.key];
                      if (!by) return;
                      e.preventDefault();
                      set(n, weights[n] + by);
                    }}>
                    <circle cx={x} cy={y} r={14} fill={INK.panel} stroke={n === held ? INK.point : INK.axis} strokeWidth={n === held ? 2.5 : 1.2} />
                    <text x={x} y={y + 0.5} fontSize={12} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={n === held ? INK.point : INK.text}>{num(weights[n])}</text>
                  </g>
                );
              })}
              {[0, 1, 2].map((l) => (
                <React.Fragment key={l}>
                  {([['rows', net.starts[l], rows] , ['cols', net.ends[l], cols]] as const).map(([side, spot, list]) => {
                    const [x, y] = at(spot);
                    const on = list.includes(l);
                    return (
                      <g key={side} role="button" tabIndex={0} aria-pressed={on} aria-label={`${side === 'rows' ? 'Start' : 'End'} ${l + 1}`} className="cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300" onClick={() => pick(side, l)}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter' && e.key !== ' ') return;
                          e.preventDefault();
                          pick(side, l);
                        }}>
                        <circle cx={x} cy={y} r={22} fill="transparent" />
                        <circle cx={x} cy={y} r={13} fill={on ? (side === 'rows' ? tint(l) : INK.exact) : INK.background} stroke={side === 'rows' ? tint(l) : INK.exact} strokeWidth={2} />
                        <text x={x} y={y + 0.5} fontSize={12} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={on ? INK.background : INK.text}>{l + 1}</text>
                      </g>
                    );
                  })}
                </React.Fragment>
              ))}
              <Words x={10} y={13} anchor="start" size={11} colour={INK.dim}>starts</Words>
              <Words x={w - 10} y={13} anchor="end" size={11} colour={INK.dim}>ends</Words>
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <LabeledSlider label="Weight of the chosen road" min={0.5} max={5} step={0.5} value={weights[held]} displayValue={num(weights[held])} onValueChange={(v) => set(held, v)} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={families.length < 2} onClick={() => setWhich((which + 1) % families.length)}>Next family of routes</ActionButton>
          <ActionButton onClick={() => { setWeights(weights.map(() => 1 + Math.floor(rng.current() * 4))); setWhich(0); }}>Other weights</ActionButton>
        </div>
        <div className="grid items-start gap-5 sm:grid-cols-[auto_1fr]">
          <table className="border-x-2 justify-self-start border-foreground/50 font-mono text-sm tabular-nums" aria-label="Total weight of the routes from each start to each end">
            <tbody>
              {matrix.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="px-3 py-1.5 text-right" style={rows.includes(i) && cols.includes(j) ? { background: INK.pointSoft, fontWeight: 700 } : undefined}>{num(v)}</td>)}</tr>)}
            </tbody>
          </table>
          <div className="space-y-1.5">
            <div className="text-xs text-muted-foreground">All 19 minors: tap one to see its routes</div>
            <div className="flex flex-wrap gap-1.5">
              {CHOICES.map((c) => {
                const v = smallDeterminant(c.rows.map((r) => c.cols.map((k) => matrix[r][k])));
                const on = same(c.rows, rows) && same(c.cols, cols);
                return (
                  <button key={`${c.rows}|${c.cols}`} type="button" aria-pressed={on} aria-label={`Rows ${c.rows.map((x) => x + 1).join(', ')}, columns ${c.cols.map((x) => x + 1).join(', ')}: ${num(v)}`} onClick={() => choose(c.rows, c.cols)} className="min-h-8 rounded border px-2 font-mono text-xs tabular-nums" style={{ borderColor: on ? INK.point : 'rgba(148,163,184,.35)', background: on ? INK.pointSoft : ['#17172e', '#1f2546', '#3a2416'][c.rows.length - 1], color: INK.text }}>
                    {num(v)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={num(minor)} label={rows.length === 1 ? 'the entry, one row and one column' : `determinant of the marked ${rows.length} × ${rows.length} part`} tone="teal" />
          <DemoStat value={now ? num(now.weight) : '—'} label={`weight of family ${(which % Math.max(1, families.length)) + 1} of ${families.length}`} tone="amber" />
        </div>
        <DemoCallout>
          {`From ${rows.length === 1 ? 'start' : 'starts'} ${rows.map((r) => r + 1).join(', ')} to ${cols.length === 1 ? 'end' : 'ends'} ${cols.map((c) => c + 1).join(', ')} there ${families.length === 1 ? 'is' : 'are'} ${several(families.length, 'family', 'families')} of routes that do not touch. The weight of a family is the product of its roads, and the weights add up to ${families.length > 1 && families.length <= 6 ? `${families.map((f) => num(f.weight)).join(' + ')} = ` : ''}${num(minor)}. Weights are positive, so no minor of this matrix can ever be negative or zero.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
