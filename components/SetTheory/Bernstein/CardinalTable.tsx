'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoControls, DemoNote } from '@/components/shared/DemoControls';
import { pair } from '@/lib/set-theory/countable';
import { interleave, mergeCopies, plusOne, weave } from '@/lib/set-theory/bernstein';
import { INK } from '../shared/canvas';

/**
 * Demo 3, second tab: a table of cardinal arithmetic. Each row states an equation, with the
 * bijection or pair of injections that proves it in one line; tapping a row shows a small picture
 * of that map, computed from the same functions the tests check.
 */

type RowId = 'plus-one' | 'plus' | 'times' | 'c-plus' | 'c-times' | 'c-power';

const C = (
  <>
    2<sup>ℵ₀</sup>
  </>
);

const ROWS: { id: RowId; equation: React.ReactNode; proof: React.ReactNode; aria: string }[] = [
  { id: 'plus-one', equation: <>ℵ₀ + 1 = ℵ₀</>, proof: <>★ ↦ 0 and n ↦ n + 1 is a bijection ℕ ∪ {'{'}★{'}'} → ℕ.</>, aria: 'aleph null plus one equals aleph null' },
  { id: 'plus', equation: <>ℵ₀ + ℵ₀ = ℵ₀</>, proof: <>The first copy of ℕ goes to the evens (n ↦ 2n), the second to the odds (n ↦ 2n + 1).</>, aria: 'aleph null plus aleph null equals aleph null' },
  { id: 'times', equation: <>ℵ₀ · ℵ₀ = ℵ₀</>, proof: <>Cantor’s pairing (x, y) ↦ (x + y)(x + y + 1)/2 + y is a bijection ℕ × ℕ → ℕ.</>, aria: 'aleph null times aleph null equals aleph null' },
  {
    id: 'c-plus',
    equation: <>{C} + ℵ₀ = {C}</>,
    proof: <>ℝ sits inside ℝ ⊔ ℕ; the other way, squash ℝ into (0, 1) and send n to n + 1. Two injections.</>,
    aria: 'two to the aleph null plus aleph null equals two to the aleph null',
  },
  {
    id: 'c-times',
    equation: <>{C} · {C} = {C}</>,
    proof: <>Interleave the digits of (x, y) one way; send z to (z, 0) the other. Two injections.</>,
    aria: 'two to the aleph null times two to the aleph null equals two to the aleph null',
  },
  {
    id: 'c-power',
    equation: (
      <>
        ({C})<sup>ℵ₀</sup> = {C}
      </>
    ),
    proof: <>Weave a sequence of binary strings s₀, s₁, … into one string, digit j of sᵢ going to place π(i, j). A bijection.</>,
    aria: 'two to the aleph null, to the power aleph null, equals two to the aleph null',
  },
];

