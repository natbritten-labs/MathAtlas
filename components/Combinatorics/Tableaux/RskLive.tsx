'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { inverse } from '@/lib/combinatorics/permutations';
import { makeRng, shuffled } from '@/lib/combinatorics/random';
import { longestDecreasing, longestIncreasing, robinsonSchensted } from '@/lib/combinatorics/tableaux';
import { DemoCallout, INK, Key, Legend, Stage, Stepper, Words, clamp, pressable, useSimLoop } from '../shared/kit';
import { useTween } from '../shared/useTween';

const START = [4, 1, 6, 3, 8, 2, 9, 5, 7];

/** Moves the point in column i to height v; the points in between shift by one. */
function lift(p: readonly number[], i: number, v: number): number[] {
  const from = p[i];
  return p.map((x, k) => (k === i ? v : from < v && x > from && x <= v ? x - 1 : from > v && x >= v && x < from ? x + 1 : x));
}

/** A permutation as points that can be dragged, and the two tableaux that follow it. */
export function RskLive() {
  const [p, setP] = useState<readonly number[]>(START);
  const [read, setRead] = useState(START.length);
  const [run, setRun] = useState<'up' | 'down'>('up');
  const [held, setHeld] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const rng = useRef(makeRng(8));
  const clock = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const n = p.length;
  const { P, Q, steps } = useMemo(() => robinsonSchensted(p.slice(0, read)), [p, read]);
  const picks = useMemo(() => (run === 'up' ? longestIncreasing : longestDecreasing)(p.slice(0, read)), [p, read, run]);
  const shape = P.map((r) => r.length);
  const path = steps[read - 1] ?? [];

  // Where each number sits in the first tableau; numbers not read yet wait in row −1.
  const places = Array.from({ length: n }, (_, v) => {
    for (let r = 0; r < P.length; r++) {
      const c = P[r].indexOf(v + 1);
      if (c >= 0) return [r, c, 1];
    }
    return [-0.6, 0, 0];
  });
  const glide = useTween([...places.flat(), ...p]);

  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.8) return;
    clock.current = 0;
    if (read >= n) setPlaying(false);
    else setRead(read + 1);
  }, playing, box);
  const change = (next: readonly number[]) => {
    setP(next);
    setRead(next.length);
    setPlaying(false);
  };
  const g = useRef({ left: 0, base: 0, cell: 1 });
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<number>
          height={(w) => (w < 640 ? w * 0.86 + 2 * (Math.min(34, (w - 40) / n) * Math.min(P.length + 0.4, n) + 34) : 430)}
          label={`The permutation ${p.join(' ')} as points. Its first tableau has rows ${P.map((r) => r.join(' ')).join(' / ')}.`}
          drag={{
            start: (x, y) => {
              const { left, base, cell } = g.current;
              const i = Math.floor((x - left) / cell);
              if (i < 0 || i >= n || y > base + 4 || y < base - cell * n - 8) return null;
              if (Math.abs(base - (p[i] - 0.5) * cell - y) > Math.max(24, cell)) return null;
              setHeld(i);
              setPlaying(false);
              setRead(n);
              return i;
            },
            move: (_, y, i) => {
              const { base, cell } = g.current;
              const v = clamp(Math.ceil((base - y) / cell), 1, n);
              if (v !== p[i]) setP(lift(p, i, v));
            },
            end: () => setHeld(null),
          }}
        >
          {(w, h) => {
            const narrow = w < 640;
            const cell = (narrow ? w * 0.86 - 46 : Math.min(h - 50, w * 0.46)) / n;
            const left = narrow ? (w - cell * n) / 2 + 6 : 34;
            const base = 30 + cell * n;
            g.current = { left, base, cell };
            const X = (i: number) => left + (i + 0.5) * cell;
            const Y = (v: number) => base - (v - 0.5) * cell;
            const heights = glide.slice(3 * n);
            const box = narrow ? Math.min(34, (w - 40) / n) : Math.min(54, (w - left - cell * n - 60) / n, (h - 90) / Math.max(4, 2 * P.length));
            const tx = narrow ? 24 : left + cell * n + 40;
            const pTop = narrow ? base + 44 : 40;
            const qTop = pTop + box * (narrow ? P.length + 0.2 : Math.max(P.length, 1)) + 34;
            return (
              <>
                <Words x={left} y={14} anchor="start" size={11} colour={INK.dim}>value, up; place in line, across</Words>
                {Array.from({ length: n + 1 }, (_, i) => (
                  <g key={i} stroke={INK.grid}>
                    <line x1={left + i * cell} y1={base} x2={left + i * cell} y2={base - n * cell} />
                    <line x1={left} y1={base - i * cell} x2={left + n * cell} y2={base - i * cell} />
                  </g>
                ))}
                {read < n && <rect x={left + read * cell} y={base - n * cell} width={(n - read) * cell} height={n * cell} fill={INK.background} opacity={0.65} />}
                <polyline points={picks.map((i) => `${X(i)},${Y(heights[i])}`).join(' ')} fill="none" stroke={INK.point} strokeWidth={3} strokeDasharray={run === 'down' ? '7 5' : undefined} />
                {p.map((v, i) => {
                  const on = picks.includes(i);
                  return (
                    <g
                      key={i}
                      {...pressable(`Place ${i + 1} holds ${v}. Arrow keys move it up or down.`, () => {}, {
                        onKey: (k) => {
                          const by = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
                          if (!by) return false;
                          if (v + by >= 1 && v + by <= n) change(lift(p, i, v + by));
                          return true;
                        },
                      })}
                      opacity={i < read ? 1 : 0.4}
                    >
                      <circle cx={X(i)} cy={Y(heights[i])} r={Math.max(22, cell / 2)} fill="transparent" />
                      <circle cx={X(i)} cy={Y(heights[i])} r={Math.min(15, cell * 0.4)} fill={on ? INK.point : INK.main} stroke={held === i ? INK.exact : 'none'} strokeWidth={3} />
                      <text x={X(i)} y={Y(heights[i])} fontSize={12} fontWeight={700} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{v}</text>
                    </g>
                  );
                })}
                <Words x={tx} y={pTop - 14} anchor="start" size={12} colour={INK.main}>P: the numbers, pushed into place</Words>
                {P.map((row, r) => row.map((_, c) => <rect key={`${r}-${c}`} x={tx + c * box} y={pTop + r * box} width={box - 2} height={box - 2} rx={3} fill={path.some((b) => b.row === r && b.col === c) ? INK.mainSoft : INK.panel} stroke={INK.muted} />))}
                {places.map((_, v) => (
                  <g key={v} opacity={glide[3 * v + 2]}>
                    <text x={tx + (glide[3 * v + 1] + 0.5) * box - 1} y={pTop + (glide[3 * v] + 0.5) * box - 1} fontSize={Math.min(16, box * 0.48)} fontWeight={600} fill={INK.text} textAnchor="middle" dominantBaseline="central">{v + 1}</text>
                  </g>
                ))}
                <Words x={tx} y={qTop - 14} anchor="start" size={12} colour={INK.other}>Q: when each square appeared</Words>
                {Q.map((row, r) => row.map((v, c) => (
                  <g key={`${r}-${c}`}>
                    <rect x={tx + c * box} y={qTop + r * box} width={box - 2} height={box - 2} rx={3} fill={v === read ? INK.otherSoft : INK.panel} stroke={INK.muted} />
                    <text x={tx + (c + 0.5) * box - 1} y={qTop + (r + 0.5) * box - 1} fontSize={Math.min(16, box * 0.48)} fontWeight={600} fill={INK.other} textAnchor="middle" dominantBaseline="central">{v}</text>
                  </g>
                )))}
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.point} dashed={run === 'down'}>a longest {run === 'up' ? 'rising' : 'falling'} run</Key>
          <Key colour={INK.main}>the last push</Key>
        </Legend>
        <LabeledSlider label="Numbers read so far" min={0} max={n} value={read} onValueChange={(v) => { setRead(v); setPlaying(false); }} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => { if (read >= n) setRead(0); clock.current = 0; setPlaying(!playing); }}>{playing ? 'Pause' : 'Read one by one'}</ActionButton>
          <ActionButton onClick={() => change(inverse(p.map((v) => v - 1)).map((v) => v + 1))}>Flip over the diagonal</ActionButton>
          <ActionButton onClick={() => change([...p].reverse())}>Read backwards</ActionButton>
          <ActionButton onClick={() => change(shuffled(n, rng.current).map((v) => v + 1))}>Shuffle</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <OptionGroup aria-label="Run to show" value={run} onValueChange={setRun} options={[{ value: 'up', label: 'Rising run' }, { value: 'down', label: 'Falling run' }]} />
          <Stepper label="Points" value={n} min={3} max={12} onChange={(v) => change(v > n ? [...p, v] : p.filter((x) => x !== n))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={picks.length} label={`numbers in the longest ${run === 'up' ? 'rising' : 'falling'} run`} tone="amber" />
          <DemoStat value={run === 'up' ? shape[0] ?? 0 : P.length} label={run === 'up' ? 'squares in the first row' : 'squares in the first column'} />
        </div>
        <DemoCallout>
          {read === 0
            ? 'Nothing has been read yet. Move the slider on, and the first number starts the first row.'
            : read < n || playing
              ? path.length === 1
                ? `${p[read - 1]} is ${path[0].col ? 'larger than everything in the first row, so it goes to the end of it' : 'the first number, so it opens the first row'}.`
                : `${path.map((b, i) => (b.out !== null ? `${i ? b.put : `${b.put} comes in and`} pushes ${b.out} out of row ${i + 1}` : `${b.put} settles at the end of row ${i + 1}`)).join('; ')}.`
              : `The shape is ${shape.join(' + ')}. Its first row is as long as the longest rising run, and its first column as long as the longest falling run, wherever you drag the points. ${P.join('/') === Q.join('/') ? 'P and Q are equal here, because the points are symmetric about the rising diagonal.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
