'use client';

import React, { useEffect, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped, shortBig } from '@/lib/abc/bigint';
import { fermatQualityFloor, powerSum, smallestExcludedExponent, type PowerSum } from '@/lib/abc/fermat';
import { RECORD_TRIPLES } from '@/lib/abc/records';
import { FactorChips } from '../shared/FactorChips';
import { INK } from '../shared/canvas';

/**
 * Left: the quality a solution of xⁿ + yⁿ = zⁿ would need (more than n/3) against the best quality
 * ever found and the explicit bound q < 2. Right: compute xⁿ + yⁿ for any small x, y and n, factor
 * it, and see how far it is from being an n-th power.
 */

const RECORD_Q = RECORD_TRIPLES[0].quality;
const N_MAX = 12;

export function FermatQuality() {
  const [n, setN] = useState(5);
  const [x, setX] = useState(3);
  const [y, setY] = useState(4);
  const [sum, setSum] = useState<PowerSum | null>(null);

  // Factor after paint, so dragging stays smooth; the budget keeps any one factorisation short.
  useEffect(() => {
    let cancelled = false;
    const id = window.setTimeout(() => {
      const s = powerSum(BigInt(x), BigInt(y), n, 30_000);
      if (!cancelled) setSum(s);
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [x, y, n]);

  const floor = fermatQualityFloor(n);
  const fresh = sum && sum.n === n && sum.x === BigInt(x) && sum.y === BigInt(y) ? sum : null;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider label="Exponent n" value={n} min={2} max={N_MAX} step={1} onValueChange={(v) => setN(Math.round(v))} displayValue={`n = ${n}`} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <QualityBars n={n} />
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-3">
            <NumberBox label="x" value={x} onChange={setX} colour={INK.a} />
            <NumberBox label="y" value={y} onChange={setY} colour={INK.b} />
          </div>
          <div className="text-sm">
            <span style={{ color: INK.a }}>{x}</span>
            <sup>{n}</sup> + <span style={{ color: INK.b }}>{y}</span>
            <sup>{n}</sup> = <span className="break-all font-mono" style={{ color: INK.c }}>{grouped(BigInt(x) ** BigInt(n) + BigInt(y) ** BigInt(n))}</span>
          </div>
          {fresh ? (
            <>
              <FactorChips factors={fresh.fc} unknown={fresh.complete ? undefined : fresh.cofactor} />
              <div className="grid grid-cols-2 gap-3">
                <DemoStat value={fresh.quality === null ? '—' : fresh.quality.toFixed(4)} label="quality of (xⁿ, yⁿ, xⁿ + yⁿ)" />
                <DemoStat
                  value={fresh.power ? `${fresh.power.base}^${fresh.power.exponent}` : 'no'}
                  label="is the sum a perfect power?"
                  tone={fresh.power ? 'emerald' : undefined}
                />
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">factoring…</p>
          )}
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.c}>quality a solution would need, more than n/3</Key>
          <Key colour={INK.data}>best quality ever found, {RECORD_Q.toFixed(4)} (Reyssat)</Key>
          <Key colour={INK.conjecture} dashed>
            the explicit bound q &lt; 2
          </Key>
        </Legend>
        <FermatCallout n={n} floor={floor} sum={fresh} />
        <DemoNote>
          If xⁿ + yⁿ = zⁿ in coprime positive whole numbers, then rad(xⁿyⁿzⁿ) = rad(xyz) ≤ xyz &lt; z³, so the quality log zⁿ / log rad is
          more than n/3. Sums are factored exactly; a large factor that does not split in a fraction of a second is shown as a composite
          of unknown factorisation (x and y go up to 999).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function NumberBox({ label, value, onChange, colour }: { label: string; value: number; onChange: (v: number) => void; colour: string }) {
  return (
    <label className="flex flex-col text-xs text-muted-foreground">
      <span style={{ color: colour }}>{label}</span>
      <input
        type="number"
        min={1}
        max={999}
        value={value}
        onChange={(e) => {
          const v = Math.round(Number(e.target.value));
          onChange(Number.isFinite(v) ? Math.min(999, Math.max(1, v)) : 1);
        }}
        className="w-24 rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
        aria-label={label}
      />
    </label>
  );
}

function QualityBars({ n }: { n: number }) {
  const W = 320;
  const H = 220;
  const top = 4.2;
  const ys = (q: number) => H - 24 - (q / top) * (H - 40);
  const bars = Array.from({ length: N_MAX - 1 }, (_, i) => i + 2);
  const bw = (W - 40) / bars.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Quality needed by a Fermat solution for each n">
      <rect width={W} height={H} rx={8} fill={INK.background} />
      {[0, 1, 2, 3, 4].map((q) => (
        <g key={q}>
          <line x1={30} x2={W - 6} y1={ys(q)} y2={ys(q)} stroke={INK.grid} />
          <text x={24} y={ys(q) + 4} fill={INK.dim} fontSize={10} textAnchor="end">
            {q}
          </text>
        </g>
      ))}
      {bars.map((k, i) => {
        const q = Math.min(top, fermatQualityFloor(k));
        const x = 34 + i * bw;
        return (
          <g key={k}>
            <rect x={x} y={ys(q)} width={bw - 4} height={ys(0) - ys(q)} fill={INK.c} opacity={k === n ? 1 : 0.35} rx={2} />
            <text x={x + (bw - 4) / 2} y={H - 8} fill={k === n ? INK.text : INK.dim} fontSize={10} textAnchor="middle">
              {k}
            </text>
          </g>
        );
      })}
      <line x1={30} x2={W - 6} y1={ys(RECORD_Q)} y2={ys(RECORD_Q)} stroke={INK.data} strokeWidth={2} />
      <line x1={30} x2={W - 6} y1={ys(2)} y2={ys(2)} stroke={INK.conjecture} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={W - 8} y={ys(RECORD_Q) + 13} fill={INK.data} fontSize={10} textAnchor="end">
        record {RECORD_Q.toFixed(4)}
      </text>
      <text x={W - 8} y={ys(2) - 5} fill={INK.conjecture} fontSize={10} textAnchor="end">
        q &lt; 2
      </text>
    </svg>
  );
}

function FermatCallout({ n, floor, sum }: { n: number; floor: number; sum: PowerSum | null }) {
  const excluded = smallestExcludedExponent(2);
  if (sum?.power && sum.power.exponent % n === 0 && sum.coprime)
    return (
      <DemoCallout tone="emerald">
        {String(sum.x)}
        <sup>{n}</sup> + {String(sum.y)}
        <sup>{n}</sup> is a perfect {n === 2 ? 'square' : `${n}th power`}. That can only happen for n = 2, where solutions abound
        (Pythagorean triples); Fermat’s Last Theorem says never for n ≥ 3.
      </DemoCallout>
    );
  if (n === 2)
    return <DemoCallout>For n = 2 a solution needs quality above 2/3 only, which is no obstacle at all: 3² + 4² = 5² is already a triple of quality about 0.95.</DemoCallout>;
  if (n >= excluded)
    return (
      <DemoCallout tone="violet">
        A solution with n = {n} would be an abc triple of quality more than {floor.toFixed(2)}. Nothing above {RECORD_Q.toFixed(4)} has ever
        been found, and the explicit form c &lt; rad(abc)² of the conjecture would rule out every n ≥ {excluded} at once, with no
        exceptions to check.
      </DemoCallout>
    );
  if (floor > RECORD_Q)
    return (
      <DemoCallout tone="violet">
        A solution with n = {n} would be an abc triple of quality more than {floor.toFixed(2)}, above every triple ever found (record{' '}
        {RECORD_Q.toFixed(4)}). The conjecture still allows finitely many exceptions, so on its own it does not rule out one particular n; n = 5
        was settled by Dirichlet and Legendre in 1825.
        {sum && sum.quality !== null && ` This sum, ${shortBig(sum.c)}, makes a triple of quality ${sum.quality.toFixed(3)}.`}
      </DemoCallout>
    );
  return (
    <DemoCallout tone="blue">
      For n = {n} a solution needs quality only above {floor.toFixed(2)}, below what real triples reach, so abc alone does not exclude
      small exponents. The conjecture with any ε rules out all large n; n = 3 and 4 were settled long ago by Euler and Fermat.
      {sum && sum.quality !== null && ` This sum, ${shortBig(sum.c)}, makes a triple of quality ${sum.quality.toFixed(3)}.`}
    </DemoCallout>
  );
}
