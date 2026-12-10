'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { logLinearFit } from '@/lib/knots/separation';
import { type KnotRecord, PRIME_KNOT_COUNTS, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { INK } from '../shared/palette';

/**
 * Counts of prime knots by crossing number on a log scale, coloured by the tabulation that first
 * reached them. Fit an exponential through a chosen range, predict the 20-crossing count, then
 * reveal Thistlethwaite's 2025 figure. The bundled table's own counts are checked against the
 * published ones up to 12 crossings.
 */

const TWENTY = 1_847_319_428;
const TWENTY_ALTERNATING = 199_631_989;
const POINTS: [number, number][] = [...PRIME_KNOT_COUNTS.map(([n, c]) => [n, c] as [number, number]), [20, TWENTY]];

const SOURCE = (n: number) =>
  n <= 16
    ? { label: 'Hoste, Thistlethwaite and Weeks (1998)', colour: '#fdba74' }
    : n <= 19
      ? { label: 'Burton (2020)', colour: '#fb923c' }
      : { label: 'Thistlethwaite (2025)', colour: '#ea580c' };

const W = 380;
const H = 230;
const PAD = { l: 38, r: 10, t: 12, b: 28 };
const MAX_LOG = 10;
const x = (n: number) => PAD.l + ((n - 2.5) / 18) * (W - PAD.l - PAD.r);
const y = (c: number) => H - PAD.b - (Math.log10(c) / MAX_LOG) * (H - PAD.t - PAD.b);
const BAR = ((W - PAD.l - PAD.r) / 18) * 0.7;

const fmt = (c: number) => Math.round(c).toLocaleString('en-GB');

export function TabulationGrowth() {
  const [lo, setLo] = useState(13);
  const [hi, setHi] = useState(19);
  const [revealed, setRevealed] = useState(false);
  const [table, setTable] = useState<KnotRecord[]>(() => knotsTo10());

  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t));
    return () => {
      live = false;
    };
  }, []);

  const from = Math.min(lo, hi - 1);
  const fit = useMemo(() => logLinearFit(PRIME_KNOT_COUNTS, from, hi), [from, hi]);
  const predicted = fit.predict(20);
  const error = (predicted - TWENTY) / TWENTY;

  // The bundled table's own counts and alternating shares, recomputed from the records.
  const own = useMemo(() => {
    const m = new Map<number, { all: number; alt: number }>();
    for (const k of table) {
      if (k.crossings === 0) continue;
      const e = m.get(k.crossings) ?? { all: 0, alt: 0 };
      e.all++;
      if (k.alternating) e.alt++;
      m.set(k.crossings, e);
    }
    return m;
  }, [table]);
  const published = new Map(PRIME_KNOT_COUNTS);
  const ownMax = Math.max(...own.keys());
  const allMatch = [...own].every(([n, e]) => published.get(n) === e.all);
  const share12 = own.get(ownMax)!.alt / own.get(ownMax)!.all;
  const share20 = TWENTY_ALTERNATING / TWENTY;

  const ratios = POINTS.slice(1).map(([n, c], i) => [n, c / POINTS[i][1]] as const);

  return (
    <DemoFrame>
      <div className="p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Number of prime knots by crossing number, on a logarithmic scale">
          {[0, 2, 4, 6, 8, 10].map((e) => (
            <g key={e}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(10 ** e)} y2={y(10 ** e)} stroke={INK.grid} />
              <text x={PAD.l - 4} y={y(10 ** e) + 3} fontSize={8} fill={INK.dim} textAnchor="end">
                {e === 0 ? (
                  '1'
                ) : (
                  <>
                    10
                    <tspan dy={-3} fontSize={6}>
                      {e}
                    </tspan>
                  </>
                )}
              </text>
            </g>
          ))}
          {POINTS.map(([n, c]) => {
            const hidden = n === 20 && !revealed;
            const inFit = n >= from && n <= hi;
            return (
              <g key={n}>
                {hidden ? (
                  <rect x={x(n) - BAR / 2} y={PAD.t} width={BAR} height={H - PAD.b - PAD.t} fill="none" stroke={INK.muted} strokeDasharray="3 3" />
                ) : (
                  <rect x={x(n) - BAR / 2} y={y(c)} width={BAR} height={Math.max(1, H - PAD.b - y(c))} fill={SOURCE(n).colour} opacity={inFit ? 1 : 0.55}>
                    <title>{`${n} crossings: ${fmt(c)} (${SOURCE(n).label})`}</title>
                  </rect>
                )}
                {own.has(n) && <circle cx={x(n)} cy={y(own.get(n)!.all)} r={2.6} fill={INK.knot} stroke="#0a0a1a" strokeWidth={0.8} />}
                <text x={x(n)} y={H - PAD.b + 10} fontSize={8} fill={inFit ? INK.text : INK.dim} textAnchor="middle">
                  {n}
                </text>
              </g>
            );
          })}
          <line x1={x(from)} y1={y(fit.predict(from))} x2={x(20)} y2={y(predicted)} stroke={INK.highlight} strokeWidth={1.4} strokeDasharray="4 3" />
          <circle cx={x(20)} cy={y(predicted)} r={3.4} fill="none" stroke={INK.highlight} strokeWidth={1.4} />
          <text x={W - PAD.r} y={H - 2} fontSize={8} fill={INK.dim} textAnchor="end">
            crossings
          </text>
        </svg>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          {[3, 17, 20].map((n) => (
            <span key={n}>
              <span style={{ color: SOURCE(n).colour }}>■</span> {SOURCE(n).label}
            </span>
          ))}
          <span>
            <span style={{ color: INK.knot }}>●</span> counted from this page’s table
          </span>
          <span>
            <span style={{ color: INK.highlight }}>- -</span> your fit
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-3 sm:grid-cols-4">
        <DemoStat value={`×${fit.factor.toFixed(2)}`} label={`Growth per crossing, fitted on ${from}–${hi}`} tone="amber" />
        <DemoStat value={fmt(predicted)} label="Predicted for 20 crossings" tone="amber" />
        <DemoStat value={revealed ? fmt(TWENTY) : 'hidden'} label="Counted (Thistlethwaite, 2025)" tone="orange" />
        <DemoStat value={revealed ? `${error > 0 ? '+' : ''}${(error * 100).toFixed(1)}%` : '?'} label="Prediction error" tone={revealed ? 'rose' : undefined} />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fit from" value={from} min={3} max={18} onValueChange={(v) => setLo(v)} displayValue={`${from} crossings`} />
          <LabeledSlider label="Fit to" value={hi} min={4} max={19} onValueChange={(v) => setHi(Math.max(v, 4))} displayValue={`${hi} crossings`} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRevealed((r) => !r)}>
            {revealed ? 'Hide the 20-crossing count' : 'Reveal the 20-crossing count'}
          </ActionButton>
        </div>
        <div className="overflow-x-auto">
          <div className="flex min-w-max gap-1 text-[10px] text-muted-foreground">
            <span className="pr-1">Ratio to the previous count:</span>
            {ratios
              .filter(([n]) => n >= 10 && (n < 20 || revealed))
              .map(([n, r]) => (
                <span key={n} className="rounded bg-muted/40 px-1">
                  {n}: ×{r.toFixed(2)}
                </span>
              ))}
          </div>
        </div>
        <DemoCallout>
          {!revealed ? (
            <>
              A straight line on this scale is exponential growth. Fitted on {from}–{hi} crossings, it multiplies by {fit.factor.toFixed(2)} per crossing and
              predicts {fmt(predicted)} prime knots with 20 crossings. Choose your range, then reveal the count.
            </>
          ) : (
            <>
              Thistlethwaite counted {fmt(TWENTY)} prime knots with 20 crossings, and Burton matched the number independently. Your fit {error < 0 ? 'falls short' : 'overshoots'}{' '}
              by {Math.abs(error * 100).toFixed(1)}%: the ratio between successive counts is still rising, ×{(TWENTY / PRIME_KNOT_COUNTS[16][1]).toFixed(2)} from 19 to
              20, so {from < 15 ? 'starting the fit later helps, but not enough' : 'any straight-line fit lags behind'}. Only {(share20 * 100).toFixed(1)}% of the 20-crossing
              knots are alternating, against {(share12 * 100).toFixed(0)}% at {ownMax} crossings in this page’s table.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Counts up to 16 crossings: Hoste, Thistlethwaite and Weeks, Mathematical Intelligencer 20 (1998); 17–19: Burton, SoCG 2020; 20: Thistlethwaite, Algebraic
          and Geometric Topology 25 (2025). A knot and its mirror image count once. The cyan dots are recounted from the bundled table (data: KnotInfo, Livingston and
          Moore) up to {ownMax} crossings and {allMatch ? 'agree with the published counts' : 'do not all agree with them'}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
