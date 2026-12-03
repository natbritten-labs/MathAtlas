'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FACTORING_RECORDS, heuristicCost, RSA_2048_DIGITS, RSA_250_CORE_YEARS, scientific } from '@/lib/crypto/factoring';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * The records: digits factored against the year, with RSA-2048 far above; then the general number
 * field sieve's heuristic cost against the number of digits, relative to RSA-250 (2020, about
 * 2,700 core-years). Drag along the digits axis, or use the slider, to read off the work.
 */

const SMALL = '10px ui-sans-serif, system-ui, sans-serif';
const D_MIN = 100;
const D_MAX = 700;
const Y_MIN = -6;
const Y_MAX = 14;
const COST_MARGIN = { left: 48, right: 14, top: 14, bottom: 38 };

const REF = heuristicCost('gnfs', 250) as number;
/** log₁₀ of the GNFS work for `digits` digits relative to RSA-250. */
const relative = (digits: number) => (heuristicCost('gnfs', digits) as number) - REF;

function Timeline() {
  const ref = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [1988, 2030], [0, 680], { left: 44, right: 14, top: 14, bottom: 38 });
    drawAxes(ctx, plot, [1990, 2000, 2010, 2020, 2030], [0, 200, 400, 600], { xLabel: 'year', yLabel: 'digits' });
    // RSA-2048, never factored.
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = INK.public;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plot.left, plot.y(RSA_2048_DIGITS));
    ctx.lineTo(plot.left + plot.width, plot.y(RSA_2048_DIGITS));
    ctx.stroke();
    ctx.restore();
    label(ctx, `RSA-2048: ${RSA_2048_DIGITS} digits, never factored`, plot.left + 6, plot.y(RSA_2048_DIGITS) - 10, INK.public, 'left', SMALL);
    drawCurve(
      ctx,
      plot,
      FACTORING_RECORDS.map((r) => [r.year, r.digits]),
      'rgba(248, 113, 113, 0.5)',
      1.5,
    );
    FACTORING_RECORDS.forEach((r, i) => {
      const x = plot.x(r.year);
      const y = plot.y(r.digits);
      disc(ctx, x, y, 5, INK.attack);
      // Alternate labels above and below so the 2019 and 2020 records do not collide.
      const above = i % 2 === 0;
      label(ctx, `${r.name} (${r.year})`, x + (i >= 3 ? -8 : 8), y + (above ? -14 : 14), INK.text, i >= 3 ? 'right' : 'left', SMALL);
    });
  }, []);
  return <canvas ref={ref} className="h-[240px] w-full rounded-md" aria-label="Record factorisations: digits against year, with RSA-2048 far above" />;
}

function CostPlot({ digits, onDigits }: { digits: number; onDigits: (d: number) => void }) {
  const dragging = useRef(false);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [D_MIN, D_MAX], [Y_MIN, Y_MAX], COST_MARGIN);
      drawAxes(ctx, plot, [100, 200, 300, 400, 500, 600, 700], [-6, -3, 0, 3, 6, 9, 12], {
        xLabel: 'digits in n (drag)',
        yLabel: 'work ÷ RSA-250',
        fmtY: (v) => (v < 0 ? `10^−${-v}` : `10^${v}`),
      });
      const pts: [number, number][] = [];
      for (let d = D_MIN; d <= D_MAX; d += 5) pts.push([d, relative(d)]);
      drawCurve(ctx, plot, pts, INK.attack, 2);
      // Today's frontier: the shaded region below RSA-250.
      ctx.fillStyle = 'rgba(248, 113, 113, 0.08)';
      ctx.fillRect(plot.left, plot.top, plot.x(250) - plot.left, plot.height);
      for (const r of FACTORING_RECORDS) {
        disc(ctx, plot.x(r.digits), plot.y(relative(r.digits)), 3.5, INK.text);
      }
      label(ctx, 'records', plot.x(180), plot.y(relative(180)) - 14, INK.dim, 'center', SMALL);
      const yR = relative(RSA_2048_DIGITS);
      disc(ctx, plot.x(RSA_2048_DIGITS), plot.y(yR), 5, INK.public);
      label(ctx, 'RSA-2048', plot.x(RSA_2048_DIGITS) - 8, plot.y(yR) - 12, INK.public, 'right', SMALL);
      // The handle.
      const x = plot.x(digits);
      const y = plot.y(relative(digits));
      ctx.strokeStyle = INK.handle;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x, plot.top + plot.height);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, x, y, 7, INK.handle);
      disc(ctx, x, plot.top + plot.height, 5, INK.handle);
    },
    [digits],
  );
  const toDigits = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [D_MIN, D_MAX], [Y_MIN, Y_MAX], COST_MARGIN);
    return Math.round(Math.min(D_MAX, Math.max(D_MIN, plot.xInv(px))));
  };
  return (
    <canvas
      ref={ref}
      className="h-[240px] w-full touch-none rounded-md"
      aria-label="Heuristic work of the number field sieve relative to RSA-250, against the number of digits"
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        onDigits(toDigits(e));
      }}
      onPointerMove={(e) => {
        if (dragging.current) onDigits(toDigits(e));
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
    />
  );
}