export function CardinalTable() {
  const [row, setRow] = useState<RowId>('times');
  return (
    <>
      <div className="p-3" style={{ background: INK.background }}>
        <div className="grid gap-1.5" role="group" aria-label="Cardinal arithmetic: choose a row to see its picture">
          {ROWS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRow(r.id)}
              aria-pressed={row === r.id}
              aria-label={`${r.aria}. Show the picture.`}
              className={`grid gap-1 rounded-lg border px-3 py-2 text-left transition-colors sm:grid-cols-[10rem_1fr] sm:items-center ${
                row === r.id ? 'border-blue-400 bg-blue-500/15' : 'border-slate-700 bg-slate-900/50 hover:bg-slate-800/60'
              }`}
            >
              <span className="font-mono text-base font-semibold text-slate-100">{r.equation}</span>
              <span className="text-xs text-slate-300">{r.proof}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 rounded-lg border border-slate-700 p-2">
          <Picture id={row} />
        </div>
      </div>
      <DemoControls>
        <DemoNote>
          ℵ₀ (aleph null) is the size of ℕ and 2<sup>ℵ₀</sup> the size of the set of all binary strings, which is also the size of ℝ (see the third drawer below). A + is
          a disjoint union and a · a product of sets. Where a row gives two injections, Schröder–Bernstein supplies the bijection.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const T = ({ x, y, children, fill = INK.text, size = 12, anchor = 'middle' }: { x: number; y: number; children: React.ReactNode; fill?: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} fill={fill} fontSize={size} textAnchor={anchor} fontFamily="ui-monospace, monospace">
    {children}
  </text>
);

function Dot({ x, y, text, colour }: { x: number; y: number; text: string; colour: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={12} fill={INK.background} stroke={colour} strokeWidth={1.6} />
      <T x={x} y={y + 4} size={11}>
        {text}
      </T>
    </g>
  );
}

const Line = ({ x1, y1, x2, y2, colour }: { x1: number; y1: number; x2: number; y2: number; colour: string }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={1.6} strokeOpacity={0.8} />
);

function Picture({ id }: { id: RowId }) {
  if (id === 'plus-one') {
    const top: (number | 'star')[] = ['star', 0, 1, 2, 3, 4, 5, 6];
    const xs = (i: number) => 26 + i * 44;
    return (
      <svg viewBox="0 0 360 120" className="mx-auto block w-full max-w-[460px]" role="img" aria-label="Star goes to 0, and each n goes to n + 1">
        {top.map((t, i) => (
          <Line key={i} x1={xs(i)} y1={34} x2={xs(plusOne(t))} y2={86} colour={t === 'star' ? INK.c : INK.arrow} />
        ))}
        {top.map((t, i) => (
          <Dot key={`t${i}`} x={xs(i)} y={22} text={t === 'star' ? '★' : String(t)} colour={t === 'star' ? INK.c : INK.a} />
        ))}
        {top.map((_, i) => (
          <Dot key={`b${i}`} x={xs(i)} y={98} text={String(i)} colour={INK.b} />
        ))}
      </svg>
    );
  }
  if (id === 'plus') {
    const xs = (i: number) => 26 + i * 44;
    const copies = [0, 1] as const;
    return (
      <svg viewBox="0 0 360 170" className="mx-auto block w-full max-w-[460px]" role="img" aria-label="Two copies of the natural numbers sent to the evens and the odds">
        {copies.map((c) =>
          [0, 1, 2, 3].map((n) => <Line key={`${c}${n}`} x1={xs(2 * n + c)} y1={c === 0 ? 30 : 74} x2={xs(mergeCopies(c, n))} y2={136} colour={c === 0 ? INK.a : INK.c} />),
        )}
        {copies.map((c) =>
          [0, 1, 2, 3].map((n) => <Dot key={`d${c}${n}`} x={xs(2 * n + c)} y={c === 0 ? 20 : 64} text={String(n)} colour={c === 0 ? INK.a : INK.c} />),
        )}
        {Array.from({ length: 8 }, (_, i) => (
          <Dot key={`b${i}`} x={xs(i)} y={148} text={String(i)} colour={INK.b} />
        ))}
        <T x={354} y={24} anchor="end" size={10} fill={INK.a}>
          copy 1
        </T>
        <T x={354} y={68} anchor="end" size={10} fill={INK.c}>
          copy 2
        </T>
      </svg>
    );
  }
  if (id === 'times') {
    const G = 5;
    const cell = 40;
    const left = 120;
    return (
      <div>
        <svg viewBox="0 0 360 230" className="mx-auto block w-full max-w-[460px]" role="img" aria-label="The pairs (x, y) for x and y from 0 to 4, each numbered by Cantor's pairing">
          {Array.from({ length: G }, (_, x) =>
            Array.from({ length: G }, (_, y) => {
              const n = pair(x, y);
              return (
                <g key={`${x}${y}`}>
                  <rect x={left + x * cell + 2} y={200 - (y + 1) * cell + 2} width={cell - 4} height={cell - 4} rx={4} fill={n < 15 ? INK.resultSoft : INK.universeSoft} />
                  <T x={left + x * cell + cell / 2} y={200 - y * cell - cell / 2 + 4}>
                    {String(n)}
                  </T>
                </g>
              );
            }),
          )}
          {Array.from({ length: G }, (_, i) => (
            <g key={`ax${i}`}>
              <T x={left + i * cell + cell / 2} y={216} size={10} fill={INK.muted}>
                {String(i)}
              </T>
              <T x={left - 8} y={200 - i * cell - cell / 2 + 4} size={10} fill={INK.muted} anchor="end">
                {String(i)}
              </T>
            </g>
          ))}
          <T x={12} y={110} anchor="start" size={11} fill={INK.muted}>
            x across,
          </T>
          <T x={12} y={126} anchor="start" size={11} fill={INK.muted}>
            y up
          </T>
        </svg>
        <p className="text-center text-xs text-slate-400">
          Walk the diagonals to number every pair. The full walk is in{' '}
          <Link href="/set-theory/infinite-sets" className="text-primary underline underline-offset-2">
            Countable Sets
          </Link>
          .
        </p>
      </div>
    );
  }
  if (id === 'c-plus') {
    const X = (t: number) => 30 + t * 60;
    return (
      <svg viewBox="0 0 360 110" className="mx-auto block w-full max-w-[460px]" role="img" aria-label="The reals squashed into the open interval from 0 to 1, and the naturals placed at 1, 2, 3, 4">
        <line x1={X(0)} y1={60} x2={X(5)} y2={60} stroke={INK.dim} strokeWidth={1.5} />
        <line x1={X(0)} y1={60} x2={X(1)} y2={60} stroke={INK.a} strokeWidth={5} strokeLinecap="butt" />
        <circle cx={X(0)} cy={60} r={5} fill={INK.background} stroke={INK.a} strokeWidth={2} />
        <circle cx={X(1)} cy={60} r={5} fill={INK.background} stroke={INK.a} strokeWidth={2} />
        {[0, 1, 2, 3].map((n) => (
          <circle key={n} cx={X(plusOne(n))} cy={60} r={6} fill={INK.c} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((t) => (
          <T key={t} x={X(t)} y={86} size={10} fill={INK.muted}>
            {String(t)}
          </T>
        ))}
        <T x={X(0.5)} y={36} size={11} fill={INK.a}>
          all of ℝ
        </T>
        <T x={X(3)} y={36} size={11} fill={INK.c}>
          ℕ at 1, 2, 3, …
        </T>
      </svg>
    );
  }
  if (id === 'c-times') {
    const x = '1234';
    const y = '5678';
    const z = interleave(x, y);
    return (
      <div className="space-y-1 py-2 text-center font-mono text-lg tabular-nums">
        <div>
          <span className="text-muted-foreground">(x, y) = (0.</span>
          <span style={{ color: INK.a }}>{x}</span>
          <span className="text-muted-foreground">…, 0.</span>
          <span style={{ color: INK.b }}>{y}</span>
          <span className="text-muted-foreground">…)</span>
        </div>
        <div>
          <span className="text-muted-foreground">z = 0.</span>
          {z.split('').map((d, i) => (
            <span key={i} style={{ color: i % 2 === 0 ? INK.a : INK.b }}>
              {d}
            </span>
          ))}
          <span className="text-muted-foreground">…</span>
        </div>
        <p className="font-sans text-xs text-slate-400">The first tab of this demo does this for any point you choose.</p>
      </div>
    );
  }
  // c-power: weave four binary strings into one.
  const rows = ['101101', '011010', '110001', '000111'];
  const length = 10;
  const woven = weave(rows, length);
  const cell = 30;
  return (
    <svg viewBox="0 0 360 210" className="mx-auto block w-full max-w-[460px]" role="img" aria-label={`Four binary strings woven into one: ${woven}`}>
      {rows.map((row, i) =>
        row.split('').map((bit, j) => {
          const k = pair(i, j);
          const used = k < length;
          return (
            <g key={`${i}${j}`}>
              <rect x={60 + j * cell} y={10 + i * cell} width={cell - 3} height={cell - 3} rx={4} fill={used ? INK.resultSoft : INK.universeSoft} />
              <T x={60 + j * cell + 13} y={10 + i * cell + 18} fill={used ? INK.text : INK.dim}>
                {bit}
              </T>
              {used && (
                <T x={60 + j * cell + 23} y={10 + i * cell + 9} size={8} fill={INK.result}>
                  {String(k)}
                </T>
              )}
            </g>
          );
        }),
      )}
      {rows.map((_, i) => (
        <T key={`s${i}`} x={44} y={10 + i * cell + 18} anchor="end" size={11} fill={SERIES_COLOURS[i]}>
          {`s${['₀', '₁', '₂', '₃'][i]}`}
        </T>
      ))}
      <T x={20} y={160} anchor="start" size={11} fill={INK.muted}>
        woven, places 0 to {String(length - 1)}:
      </T>
      {woven.split('').map((bit, k) => (
        <g key={`w${k}`}>
          <rect x={20 + k * 32} y={170} width={29} height={29} rx={4} fill={INK.resultSoft} />
          <T x={20 + k * 32 + 14.5} y={189}>
            {bit}
          </T>
        </g>
      ))}
    </svg>
  );
}

const SERIES_COLOURS = [INK.a, INK.b, INK.c, INK.ordinal];
