'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { DEFAULT_AUTOMATION, automationLongRun, simulateAutomation, type AutomationParams } from '@/lib/economic-growth/future';
import { ECON, TINY_FONT, drawScreenText, frame, legend, line, num, pct, vMarker } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * A semi-endogenous growth model in which machines can do a share β of the
 * tasks in research. Growth of output per person over 150 years, against the
 * baseline with no automation.
 */

const HEIGHT = 340;
const T = 150;
const COLOR = '#c084fc';

export function AutomatedResearch() {
  const [p, setP] = useState<AutomationParams>({ ...DEFAULT_AUTOMATION, beta: 0.4 });
  const run = useMemo(() => simulateAutomation(p, T), [p]);
  const base = useMemo(() => simulateAutomation({ ...p, beta: 0 }, T), [p]);
  const longRun = automationLongRun(p);
  // Zoom in while growth stays modest; show the full 30% scale once it runs away.
  const peak = Math.max(0, ...[...run.rows, ...base.rows].filter((r) => r.t > 0 && Number.isFinite(r.growth)).map((r) => r.growth));
  const yMax = run.explodedAt != null ? 0.3 : Math.min(0.3, Math.max(0.05, Math.ceil(peak * 1.4 * 100) / 100));
  const at = (t: number) => run.rows.find((r) => Math.round(r.t) === t)?.growth;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0, xMax: T, yMin: 0, yMax, yFormat: (v) => pct(v, yMax < 0.1 ? 1 : 0), xFormat: (v) => `${Math.round(v)}`,
        xLabel: 'years from now', yLabel: 'growth of output per person, a year', pad: [40, 14, 34, 44],
      });
      line(ctx, f, base.rows.filter((r) => r.t > 0).map((r) => [r.t, r.growth]), ECON.muted, { width: 1.8, dash: [5, 4] });
      line(ctx, f, run.rows.filter((r) => r.t > 0).map((r) => [r.t, Math.min(r.growth, yMax * 1.03)]), COLOR, { width: 2.4 });
      if (run.explodedAt != null) {
        vMarker(ctx, f, run.explodedAt, `passes 30% a year in year ${Math.round(run.explodedAt)}`, '#f43f5e');
      }
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(f.left, f.Y(0.02));
      ctx.lineTo(f.right, f.Y(0.02));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, '2%: the historical US pace', f.right - 4, f.Y(0.02) - 14, { color: ECON.price, align: 'right', font: TINY_FONT });
      legend(ctx, [{ label: `research ${Math.round(p.beta * 100)}% automated`, color: COLOR }, { label: 'no automation', color: ECON.muted }], f.left + 6, 4, width - 10);
    },
    [run, base, p.beta, yMax]
  );

  const g50 = at(50);
  const g100 = at(100);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Growth path with ${Math.round(p.beta * 100)}% of research automated${run.explodedAt != null ? `; explosive by year ${Math.round(run.explodedAt)}` : ''}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={g50 != null ? pct(g50, 1) : '> 30%'} label="growth in year 50" tone="violet" />
          <DemoStat value={g100 != null ? pct(g100, 1) : '> 30%'} label="growth in year 100" />
          <DemoStat value={pct(base.rows[base.rows.length - 1].growth, 1)} label="without automation, year 150" />
          <DemoStat value={run.explodedAt != null ? `year ${Math.round(run.explodedAt)}` : longRun.explosive ? `after year ${T}` : 'never'} label="growth passes 30% a year" alarming={run.explodedAt != null} />
        </div>
        <DemoCallout>
          {run.explodedAt != null ? (
            <>
              With {Math.round(p.beta * 100)}% of research done by machines and knowledge spillovers of φ = {num(p.phi, 2)}, ideas raise output, output builds
              more research machines, and the feedback loop no longer weakens: growth passes 30% a year by year {Math.round(run.explodedAt)}. This is the
              “explosive growth” scenario. Whether it is plausible depends on whether the last, hardest research tasks can be automated, and whether
              ideas get harder to find faster than machines multiply.
            </>
          ) : p.beta === 0 ? (
            <>
              Without automation this is Jones’s semi-endogenous model: growth settles at a pace set by the growth of the research population, here
              slow because population growth is only {pct(p.n, 1)} a year. With falling fertility, this is Robert Gordon’s world of slowing growth.
            </>
          ) : longRun.explosive ? (
            <>
              With {Math.round(p.beta * 100)}% of research automated and φ = {num(p.phi, 2)}, the feedback from output to research machines no longer
              weakens, so growth keeps accelerating and would pass 30% a year eventually, but not within {T} years: it reaches{' '}
              {pct(run.rows[run.rows.length - 1].growth, 1)} by year {T}. Push automation or φ higher to see the explosion arrive sooner.
            </>
          ) : (
            <>
              Automating {Math.round(p.beta * 100)}% of research lifts growth to {g100 != null ? pct(g100, 1) : '—'} after a century, against{' '}
              {pct(base.rows[base.rows.length - 1].growth, 1)} without it, but growth stays bounded: the tasks still done by people are a bottleneck.
              Push automation or φ higher to find the threshold beyond which growth accelerates without limit.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Share of research tasks automated β" value={p.beta} min={0} max={0.95} step={0.01} displayValue={`${Math.round(p.beta * 100)}%`} onValueChange={(v) => setP((q) => ({ ...q, beta: v }))} />
          <LabeledSlider label="Knowledge spillover φ" value={p.phi} min={-0.5} max={0.95} step={0.05} displayValue={num(p.phi, 2)} onValueChange={(v) => setP((q) => ({ ...q, phi: v }))} />
        </div>
        <DemoNote>
          <MathText>{'Y = A K^α L^(1−α)'}</MathText>, K′ = sY − δK, and new ideas <MathText>{'A′ = θ A^φ (K^β R^(1−β))^λ'}</MathText> with researchers R a fixed share of a population growing at{' '}
          {pct(p.n, 1)} a year; α = {p.alpha}, s = {p.s}, δ = {p.delta}, λ = {p.lambda}. A stylised version of Aghion, Jones and Jones (2019); the numbers are
          illustrative, not a forecast.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
