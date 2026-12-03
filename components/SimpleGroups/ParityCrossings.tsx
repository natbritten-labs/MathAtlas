'use client';

import React, { useEffect, useRef, useState } from 'react';
import { inversions, thenPerm } from '@/lib/simple-groups/icosahedral';
import { cycleString } from '@/lib/simple-groups/permutation-groups';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { CUBE_COLORS } from './RotationGlyph';

const N = 5;
const W = 360;
const GAP = W / (N - 1);
const H = 300;
const ROWS = [0, H / 2, H];
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

type Pt = [number, number];

/**
 * Crossings between two strands, each straight from row to row: one for every
 * change in their left-to-right order. A tie on the middle row (which happens
 * whenever two pulled-tight strands cross exactly at their joints) is one
 * crossing if the order differs above and below it, and only a touch if not.
 */
function pairCrossings(s: { top: Pt; mid: Pt; bottom: Pt }, t: { top: Pt; mid: Pt; bottom: Pt }): number {
  const top = Math.sign(s.top[0] - t.top[0]);
  const bottom = Math.sign(s.bottom[0] - t.bottom[0]);
  const dm = s.mid[0] - t.mid[0];
  if (Math.abs(dm) < 1e-9) return top !== bottom ? 1 : 0;
  const mid = Math.sign(dm);
  return (top !== mid ? 1 : 0) + (mid !== bottom ? 1 : 0);
}

