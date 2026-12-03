'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { formatRat, gcd, ratAdd, ratCanonical, ratLinePoints, ratMul, signed, type Pair } from '@/lib/set-theory/quotients';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Stepper } from './Stepper';

/**
 * Building numbers, tab two: the rationals from pairs of integers. The lattice of pairs (p, q) with
 * −6 ≤ p, q ≤ 6, p across and q up; the row q = 0 is crossed out (not a fraction). The pairs naming one
 * fraction lie on one line through the origin; the canonical pair (lowest terms, q > 0) is ringed. The
 * reader picks two classes and adds or multiplies them as pairs; the answer's line is drawn even when
 * the pair itself lies off the lattice.
 */

const R = 6;
const W = 440;
const MID = W / 2;
const C = (W - 60) / (2 * R);
const px = (p: number) => MID + p * C;
const py = (q: number) => MID - q * C;
const SYM = { add: '+', mul: '×' } as const;

/** The segment of the line through the origin and (p, q) that fits in the plotted square. */
function lineEnds([p, q]: Pair): [number, number, number, number] {
  const t = (R + 0.4) / Math.max(Math.abs(p), Math.abs(q));
  return [px(-t * p), py(-t * q), px(t * p), py(t * q)];
}

/** A factor in a product, with brackets round a negative. */
const f = (v: number) => (v < 0 ? `(${signed(v)})` : String(v));

/** Skip q = 0 when stepping a denominator. */
const nonZero = (next: number, prev: number) => (next === 0 ? (next > prev ? 1 : -1) : next);

