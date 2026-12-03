'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { diagonalPoints, intAdd, intCanonical, intMul, intValue, signed, type Pair } from '@/lib/set-theory/quotients';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Stepper } from './Stepper';

/**
 * Building numbers, tab one: the integers from pairs of naturals. The lattice of pairs (a, b) with
 * 0 ≤ a, b ≤ 12; the pairs on one diagonal a − b = d are one class, the integer d. The reader picks two
 * pairs (tap, or the steppers), adds or multiplies them as pairs, and sees the answer land on the
 * diagonal of the sum or product. Sliding a pair along its own diagonal changes the representative
 * but never the answer's diagonal: the operations are well defined.
 */

const MAX = 12;
const W = 460;
const L = 46;
const B = 414;
const C = (W - L - 22) / MAX;
const px = (a: number) => L + a * C;
const py = (b: number) => B - b * C;
const SYM = { add: '+', mul: '×' } as const;

/** The two ends of the diagonal a − b = d inside the lattice, or null when it misses the lattice. */
function diagonalEnds(d: number): [Pair, Pair] | null {
  const pts = diagonalPoints(d, MAX);
  return pts.length ? [pts[0], pts[pts.length - 1]] : null;
}

const pairText = ([a, b]: Pair) => `(${a}, ${b})`;