function shuffled(): number[] {
  const p = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

const parityWord = (k: number) => (k % 2 === 0 ? 'even' : 'odd');

/**
 * Two permutations drawn as strings between rows of dots, stacked. Each
 * crossing is one inversion. Pulling the strings tight composes the
 * permutations; crossings disappear only in pairs, so parities add.
 */
export function ParityCrossings() {
  const [a, setA] = useState<number[]>([1, 0, 2, 4, 3]);
  const [b, setB] = useState<number[]>([2, 1, 0, 3, 4]);
  const [tight, setTight] = useState(0);
  const [picked, setPicked] = useState<{ row: 1 | 2; pos: number } | null>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const animateTo = (target: number) => {
    cancelAnimationFrame(frame.current);
    const from = tight;
    const start = performance.now();
    const loop = (now: number) => {
      const p = Math.min(1, (now - start) / 1400);
      setTight(from + (target - from) * ease(p));
      if (p < 1) frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  };

  const c = thenPerm(a, b);
  const x = (pos: number) => pos * GAP;

  // Strand i: top i → middle a[i] → bottom c[i]; the middle point slides onto the straight line as it tightens.
  const strands = Array.from({ length: N }, (_, i) => {
    const top: Pt = [x(i), ROWS[0]];
    const bottom: Pt = [x(c[i]), ROWS[2]];
    const midStraight = (top[0] + bottom[0]) / 2;
    const mid: Pt = [x(a[i]) + (midStraight - x(a[i])) * tight, ROWS[1]];
    return { top, mid, bottom };
  });

  let crossings = 0;
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) crossings += pairCrossings(strands[i], strands[j]);

  const invA = inversions(a).length;
  const invB = inversions(b).length;
  const invC = inversions(c).length;

  // Tap two dots in the middle row to swap them in the first permutation, or in the bottom row for the second.
  const tapDot = (row: 1 | 2, pos: number) => {
    if (tight > 0) {
      animateTo(0);
      return;
    }
    if (!picked || picked.row !== row) {
      setPicked({ row, pos });
      return;
    }
    if (picked.pos !== pos) {
      const swap = (p: number[]) => p.map((v) => (v === picked.pos ? pos : v === pos ? picked.pos : v));
      if (row === 1) setA((p) => swap(p));
      else setB((p) => swap(p));
    }
    setPicked(null);
  };

  const pad = 24;
  return (
    <DemoFrame>
      <div className="flex flex-col items-center gap-4 bg-[#0a0a1a] px-4 py-5 md:flex-row md:justify-center md:gap-10">
        <svg
          viewBox={`${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`}
          className="h-auto w-full max-w-[420px] touch-manipulation"
          role="img"
          aria-label="Two permutations drawn as strings between three rows of dots"
        >
          {ROWS.map((y, r) => (
            <line key={r} x1={-10} x2={W + 10} y1={y} y2={y} stroke="#ffffff" strokeOpacity={r === 1 ? 0.08 * (1 - tight) : 0.08} />
          ))}
          {strands.map((s, i) => (
            <polyline
              key={i}
              points={`${s.top.join(',')} ${s.mid.join(',')} ${s.bottom.join(',')}`}
              fill="none"
              stroke={CUBE_COLORS[i]}
              strokeWidth={4}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {Array.from({ length: N }, (_, pos) => (
            <g key={pos}>
              <circle cx={x(pos)} cy={ROWS[0]} r={9} fill="#0f172a" stroke={CUBE_COLORS[pos]} strokeWidth={3} />
              <text x={x(pos)} y={ROWS[0] - 16} textAnchor="middle" fontSize={12} fill="#cbd5e1" fontFamily="ui-monospace, monospace">
                {pos + 1}
              </text>
              {([1, 2] as const).map((row) => {
                const active = picked?.row === row && picked.pos === pos;
                const hidden = row === 1 && tight > 0.02;
                return (
                  <g key={row} opacity={hidden ? 1 - tight : 1}>
                    <circle
                      cx={x(pos)}
                      cy={ROWS[row]}
                      r={active ? 12 : 9}
                      fill={active ? '#fde68a' : '#0f172a'}
                      stroke="#e2e8f0"
                      strokeWidth={2}
                    />
                    <circle
                      cx={x(pos)}
                      cy={ROWS[row]}
                      r={20}
                      fill="transparent"
                      className="cursor-pointer"
                      onClick={() => tapDot(row, pos)}
                    />
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
        <div className="w-full max-w-xs space-y-3 text-sm text-white/85">
          <Row label="Top half, σ" perm={a} inv={invA} faded={tight > 0.5} />
          <Row label="Bottom half, τ" perm={b} inv={invB} faded={tight > 0.5} />
          <div className="border-t border-white/10 pt-3">
            <Row label="Pulled tight, σ then τ" perm={c} inv={invC} faded={tight < 0.5} />
          </div>
          <div className="rounded-lg bg-white/5 p-3 text-center">
            <div className="font-mono text-3xl font-bold tabular-nums text-white">{crossings}</div>
            <div className="text-xs text-white/60">crossings on screen now ({parityWord(crossings)})</div>
          </div>
        </div>
      </div>

      <DemoControls>
        <LabeledSlider label="Pull the strings tight" value={tight} min={0} max={1} step={0.01} displayValue={`${Math.round(tight * 100)}%`} onValueChange={setTight} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => animateTo(tight < 0.5 ? 1 : 0)}>
            {tight < 0.5 ? 'Pull tight' : 'Loosen'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTight(0);
              setA(shuffled());
              setB(shuffled());
              setPicked(null);
            }}
          >
            New pair
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTight(0);
              setA([0, 1, 2, 3, 4]);
              setB([0, 1, 2, 3, 4]);
              setPicked(null);
            }}
          >
            Untangle
          </ActionButton>
        </div>
        <DemoCallout>
          {invA} + {invB} = {invA + invB} crossings before, {invC} after: the difference is {invA + invB - invC}, which is
          even. Strings only uncross in pairs, so {parityWord(invA)} then {parityWord(invB)} is always{' '}
          {parityWord(invA + invB)}.
          {picked && (
            <span className="mt-1 block text-xs text-muted-foreground">
              Now tap another dot in the same row to swap the two.
            </span>
          )}
        </DemoCallout>
        <DemoNote>
          Tap two dots in the middle row to swap them in σ, or two in the bottom row to swap them in τ. A swap adds or
          removes an odd number of crossings, so every swap flips the parity. The even permutations, the ones with an even
          number of crossings, form A₅.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Row({ label, perm, inv, faded }: { label: string; perm: number[]; inv: number; faded: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 transition-opacity ${faded ? 'opacity-50' : ''}`}>
      <div>
        <div className="text-xs text-white/60">{label}</div>
        <div className="font-mono text-white">{cycleString(perm)}</div>
      </div>
      <div className="text-right font-mono tabular-nums">
        {inv} <span className="text-xs text-white/60">{parityWord(inv)}</span>
      </div>
    </div>
  );
}