export function RationalsPanel() {
  const [X, setX] = useState<[number, number]>([2, 3]);
  const [Y, setY] = useState<[number, number]>([-1, 2]);
  const [op, setOp] = useState<'add' | 'mul'>('add');
  const [target, setTarget] = useState<'X' | 'Y'>('X');

  const Z = op === 'add' ? ratAdd(X, Y) : ratMul(X, Y);
  const cx = ratCanonical(X)!;
  const cy = ratCanonical(Y)!;
  const cz = ratCanonical(Z)!;
  const zIsZero = cz[0] === 0;

  // Faint rays: one line for every class with a lattice point in view.
  const rays = useMemo(() => {
    const seen = new Set<string>();
    const out: [number, number][] = [];
    for (let p = -R; p <= R; p++)
      for (let q = 1; q <= R; q++) {
        if (gcd(p, q) !== 1) continue;
        const key = `${p},${q}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push([p, q]);
        }
      }
    return out;
  }, []);

  const onX = useMemo(() => new Set(ratLinePoints(X, R).map((z) => z.join())), [X]);
  const onY = useMemo(() => new Set(ratLinePoints(Y, R).map((z) => z.join())), [Y]);
  const onZ = useMemo(() => new Set(ratLinePoints(Z, R).map((z) => z.join())), [Z]);

  const tap = (p: number, q: number) => {
    if (q === 0) return;
    if (target === 'X') {
      setX([p, q]);
      setTarget('Y');
    } else {
      setY([p, q]);
      setTarget('X');
    }
  };

  const inView = (z: Pair) => Math.abs(z[0]) <= R && Math.abs(z[1]) <= R;
  const raw = (z: Pair) => `(${signed(z[0])}, ${signed(z[1])})`;

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:p-4">
        <svg viewBox={`0 0 ${W} ${W}`} className="h-auto w-full rounded-lg" style={{ background: INK.background }} role="img" aria-label={`Pairs of integers: the line through ${raw(X)} is the fraction ${formatRat(X)}, through ${raw(Y)} is ${formatRat(Y)}, and their ${op === 'add' ? 'sum' : 'product'} is ${formatRat(Z)}`}>
          {rays.map(([p, q]) => {
            const [x1, y1, x2, y2] = lineEnds([p, q]);
            return <line key={`${p},${q}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.grid} strokeWidth={0.8} opacity={0.6} />;
          })}
          {/* q = 0 is not allowed */}
          <line x1={px(-R) - 10} x2={px(R) + 10} y1={py(0)} y2={py(0)} stroke={INK.bad} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.6} />
          <text x={px(R) + 12} y={py(0) - 6} textAnchor="end" fontSize={10} fill={INK.bad} opacity={0.85}>
            q = 0: not a fraction
          </text>
          <text x={W - 10} y={py(0) + 16} textAnchor="end" fontSize={12} fill={INK.muted}>
            p
          </text>
          <text x={px(0) + 8} y={16} fontSize={12} fill={INK.muted}>
            q
          </text>
          {/* the three classes in play */}
          {!zIsZero && <ClassLine z={Z} colour={INK.result} />}
          <ClassLine z={X} colour={INK.a} />
          <ClassLine z={Y} colour={INK.b} />
          {zIsZero && <ClassLine z={Z} colour={INK.result} />}
          {/* lattice points */}
          {Array.from({ length: (2 * R + 1) * (2 * R + 1) }, (_, i) => {
            const p = (i % (2 * R + 1)) - R;
            const q = Math.floor(i / (2 * R + 1)) - R;
            const key = `${p},${q}`;
            const colour = q === 0 ? INK.bad : onZ.has(key) ? INK.result : onX.has(key) ? INK.a : onY.has(key) ? INK.b : INK.muted;
            const strong = onX.has(key) || onY.has(key) || onZ.has(key);
            return (
              <g key={key} onClick={() => tap(p, q)} className={q === 0 ? undefined : 'cursor-pointer'} aria-hidden>
                <circle cx={px(p)} cy={py(q)} r={C / 2} fill="transparent" />
                <circle cx={px(p)} cy={py(q)} r={strong ? 4 : 2.3} fill={colour} opacity={q === 0 ? 0.35 : strong ? 1 : 0.55} />
              </g>
            );
          })}
          {/* the canonical pair of each class */}
          {[
            [cx, INK.a],
            [cy, INK.b],
            [cz, INK.result],
          ].map(([z, colour], i) =>
            inView(z as Pair) ? <circle key={i} cx={px((z as Pair)[0])} cy={py((z as Pair)[1])} r={9 + i} fill="none" stroke={colour as string} strokeWidth={2.5} /> : null,
          )}
        </svg>

        <div className="space-y-3">
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="mb-1 text-xs text-muted-foreground">First pair (p, q), standing for p/q</div>
            <div className="flex flex-wrap items-center gap-2">
              <Stepper label="First pair, p" value={X[0]} min={-R} max={R} onChange={(v) => setX([v, X[1]])} colour={INK.a} />
              <Stepper label="First pair, q" value={X[1]} min={-R} max={R} onChange={(v) => setX([X[0], nonZero(v, X[1])])} colour={INK.a} />
            </div>
            <div className="mb-1 mt-2 text-xs text-muted-foreground">Second pair (r, s)</div>
            <div className="flex flex-wrap items-center gap-2">
              <Stepper label="Second pair, r" value={Y[0]} min={-R} max={R} onChange={(v) => setY([v, Y[1]])} colour={INK.b} />
              <Stepper label="Second pair, s" value={Y[1]} min={-R} max={R} onChange={(v) => setY([Y[0], nonZero(v, Y[1])])} colour={INK.b} />
            </div>
          </div>
          <div className="space-y-1 font-mono text-sm leading-relaxed">
            <div>
              <span style={{ color: INK.a }}>{raw(X)}</span> lies on the line of <span style={{ color: INK.a }}>{formatRat(X)}</span>, simplest name {raw(cx)}
            </div>
            <div>
              <span style={{ color: INK.b }}>{raw(Y)}</span> lies on the line of <span style={{ color: INK.b }}>{formatRat(Y)}</span>, simplest name {raw(cy)}
            </div>
            <div>
              {raw(X)} {SYM[op]} {raw(Y)} ={' '}
              {op === 'add'
                ? `(${f(X[0])}·${f(Y[1])} + ${f(Y[0])}·${f(X[1])}, ${f(X[1])}·${f(Y[1])})`
                : `(${f(X[0])}·${f(Y[0])}, ${f(X[1])}·${f(Y[1])})`}{' '}
              = <span style={{ color: INK.result }}>{raw(Z)}</span>
            </div>
            <div>
              which is <span style={{ color: INK.result }}>{formatRat(Z)}</span> = {formatRat(X)} {SYM[op]} {formatRat(Y)}
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Choose the operation"
            options={[
              { value: 'add', label: 'Add' },
              { value: 'mul', label: 'Multiply' },
            ]}
            value={op}
            onValueChange={setOp}
          />
          <OptionGroup
            aria-label="Which pair a tap sets"
            options={[
              { value: 'X', label: 'Tap sets the first pair', tone: 'cyan' },
              { value: 'Y', label: 'Tap sets the second pair', tone: 'amber' },
            ]}
            value={target}
            onValueChange={setTarget}
          />
        </div>
        <DemoCallout>
          {`(p, q) and (p′, q′) name the same fraction when pq′ = p′q, which says they lie on one line through the origin. Tap another point on the ${formatRat(X)} line: the pair changes, the answer’s line does not.${
            inView(Z) ? '' : ` The answer pair ${raw(Z)} is off the picture, but its line is drawn.`
          }`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.a}>first class</Key>
          <Key colour={INK.b}>second class</Key>
          <Key colour={INK.result}>the answer’s class</Key>
          <Key colour={INK.bad} dashed>
            q = 0, left out
          </Key>
        </Legend>
        <DemoNote>p runs across and q up. Each faint line through the origin is one rational number; the ringed point on a line is its simplest name, in lowest terms with q positive.</DemoNote>
      </DemoControls>
    </>
  );
}

function ClassLine({ z, colour }: { z: Pair; colour: string }) {
  const c = ratCanonical(z);
  if (!c) return null;
  const [x1, y1, x2, y2] = lineEnds(c);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />;
}