export function IntegersPanel() {
  const [P, setP] = useState<[number, number]>([4, 1]);
  const [Q, setQ] = useState<[number, number]>([2, 6]);
  const [op, setOp] = useState<'add' | 'mul'>('add');
  const [target, setTarget] = useState<'P' | 'Q'>('P');

  const R = op === 'add' ? intAdd(P, Q) : intMul(P, Q);
  const vp = intValue(P);
  const vq = intValue(Q);
  const vr = intValue(R);
  const canon = intCanonical(R);
  const onGrid = (z: Pair) => z[0] <= MAX && z[1] <= MAX;

  const tap = (a: number, b: number) => {
    if (target === 'P') {
      setP([a, b]);
      setTarget('Q');
    } else {
      setQ([a, b]);
      setTarget('P');
    }
  };

  const slide = (k: number) => setP(([a, b]) => [a + k, b + k]);
  const canSlide = (k: number) => Math.min(P[0], P[1]) + k >= 0 && Math.max(P[0], P[1]) + k <= MAX;

  const diag = (d: number, colour: string, width: number, key: string) => {
    const ends = diagonalEnds(d);
    if (!ends) return null;
    const [s, e] = ends;
    return <line key={key} x1={px(s[0])} y1={py(s[1])} x2={px(e[0])} y2={py(e[1])} stroke={colour} strokeWidth={width} strokeLinecap="round" opacity={0.85} />;
  };

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:p-4">
        <svg viewBox={`0 0 ${W} ${W}`} className="h-auto w-full rounded-lg" style={{ background: INK.background }} role="img" aria-label={`Pairs of naturals: ${pairText(P)} stands for ${signed(vp)}, ${pairText(Q)} for ${signed(vq)}, and their ${op === 'add' ? 'sum' : 'product'} ${pairText(R)} for ${signed(vr)}`}>
          {/* every class, faintly */}
          {Array.from({ length: 2 * MAX + 1 }, (_, i) => i - MAX).map((d) => diag(d, d === 0 ? INK.axis : INK.grid, 1, `g${d}`))}
          {Array.from({ length: 13 }, (_, d) => d - 6).map((d) => {
            const ends = diagonalEnds(d)!;
            const [x, y] = [px(ends[1][0]), py(ends[1][1])];
            return (
              <text key={`l${d}`} x={d >= 0 ? x + 9 : x} y={d >= 0 ? y + 4 : y - 9} textAnchor={d >= 0 ? 'start' : 'middle'} fontSize={11} fill={INK.muted} fontFamily="ui-monospace, monospace">
                {signed(d)}
              </text>
            );
          })}
          {/* axes */}
          <text x={(L + W - 22) / 2} y={B + 32} textAnchor="middle" fontSize={12} fill={INK.muted}>
            a
          </text>
          <text x={14} y={(B + py(MAX)) / 2} textAnchor="middle" fontSize={12} fill={INK.muted}>
            b
          </text>
          {[0, 4, 8, 12].map((t) => (
            <g key={t}>
              <text x={px(t)} y={B + 17} textAnchor="middle" fontSize={10} fill={INK.muted} fontFamily="ui-monospace, monospace">
                {t}
              </text>
              <text x={L - 12} y={py(t) + 3.5} textAnchor="end" fontSize={10} fill={INK.muted} fontFamily="ui-monospace, monospace">
                {t}
              </text>
            </g>
          ))}
          {/* the three classes in play */}
          {diag(vp, INK.a, 4, 'p')}
          {diag(vq, INK.b, 4, 'q')}
          {diag(vr, INK.result, 4, 'r')}
          {/* lattice points */}
          {Array.from({ length: (MAX + 1) * (MAX + 1) }, (_, i) => {
            const a = i % (MAX + 1);
            const b = Math.floor(i / (MAX + 1));
            const d = a - b;
            const colour = d === vr ? INK.result : d === vp ? INK.a : d === vq ? INK.b : INK.muted;
            const strong = d === vp || d === vq || d === vr;
            return (
              <g key={i} onClick={() => tap(a, b)} className="cursor-pointer" aria-hidden>
                <circle cx={px(a)} cy={py(b)} r={C / 2} fill="transparent" />
                <circle cx={px(a)} cy={py(b)} r={strong ? 4 : 2.5} fill={colour} opacity={strong ? 1 : 0.6} />
              </g>
            );
          })}
          {/* the chosen pairs and the answer */}
          <circle cx={px(P[0])} cy={py(P[1])} r={9} fill="none" stroke={INK.a} strokeWidth={3} />
          <circle cx={px(Q[0])} cy={py(Q[1])} r={9} fill="none" stroke={INK.b} strokeWidth={3} />
          {onGrid(R) && <circle cx={px(R[0])} cy={py(R[1])} r={10} fill={INK.resultSoft} stroke={INK.result} strokeWidth={3} />}
          {onGrid(canon) && (canon[0] !== R[0] || canon[1] !== R[1]) && <circle cx={px(canon[0])} cy={py(canon[1])} r={7} fill="none" stroke={INK.result} strokeWidth={2} strokeDasharray="3 2" />}
        </svg>

        <div className="space-y-3">
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="mb-2 text-xs text-muted-foreground">First pair (a, b), standing for a − b</div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Stepper label="First pair, a" value={P[0]} min={0} max={MAX} onChange={(v) => setP([v, P[1]])} colour={INK.a} />
              <Stepper label="First pair, b" value={P[1]} min={0} max={MAX} onChange={(v) => setP([P[0], v])} colour={INK.a} />
            </div>
            <div className="mt-2 text-xs text-muted-foreground">Second pair (c, d)</div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Stepper label="Second pair, c" value={Q[0]} min={0} max={MAX} onChange={(v) => setQ([v, Q[1]])} colour={INK.b} />
              <Stepper label="Second pair, d" value={Q[1]} min={0} max={MAX} onChange={(v) => setQ([Q[0], v])} colour={INK.b} />
            </div>
          </div>
          <div className="space-y-1 font-mono text-sm leading-relaxed">
            <div>
              <span style={{ color: INK.a }}>{pairText(P)}</span> stands for {P[0]} − {P[1]} = <span style={{ color: INK.a }}>{signed(vp)}</span>
            </div>
            <div>
              <span style={{ color: INK.b }}>{pairText(Q)}</span> stands for {Q[0]} − {Q[1]} = <span style={{ color: INK.b }}>{signed(vq)}</span>
            </div>
            <div>
              {pairText(P)} {SYM[op]} {pairText(Q)} ={' '}
              {op === 'add' ? `(${P[0]} + ${Q[0]}, ${P[1]} + ${Q[1]})` : `(${P[0]}·${Q[0]} + ${P[1]}·${Q[1]}, ${P[0]}·${Q[1]} + ${P[1]}·${Q[0]})`} ={' '}
              <span style={{ color: INK.result }}>{pairText(R)}</span>
            </div>
            <div>
              which stands for <span style={{ color: INK.result }}>{signed(vr)}</span> = {signed(vp)} {SYM[op]} {vq < 0 ? `(${signed(vq)})` : vq}
            </div>
            <div className="text-muted-foreground">
              simplest name: {pairText(canon)}, since {R[0]} + {canon[1]} = {R[1]} + {canon[0]}
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Choose the operation"
            options={[
              { value: 'add', label: 'Add pairs' },
              { value: 'mul', label: 'Multiply pairs' },
            ]}
            value={op}
            onValueChange={setOp}
          />
          <OptionGroup
            aria-label="Which pair a tap sets"
            options={[
              { value: 'P', label: 'Tap sets the first pair', tone: 'cyan' },
              { value: 'Q', label: 'Tap sets the second pair', tone: 'amber' },
            ]}
            value={target}
            onValueChange={setTarget}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => slide(-1)} disabled={!canSlide(-1)}>
            Slide the first pair down its diagonal
          </ActionButton>
          <ActionButton onClick={() => slide(1)} disabled={!canSlide(1)} primary>
            Slide it up its diagonal
          </ActionButton>
        </div>
        <DemoCallout>
          {onGrid(R)
            ? `The answer sits on the diagonal ${signed(vr)}. Slide the first pair along its diagonal: it is a different name for ${signed(vp)}, the answer moves, and it stays on the same diagonal. That is what “well defined” means.`
            : `The answer ${pairText(R)} is off this piece of the lattice, but it still stands for ${signed(vr)}${Math.abs(vr) <= MAX ? `, the highlighted diagonal, whose simplest name is ${pairText(canon)}` : ''}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.a}>first pair and its class</Key>
          <Key colour={INK.b}>second pair and its class</Key>
          <Key colour={INK.result}>the answer and its class</Key>
          <Key colour={INK.result} dashed>
            simplest name of the answer
          </Key>
        </Legend>
        <DemoNote>Each diagonal is one integer, labelled at its end. Tap lattice points or use the steppers; the taps alternate between the two pairs.</DemoNote>
      </DemoControls>
    </>
  );
}
