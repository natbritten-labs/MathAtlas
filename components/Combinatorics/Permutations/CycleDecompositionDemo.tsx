'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { full, factorial, ratio } from '@/lib/combinatorics/exact';
import { cycles, inversions, order, withCycles } from '@/lib/combinatorics/permutations';
import { makeRng, shuffled } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, Words, clamp, several, tint, useSimLoop, useStill } from '../shared/kit';

const START = [3, 5, 4, 0, 7, 1, 6, 2];

/** A permutation as wires, and the loops it falls into when each wire is followed to its end and on. */
export function CycleDecompositionDemo() {
  const [p, setP] = useState<number[]>(START);
  const [held, setHeld] = useState<{ i: number; x: number } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  /** How many times the rearrangement has been carried out on the row of tokens, and how far the next move has got. */
  const [done, setDone] = useState(0);
  const [part, setPart] = useState(0);
  const [running, setRunning] = useState(false);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const rng = useRef(makeRng(5));
  const n = p.length;
  const loops = useMemo(() => cycles(p), [p]);
  const loopOf = useMemo(() => {
    const of = new Array<number>(n).fill(0);
    loops.forEach((c, k) => c.forEach((v) => (of[v] = k)));
    return of;
  }, [loops, n]);
  const home = order(p);
  const crossings = inversions(p);

  const set = (next: number[]) => {
    setP(next);
    setDone(0);
    setPart(0);
    setRunning(false);
  };
  const swap = (i: number, j: number) => {
    const next = [...p];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  useSimLoop((dt) => {
    const t = part + dt * 1.1;
    if (t < 1) return setPart(t);
    setPart(0);
    const next = done + 1;
    setDone(next);
    if (next % home === 0) setRunning(false);
  }, running, box);
  const step = () => {
    setRunning(false);
    setPart(0);
    setDone((d) => d + 1);
  };
  /** Where token v stands after `done` rounds. */
  const position = (v: number) => {
    const c = loops[loopOf[v]];
    return c[(c.indexOf(v) + done) % c.length];
  };
  const moved = Array.from({ length: n }, (_, v) => v).filter((v) => position(v) !== v).length;
  const width = useRef(640);
  const across = (w: number) => (i: number) => ((i + 0.5) * Math.min(w - 12, 76 * n)) / n + (w - Math.min(w - 12, 76 * n)) / 2;
  const eased = part * part * (3 - 2 * part);
  const [top, bottom] = [30, 236];

  return (
    <DemoFrame>
      <div ref={box} className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <Stage<number>
          height={330}
          label="Wires from each place in the top row to where its token goes. Drag the lower end of a wire onto another to swap the two."
          drag={{
            start: (x, y) => {
              const at = across(width.current);
              const i = p.map((_, j) => j).sort((a, b) => Math.abs(at(p[a]) - x) - Math.abs(at(p[b]) - x))[0];
              if (y < top + 40 || y > bottom + 30 || Math.abs(at(p[i]) - x) > 40) return null;
              setHeld({ i, x });
              return i;
            },
            move: (x, _y, i) => {
              const at = across(width.current);
              const to = clamp(Math.round(((x - at(0)) / (at(1) - at(0) || 1))), 0, n - 1);
              setHeld({ i, x });
              const other = p.indexOf(to);
              if (other !== i) swap(i, other);
            },
            end: () => setHeld(null),
          }}
        >
          {(w) => {
            width.current = w;
            const at = across(w);
            return (
              <>
                {p.map((to, i) => {
                  const x1 = at(i);
                  const x2 = held?.i === i ? held.x : at(to);
                  const c = tint(loopOf[i]);
                  return <path key={i} d={`M${x1},${top + 13} C${x1},${top + 110} ${x2},${bottom - 110} ${x2},${bottom - 13}`} fill="none" stroke={c} strokeWidth={held?.i === i ? 5 : 3} opacity={0.85} />;
                })}
                {p.map((to, i) => (
                  <g key={i}>
                    <circle cx={at(i)} cy={top} r={13} fill={INK.panel} stroke={tint(loopOf[i])} strokeWidth={1.5} />
                    <Words x={at(i)} y={top + 1} size={13} bold halo={false}>{String(i + 1)}</Words>
                    <g role="button" tabIndex={0} aria-label={`Wire from ${i + 1} to ${to + 1}${picked === i ? ', picked' : ''}`} className="cursor-ew-resize focus-visible:outline-2 focus-visible:outline-yellow-300" onKeyDown={(e) => {
                      if (e.key !== 'Enter' && e.key !== ' ') return;
                      e.preventDefault();
                      if (picked === null) setPicked(i);
                      else {
                        if (picked !== i) swap(picked, i);
                        setPicked(null);
                      }
                    }}>
                      <circle cx={held?.i === i ? held.x : at(to)} cy={bottom} r={14} fill={tint(loopOf[i])} stroke={held?.i === i || picked === i ? INK.point : 'none'} strokeWidth={3} />
                      <Words x={held?.i === i ? held.x : at(to)} y={bottom + 1} size={13} bold colour={INK.background} halo={false}>{String(to + 1)}</Words>
                    </g>
                  </g>
                ))}
                {p.map((_, v) => {
                  const from = position(v);
                  const x = at(from) + (at(p[from]) - at(from)) * eased;
                  return (
                    <g key={v}>
                      <rect x={x - 13} y={283 - 26 * Math.sin(Math.PI * part) * (p[from] > from ? 1 : p[from] < from ? -0.6 : 0)} width={26} height={26} rx={5} fill={tint(loopOf[v])} />
                      <Words x={x} y={297 - 26 * Math.sin(Math.PI * part) * (p[from] > from ? 1 : p[from] < from ? -0.6 : 0)} size={13} bold colour={INK.background} halo={false}>{String(v + 1)}</Words>
                    </g>
                  );
                })}
                <Words x={w / 2} y={268} size={11} colour={INK.dim}>{done === 0 ? 'the tokens, each in its place' : `the tokens after ${several(done, 'round')}`}</Words>
              </>
            );
          }}
        </Stage>
        <Stage height={(w) => (w < 480 && w > 340 ? 270 : 330)} label={`The loops: ${loops.map((c) => c.map((v) => v + 1).join(' to ')).join('; ')}`}>
          {(w, h) => {
            // Rings in rows, each as wide as its loop needs.
            const radius = (len: number) => (len === 1 ? 13 : Math.max(18, (len * 34) / (2 * Math.PI)));
            const need = (s: number) => {
              const rows: { items: { c: number[]; k: number; r: number }[]; w: number; h: number }[] = [];
              loops.forEach((c, k) => {
                const r = radius(c.length) * s;
                const size = 2 * r + 34;
                const last = rows[rows.length - 1];
                if (last && last.w + size <= w - 8) {
                  last.items.push({ c, k, r });
                  last.w += size;
                  last.h = Math.max(last.h, size);
                } else rows.push({ items: [{ c, k, r }], w: size, h: size });
              });
              return rows;
            };
            let scale = 3;
            let rows = need(scale);
            while (scale > 0.6 && (rows.reduce((s, r) => s + r.h, 0) > h - 8 || rows.some((r) => r.w > w))) rows = need((scale -= 0.1));
            let y = (h - rows.reduce((s, r) => s + r.h, 0)) / 2;
            return rows.map((row, j) => {
              let x = (w - row.w) / 2;
              y += row.h;
              const cy = y - row.h / 2;
              return (
                <g key={j}>
                  {row.items.map(({ c, k, r }) => {
                    const cx = x + r + 17;
                    x += 2 * r + 34;
                    return (
                      <g key={k}>
                        {c.length > 1 ? <circle cx={cx} cy={cy} r={r} fill="none" stroke={tint(k)} strokeWidth={2} opacity={0.6} /> : <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke={tint(k)} strokeDasharray="3 3" />}
                        {c.map((v, i) => {
                          const a = -Math.PI / 2 + (2 * Math.PI * i) / c.length;
                          const [px, py] = c.length === 1 ? [cx, cy] : [cx + r * Math.cos(a), cy + r * Math.sin(a)];
                          const m = a + Math.PI / c.length;
                          return (
                            <g key={v}>
                              {c.length > 1 && <path d="M-5,-4L4,0L-5,4Z" fill={tint(k)} transform={`translate(${cx + r * Math.cos(m)},${cy + r * Math.sin(m)}) rotate(${(m * 180) / Math.PI + 90})`} />}
                              <circle cx={px} cy={py} r={11} fill={tint(k)} />
                              <Words x={px} y={py + 1} size={12} bold colour={INK.background} halo={false}>{String(v + 1)}</Words>
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </g>
              );
            });
          }}
        </Stage>
      </div>
      <DemoControls>
        <LabeledSlider label="Tokens" value={n} min={2} max={12} onValueChange={(v) => set(shuffled(v, rng.current))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (still ? step() : setRunning(!running))}>{running ? 'Pause' : 'Carry it out until all are home'}</ActionButton>
          <ActionButton onClick={step}>One round</ActionButton>
          <ActionButton onClick={() => set(shuffled(n, rng.current))}>Another at random</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={loops.length} label={`loops (lengths ${loops.map((c) => c.length).sort((a, b) => b - a).join(', ')})`} />
          <DemoStat value={home} label="rounds until every token is home" tone="amber" />
          <DemoStat value={crossings} label={`crossings: an ${crossings % 2 ? 'odd' : 'even'} permutation`} tone="cyan" />
        </div>
        <DemoCallout>
          {done > 0 && moved === 0
            ? `Every token is back in its place after ${several(done, 'round')}. ${home === 1 ? 'Nothing ever moved.' : `A loop of length L comes home every L rounds, so all of them are home together after the least common multiple of the lengths: ${home}.`}`
            : done > 0
              ? `${n === moved ? 'No token' : several(n - moved, 'token')} ${n - moved <= 1 ? 'is' : 'are'} at home after ${several(done, 'round')}. A token never leaves the colour of its own loop.`
              : `Follow a wire to its end, take the wire that starts there, and go on: you always come back. Of the ${full(factorial(n))} permutations of ${n}, ${full(withCycles(n, loops.length))} ${withCycles(n, loops.length) === BigInt(1) ? 'has' : 'have'} ${several(loops.length, 'loop')}, a share of ${(100 * ratio(withCycles(n, loops.length), factorial(n))).toFixed(1)}%. Swapping two wires joins two loops or splits one.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