export function RecordsPanel() {
  const [digits, setDigits] = useState(RSA_2048_DIGITS);
  const rel = relative(digits);
  const coreYears = Math.log10(RSA_250_CORE_YEARS) + rel;
  const millionCores = coreYears - 6;
  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <div className="grid gap-3 md:grid-cols-2">
          <Timeline />
          <CostPlot digits={digits} onDigits={setDigits} />
        </div>
        <Legend>
          <Key colour={INK.attack}>records, and the number field sieve’s heuristic cost</Key>
          <Key colour={INK.public} dashed>
            RSA-2048
          </Key>
          <Key colour={INK.handle}>your choice of size</Key>
        </Legend>
        <div className="relative overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="pr-2 font-normal">number</th>
                <th className="pr-2 font-normal">digits (bits)</th>
                <th className="pr-2 font-normal">when</th>
                <th className="font-normal">how, by whom</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {FACTORING_RECORDS.map((r) => (
                <tr key={r.name} className="align-top">
                  <td className="pr-2 font-semibold" style={{ color: INK.attack }}>
                    {r.name}
                  </td>
                  <td className="pr-2 font-mono">
                    {r.digits} ({r.bits})
                  </td>
                  <td className="pr-2">{r.month ? `${r.month} ${r.year}` : r.year}</td>
                  <td>
                    {r.method}; {r.who}
                    {r.effort ? `; ${r.effort}` : ''}. <span className="text-slate-500">{r.source}.</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Digits in n" value={digits} min={D_MIN} max={D_MAX} onValueChange={setDigits} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={digits} label={`digits (about ${Math.round(digits / Math.log10(2))} bits)`} />
          <DemoStat value={rel >= 0 ? scientific(rel) : `1/${scientific(-rel)}`} label="times the work of RSA-250 (heuristic)" tone="rose" />
          <DemoStat value={scientific(coreYears)} label="core-years, scaled from RSA-250’s 2,700" />
          <DemoStat value={scientific(millionCores)} label="years on a million cores" />
        </div>
        <DemoCallout>
          {digits >= 600
            ? `By the same formula, RSA-2048 needs about ${scientific(relative(RSA_2048_DIGITS))} times the work of RSA-250. Even a million cores would need about ${scientific(Math.log10(RSA_250_CORE_YEARS) + relative(RSA_2048_DIGITS) - 6)} years: far longer than the age of the universe, 1.4 × 10¹⁰ years.`
            : `${digits <= 250 ? 'Numbers this size have already been factored. ' : ''}At ${digits} digits, ten more digits multiply the work by about ${(10 ** (relative(digits + 10) - relative(digits))).toFixed(1)}; the factor shrinks slowly as numbers grow, because the cost grows more slowly than exponentially in the digits, though far faster than any power of them.`}
        </DemoCallout>
        <DemoNote>
          The curve is the heuristic exp((64/9)<sup>1/3</sup> (ln n)<sup>1/3</sup> (ln ln n)<sup>2/3</sup>) with the o(1) term dropped, normalised so that RSA-250
          is 1. It is a rough guide: better algorithms or hardware shift it, and records also depend on engineering. Each record’s effort is as reported by the team.
        </DemoNote>
      </DemoControls>
    </>
  );
}
