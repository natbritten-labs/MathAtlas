'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { MAX_LITTLEWOOD_Q, padicValuation, splitById, startLittlewood, stepLittlewood, type LittlewoodState } from '@/lib/diophantine/littlewood';
import { NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker } from '../shared/NumberPicker';
import { INK, disc, drawAxes, drawCurve, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * The p-adic Littlewood conjecture of de Mathan and Teulié (2004): q·|q|_p·‖qα‖ gets arbitrarily
 * small for every real α and prime p. The p-adic factor |q|_p = p^(−v) rewards q divisible by a
 * high power of p. Swept to ten million in chunks; teal dots are record lows, faint ones the
 * records of q‖qα‖ alone.
 */

const OPTIONS: readonly NumberId[] = ['sqrt2', 'phi', 'sqrt3', 'cbrt2', 'pi'];
const PRIMES = [2, 3, 5, 7] as const;
const CHUNK = 40_000;
const BIG_PRIME = 1_000_000_007;

export function PadicLittlewood() {
  const [id, setId] = useState<NumberId>('sqrt2');
  const [p, setP] = useState<number>(2);
  const a = useMemo(() => splitById(id), [id]);
  const st = useRef<LittlewoodState>(startLittlewood());
  const plain = useRef<LittlewoodState>(startLittlewood());
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const restart = (nextId: NumberId, nextP: number) => {
    setId(nextId);
    setP(nextP);
    st.current = startLittlewood();
    plain.current = startLittlewood();
    setRunning(true);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      let more = true;
      while (more && performance.now() - t0 < budget) {
        more = stepLittlewood(st.current, a, null, p, CHUNK, MAX_LITTLEWOOD_Q);
        // A prime above every q makes |q|_p = 1: the plain product q‖qα‖, for comparison.
        stepLittlewood(plain.current, a, null, BIG_PRIME, CHUNK, MAX_LITTLEWOOD_Q);
      }
      setTick((t) => (t + 1) % 1_000_000);
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const s = st.current;
  const last = s.records[s.records.length - 1];
  const quadratic = NUMBERS[id].degree === 2;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 7], [-5, 0], { left: 48, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6, 7], [-5, -4, -3, -2, -1, 0], {
        xLabel: 'q',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      const ref1: [number, number][] = [];
      for (let x = 0.3; x <= 7; x += 0.05) ref1.push([x, -Math.log10(x * Math.LN10)]);
      drawCurve(ctx, plot, ref1, INK.bound, 1.5, [5, 4]);
      for (const r of plain.current.records) disc(ctx, plot.x(Math.log10(r.q)), plot.y(Math.max(-5, Math.log10(r.value))), 2, INK.muted);
      const pts = s.records.map((r) => [Math.log10(r.q), Math.max(-5, Math.log10(r.value))] as [number, number]);
      drawCurve(ctx, plot, pts, INK.convergentSoft, 1.5);
      for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3, INK.convergent);
    },
    [s.q, s.records.length, id, p]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,250px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Record lows of the p-adic Littlewood product" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={s.q.toLocaleString('en-US')} label="q checked so far" />
            <DemoStat value={last ? last.value.toExponential(2) : '—'} label={`smallest q·|q|${sub(p)}·‖qα‖`} tone="teal" />
          </div>
          <div className="text-xs text-muted-foreground">
            Latest records:
            <ul className="mt-1 space-y-0.5 font-mono text-foreground/85">
              {s.records.slice(-5).map((r) => {
                const v = padicValuation(r.q, p);
                return (
                  <li key={r.q}>
                    q = {r.q.toLocaleString('en-US')}
                    {v > 0 ? ` = ${p}${superscript(v)}·${(r.q / p ** v).toLocaleString('en-US')}` : ''}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={(v) => restart(v, p)} options={OPTIONS} />
        <OptionGroup aria-label="prime p" value={p} onValueChange={(v) => restart(id, v)} options={PRIMES.map((x) => ({ value: x, label: `p = ${x}` }))} />
        <div className="flex gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={s.q >= MAX_LITTLEWOOD_Q}>
            {running ? 'Pause' : s.q >= MAX_LITTLEWOOD_Q ? 'Finished' : 'Resume'}
          </ActionButton>
          <ActionButton onClick={() => restart(id, p)}>Restart</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.convergent}>record lows of q·|q|_p·‖qα‖</Key>
          <Key colour={INK.muted}>record lows of q‖qα‖ alone</Key>
          <Key colour={INK.bound} dashed>
            1/log q
          </Key>
        </Legend>
        <PadicCallout
          q={s.q}
          label={NUMBERS[id].label}
          quadratic={quadratic}
          p={p}
          best={last ?? null}
          plainBest={plain.current.records[plain.current.records.length - 1]?.value ?? null}
        />
        <DemoNote>
          |q|<sub>p</sub> = p<sup>−v</sup> when p<sup>v</sup> is the exact power of p dividing q, so multiples of high powers of p get a discount. The p-adic absolute value is
          explained in the p-adic Numbers module.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
function sub(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUB[Number(d)])
    .join('');
}

function PadicCallout({
  q,
  label,
  quadratic,
  p,
  best,
  plainBest,
}: {
  q: number;
  label: string;
  quadratic: boolean;
  p: number;
  best: { q: number; value: number } | null;
  plainBest: number | null;
}) {
  if (q < 10_000 || !best) return <DemoCallout>Sweeping… watch which q set the records.</DemoCallout>;
  const v = padicValuation(best.q, p);
  const where = `q = ${best.q.toLocaleString('en-US')}${v > 0 ? `, a multiple of ${p}${superscript(v)}` : ''}`;
  if (quadratic) {
    return (
      <DemoCallout tone="teal">
        {label} is quadratic, so q‖qα‖ alone stalls (grey){plainBest !== null ? ` at ${plainBest.toFixed(3)}` : ''}, while the p-adic product has reached{' '}
        {best.value.toExponential(2)}, at {where}. For quadratic α de Mathan and Teulié (2004) proved it goes below every bound, roughly like 1/log q along
        well-chosen q, though new records can be millions of steps apart.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      For {label} the smallest value so far is {best.value.toExponential(2)}, at {where}. Whether the product tends to 0 for every α is the open p-adic
      Littlewood conjecture.
    </DemoCallout>
  );
}
