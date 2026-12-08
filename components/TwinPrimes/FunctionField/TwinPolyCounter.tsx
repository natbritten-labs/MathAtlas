'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { MAX_POLYS, countTwinPolys, createPolySieve, irreducibleCount, polyText, runPolySieveFor, twinPolynomialPrediction, type PolySieve, type TwinPolyCount } from '@/lib/twin-primes/function-field';
import { INK, drawAxes, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Count, live, the monic polynomials f of degree n over F_q with f and f + a both irreducible, for
 * each nonzero constant a, and set the count against the Hardy–Littlewood-style prediction
 * S_q·qⁿ/n² that Sawin and Shusterman proved for large q.
 */

const FIELDS = [3, 5, 7] as const;
type Q = (typeof FIELDS)[number];

function maxN(q: number): number {
  let n = 1;
  while (q ** (n + 1) <= MAX_POLYS) n++;
  return n;
}

export function TwinPolyCounter() {
  return (
    <ClientOnly minHeight={560}>
      <TwinPolyCounterInner />
    </ClientOnly>
  );
}

function TwinPolyCounterInner() {
  const [q, setQ] = useState<Q>(3);
  const [nRaw, setN] = useState(8);
  const n = Math.min(nRaw, maxN(q));
  const sieveRef = useRef<PolySieve | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ q: number; n: number; count: TwinPolyCount; examples: [string, string][] } | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    sieveRef.current = createPolySieve(q, n);
    setProgress(0);
    setRunning(true);
  }, [q, n]);

  useChunkedLoop(
    (budget) => {
      const s = sieveRef.current;
      if (!s) return false;
      const more = runPolySieveFor(s, budget);
      const total = s.small.slice(1).reduce((a, l) => a + l.length, 0) || 1;
      const doneSoFar = s.small.slice(1, s.degree).reduce((a, l) => a + l.length, 0) + s.index;
      setProgress(Math.min(1, doneSoFar / total));
      if (!more) {
        const count = countTwinPolys(s);
        const examples: [string, string][] = [];
        for (let i = 0; i < s.irreducible.length && examples.length < 4; i++) {
          const low = i % s.q;
          const j = i - low + ((low + 1) % s.q);
          if (s.irreducible[i] && s.irreducible[j]) examples.push([polyText(i, s.q, s.n), polyText(j, s.q, s.n)]);
        }
        setResult({ q: s.q, n: s.n, count, examples });
        setRunning(false);
      }
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const fresh = result && result.q === q && result.n === n ? result : null;
  const prediction = twinPolynomialPrediction(q, n);
  const ratio = fresh ? fresh.count.average / prediction : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!fresh) return;
      const shifts = fresh.count.twinsByShift;
      const top = Math.max(prediction, ...shifts) * 1.15;
      const plot = makePlot(width, height, [0.4, shifts.length + 0.6], [0, top], { left: 64, right: 12, top: 14, bottom: 34 });
      drawAxes(ctx, plot, shifts.map((_, i) => i + 1), [0, top / 2, top].map((v) => Math.round(v)), { xLabel: 'shift a in f + a', fmtY: (v) => grouped(v) });
      const bw = (plot.width / (shifts.length + 1)) * 0.6;
      shifts.forEach((c, i) => {
        ctx.fillStyle = INK.twin;
        ctx.fillRect(plot.x(i + 1) - bw / 2, plot.y(c), bw, plot.y(0) - plot.y(c));
      });
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = INK.prediction;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(prediction));
      ctx.lineTo(plot.left + plot.width, plot.y(prediction));
      ctx.stroke();
      ctx.restore();
    },
    [fresh, prediction]
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[240px] w-full" role="img" aria-label="Twin irreducible polynomials for each shift, against the prediction" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(q ** n)} label={`monic polynomials of degree ${n}`} tone="cyan" />
          <DemoStat value={fresh ? grouped(fresh.count.irreducibles) : '…'} label={`irreducible (Gauss: ${grouped(irreducibleCount(q, n))})`} tone="cyan" />
          <DemoStat value={fresh ? grouped(Math.round(fresh.count.average)) : '…'} label="twins f, f + a (average over a)" />
          <DemoStat value={ratio !== null ? ratio.toFixed(3) : '…'} label={`count ÷ prediction ${grouped(Math.round(prediction))}`} tone="amber" />
        </div>
        <OptionGroup aria-label="Field" options={FIELDS.map((v) => ({ value: v, label: `F${'₃₅₇'[FIELDS.indexOf(v)]}` }))} value={q} onValueChange={setQ} />
        <LabeledSlider label="degree n" min={2} max={maxN(q)} step={1} value={n} onValueChange={setN} />
        <div className="h-2 rounded bg-muted">
          <div className="h-2 rounded bg-primary" style={{ width: `${(running ? progress : 1) * 100}%` }} />
        </div>
        <Legend>
          <Key colour={INK.twin}>twin pairs counted</Key>
          <Key colour={INK.prediction} dashed>
            <span>prediction S<sub>q</sub>·qⁿ/n²</span>
          </Key>
        </Legend>
        {fresh && fresh.examples.length > 0 && (
          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            {fresh.examples.map(([a, b]) => (
              <span key={a} className="rounded border px-1.5 py-0.5" style={{ borderColor: INK.twin, color: INK.twin }}>
                {a} and {b}
              </span>
            ))}
          </div>
        )}
        <DemoCallout tone="amber">
          {!fresh
            ? 'Sieving the irreducible polynomials…'
            : `Over F${'₃₅₇'[FIELDS.indexOf(q)]}, ${grouped(fresh.count.irreducibles)} of the ${grouped(q ** n)} monic polynomials of degree ${n} are irreducible, exactly Gauss’s count. On average ${grouped(Math.round(fresh.count.average))} of them have f + a irreducible too, ${ratio!.toFixed(3)} times the prediction. ${
                Math.abs(ratio! - 1) < 0.05
                  ? 'That is within 5%.'
                  : n <= 4
                    ? 'At low degree the asymptotic is still rough; raise n.'
                    : 'The fit improves as n or q grows.'
              } Sawin and Shusterman proved the count is asymptotic to the prediction when q is a power of an odd prime p with q > 685090·p²; for these small fields it is still a conjecture, but the numbers already agree.`}
        </DemoCallout>
        <DemoNote>
          The sieve marks every product g·h with g irreducible of degree at most n/2, so what remains is irreducible. Then f and f + a differ only in the
          constant term. Capped at {grouped(MAX_POLYS)} polynomials and run a few milliseconds per frame.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
