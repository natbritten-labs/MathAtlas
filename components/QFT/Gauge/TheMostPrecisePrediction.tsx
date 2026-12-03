'use client';

import React, { useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  ALPHA_INVERSE,
  G2_COEFFICIENTS,
  G2_MEASURED,
  G2_OTHER_TERMS,
  G2_OTHER_TERMS_FROM_ORDER,
  G2_TENTH_ORDER,
  G2_TENTH_ORDER_DIAGRAMS,
  alphaInverseFromAnomaly,
  alphaInverseFromAnomalyUncertainty,
  g2OtherTermsTotal,
  g2Prediction,
  g2PredictionUncertainty,
  g2Terms,
  matchingDecimals,
  type AlphaKey,
  type TenthOrderKey,
} from '@/lib/qft/gauge';
import { INK, disc, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import type { Plot } from '@/components/Complexity/shared/canvas';
import { fixed, sig } from '../Vacuum/plot';

/**
 * The electron's anomalous magnetic moment a = (g − 2)/2, summed order by
 * order from published coefficients and set against the measurement. Every
 * number is sourced data from lib/qft/gauge.ts; nothing here is simulated.
 */

const DECIMALS = 14;
/** The plots show a in units of 10⁻¹² after subtracting this many of them. */
const A_OFFSET = 1159652180;
const ALPHA_OFFSET = 137.035999;
/** The uncertainty that comes from the input α. */
const ALPHA_COLOUR = '#fb923c';

const ORDER_NAMES = ['Dirac', 'one loop', 'two loops', 'three loops', 'four loops', 'five loops'];
const DIAGRAMS = [...G2_COEFFICIENTS.map((c) => c.diagrams), G2_TENTH_ORDER_DIAGRAMS];

/** "0.00115965218059" → ["0.", "001", "159", "652", "180", "59"]. */
function grouped(value: number): string[] {
  const decimals = value.toFixed(DECIMALS).split('.')[1];
  const out = ['0.'];
  for (let k = 0; k < decimals.length; k += 3) out.push(decimals.slice(k, k + 3));
  return out;
}

/** 1/α written as 137.035 999 160 (15). */
function alphaText(value: number, uncertainty: number): string {
  const [whole, decimals] = value.toFixed(9).split('.');
  return `${whole}.${decimals.slice(0, 3)} ${decimals.slice(3, 6)} ${decimals.slice(6)} (${Math.round(uncertainty * 1e9)})`;
}

function Digits({ value, matched, plain = false }: { value: number; matched: number; plain?: boolean }) {
  let index = 0;
  return (
    <span className="whitespace-nowrap font-mono text-lg font-bold tabular-nums sm:text-2xl">
      {grouped(value).map((group, g) => (
        <span key={g} className={g > 1 ? 'ml-[0.35em]' : undefined}>
          {g === 0
            ? group
            : [...group].map((digit) => {
                const k = index++;
                const colour = plain ? INK.sampled : k < matched ? INK.exact : k === matched ? INK.vertex : INK.muted;
                return (
                  <span key={k} style={{ color: colour }}>
                    {digit}
                  </span>
                );
              })}
        </span>
      ))}
    </span>
  );
}

/** A value with a one-sigma bar on a horizontal axis. */
function interval(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  y: number,
  value: number,
  error: number,
  colour: string,
  text: string,
  bold: boolean,
) {
  const py = plot.y(y);
  const clamp = (v: number) => Math.max(plot.left, Math.min(plot.left + plot.width, plot.x(v)));
  ctx.save();
  ctx.globalAlpha = bold ? 1 : 0.55;
  ctx.strokeStyle = colour;
  ctx.lineWidth = bold ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(clamp(value - error), py);
  ctx.lineTo(clamp(value + error), py);
  for (const end of [value - error, value + error]) {
    ctx.moveTo(clamp(end), py - 5);
    ctx.lineTo(clamp(end), py + 5);
  }
  ctx.stroke();
  disc(ctx, clamp(value), py, bold ? 4.5 : 3.5, colour);
  ctx.restore();
  const right = plot.x(value) < plot.left + plot.width / 2;
  label(ctx, text, right ? clamp(value + error) + 8 : clamp(value - error) - 8, py, colour, right ? 'left' : 'right');
}

export function TheMostPrecisePrediction() {
  const [order, setOrder] = useState(5);
  const [alphaKey, setAlphaKey] = useState<AlphaKey>('rubidium');
  const [tenthKey, setTenthKey] = useState<TenthOrderKey>('volkov-2024');
  const [others, setOthers] = useState(true);

  const alpha = ALPHA_INVERSE[alphaKey];
  const tenth = G2_TENTH_ORDER[tenthKey];
  const measured = G2_MEASURED;
  const terms = g2Terms(alpha.value, tenth.value);
  const prediction = g2Prediction(alpha.value, tenth.value, order, others);
  const matched = matchingDecimals(prediction, measured.value, DECIMALS);
  const complete = order === 5 && others;
  const gap = prediction - measured.value;

  // The complete prediction with each α, and its error budget.
  const full = (['rubidium', 'caesium'] as const).map((key) => {
    const input = ALPHA_INVERSE[key];
    const value = g2Prediction(input.value, tenth.value);
    const budget = g2PredictionUncertainty(input, tenth);
    const difference = value - measured.value;
    return { key, input, value, budget, difference, sigma: difference / Math.hypot(budget.total, measured.uncertainty) };
  });
  const chosen = full.find((f) => f.key === alphaKey) ?? full[0];
  const alphaFromG = alphaInverseFromAnomaly(measured.value, tenth.value);
  const alphaFromGError = alphaInverseFromAnomalyUncertainty(measured, tenth);
  const diagramsSoFar = DIAGRAMS.slice(0, order).reduce((s, d) => s + d, 0);
  const otherTotal = g2OtherTermsTotal();
  const othersApply = others && order >= G2_OTHER_TERMS_FROM_ORDER;

  const termsRef = useCanvas(
    (ctx, width, height) => {
      const rows = 6;
      const lo = -16.5;
      const hi = -2;
      const plot = makePlot(width, height, [lo, hi], [0, rows], { left: 12, right: 14, top: 22, bottom: 40 });
      drawAxes(ctx, plot, [-16, -14, -12, -10, -8, -6, -4, -2], [], {
        xLabel: 'size of each contribution to a (logarithmic)',
        fmtX: (v) => `10^−${Math.abs(v)}`,
      });
      const rowHeight = plot.height / rows;
      const bar = (row: number, size: number, colour: string, text: string, textColour: string) => {
        const top = plot.top + row * rowHeight;
        const end = plot.x(Math.max(lo, Math.log10(size)));
        ctx.fillStyle = colour;
        ctx.fillRect(plot.left, top + rowHeight * 0.5, Math.max(2, end - plot.left), rowHeight * 0.36);
        label(ctx, text, plot.left + 4, top + rowHeight * 0.26, textColour);
      };
      terms.forEach((term, k) => {
        const n = k + 1;
        const state = n <= order ? 'in' : n === order + 1 ? 'next' : 'later';
        const colour = state === 'in' ? INK.gauge : state === 'next' ? INK.vertex : 'rgba(148, 163, 184, 0.3)';
        const text = `${term < 0 ? '−' : '+'}${sig(Math.abs(term), 3)}   order ${n}${state === 'next' ? ', the next term' : ''} · ${DIAGRAMS[k].toLocaleString('en-US').replace(',', ' ')} diagram${DIAGRAMS[k] > 1 ? 's' : ''}`;
        bar(k, Math.abs(term), colour, text, state === 'later' ? INK.dim : state === 'next' ? INK.vertex : INK.text);
      });
      bar(
        5,
        otherTotal,
        othersApply ? INK.ir : 'rgba(148, 163, 184, 0.3)',
        `+${sig(otherTotal, 3)}   muon, tau, hadrons and the weak force`,
        othersApply ? INK.text : INK.dim,
      );

      // What limits the comparison.
      const line = (size: number, colour: string, text: string, atTop: boolean) => {
        const px = plot.x(Math.log10(size));
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.restore();
        label(ctx, text, px + 5, atTop ? 11 : plot.top + plot.height - 8, colour);
      };
      line(measured.uncertainty, INK.sampled, 'error of the measurement', true);
      line(chosen.budget.alpha, ALPHA_COLOUR, 'error from α', false);
    },
    [order, alphaKey, tenthKey, others],
  );

  const pullRef = useCanvas(
    (ctx, width, height) => {
      const half = height / 2;
      const margin = { left: 14, right: 14, top: 26, bottom: 36 };

      // Top: the anomaly.
      const top = makePlot(width, half, [-0.7, 2.5], [0, 3], margin);
      drawAxes(ctx, top, [-0.5, 0, 0.5, 1, 1.5, 2, 2.5], [], {
        xLabel: `a × 10^12 − ${A_OFFSET.toLocaleString('en-US').replace(/,/g, ' ')}`,
      });
      const shifted = (a: number) => a * 1e12 - A_OFFSET;
      label(ctx, 'the anomaly a', top.left + 2, 12, INK.text);
      interval(ctx, top, 2.45, shifted(measured.value), measured.uncertainty * 1e12, INK.sampled, 'measured', true);
      full.forEach((f, k) =>
        interval(
          ctx,
          top,
          1.55 - 0.9 * k,
          shifted(f.value),
          f.budget.total * 1e12,
          INK.exact,
          `theory, ${f.key} α`,
          f.key === alphaKey,
        ),
      );
      if (!complete) {
        const x = shifted(prediction);
        const offRight = x > 2.5;
        label(
          ctx,
          `${offRight ? '' : '← '}your sum is off this axis by ${sig(Math.abs(gap) * 1e12, 2)}${offRight ? ' →' : ''}`,
          offRight ? top.left + top.width - 2 : top.left + 2,
          top.top + top.height - 9,
          INK.vertex,
          offRight ? 'right' : 'left',
        );
      }

      // Bottom: the fine-structure constant.
      ctx.save();
      ctx.translate(0, half);
      const bottom = makePlot(width, half, [0, 250], [0, 3], margin);
      drawAxes(ctx, bottom, [0, 50, 100, 150, 200, 250], [], { xLabel: `(1/α − ${ALPHA_OFFSET}) × 10^9` });
      label(ctx, 'the fine-structure constant, three ways', bottom.left + 2, 12, INK.text);
      const scaled = (v: number) => (v - ALPHA_OFFSET) * 1e9;
      const { caesium, rubidium } = ALPHA_INVERSE;
      interval(ctx, bottom, 2.45, scaled(caesium.value), caesium.uncertainty * 1e9, INK.sampled, 'caesium recoil', alphaKey === 'caesium');
      interval(ctx, bottom, 1.55, scaled(rubidium.value), rubidium.uncertainty * 1e9, INK.sampled, 'rubidium recoil', alphaKey === 'rubidium');
      interval(ctx, bottom, 0.65, scaled(alphaFromG), alphaFromGError * 1e9, INK.exact, 'from g and the theory', true);
      ctx.restore();
    },
    [order, alphaKey, tenthKey, others],
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="w-24 text-xs text-slate-400">measured</span>
          <Digits value={measured.value} matched={DECIMALS} plain />
          <span className="font-mono text-xs text-slate-400">± 0.000 000 000 000 13</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="w-24 text-xs text-slate-400">
            {order === 0 ? 'Dirac' : `to order ${order}`}
          </span>
          <Digits value={prediction} matched={matched} />
          <span className="font-mono text-xs text-slate-400">
            {matched} of {DECIMALS} decimal places agree
          </span>
        </div>
        <p className="text-xs text-slate-400">
          a = (g − 2)/2 for the electron. <span style={{ color: INK.exact }}>Emerald</span> digits agree with the
          measurement; the first that does not is <span style={{ color: INK.vertex }}>rose</span>.
        </p>
      </div>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={termsRef}
          className="h-[320px] w-full"
          role="img"
          aria-label={`Bars on a logarithmic axis for the five terms of the series, ${terms
            .map((t) => sig(t, 2))
            .join(', ')}, and the ${sig(otherTotal, 2)} from other particles, with the measurement error ${sig(
            measured.uncertainty,
            2,
          )} and the error from α ${sig(chosen.budget.alpha, 2)} marked`}
        />
        <canvas
          ref={pullRef}
          className="h-[320px] w-full"
          role="img"
          aria-label={`Top: the measured anomaly and the complete prediction with each value of α; the rubidium prediction is ${fixed(
            full[0].difference * 1e12,
            2,
          )} and the caesium prediction ${fixed(full[1].difference * 1e12, 2)} parts in 10 to the 12 from the measurement. Bottom: 1/α from caesium, from rubidium and from g with the theory.`}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label="Order of perturbation theory (number of loops)"
          value={order}
          displayValue={`${order}: ${ORDER_NAMES[order]}`}
          min={0}
          max={5}
          step={1}
          onValueChange={(v) => setOrder(Math.round(v))}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">α measured with:</span>
          <OptionGroup
            aria-label="Which measurement of the fine-structure constant"
            options={(['rubidium', 'caesium'] as const).map((key) => ({ value: key, label: ALPHA_INVERSE[key].name }))}
            value={alphaKey}
            onValueChange={setAlphaKey}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Five-loop coefficient from:</span>
          <OptionGroup
            aria-label="Which calculation of the tenth-order coefficient"
            options={(Object.keys(G2_TENTH_ORDER) as TenthOrderKey[]).map((key) => ({
              value: key,
              label: `${G2_TENTH_ORDER[key].name}${G2_TENTH_ORDER[key].superseded ? ' (superseded)' : ''}`,
            }))}
            value={tenthKey}
            onValueChange={setTenthKey}
          />
          <ToggleButton pressed={others} onPressedChange={setOthers} tone="teal">
            Other particles
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${gap > 0 ? '+' : ''}${Math.abs(gap) < 1e-10 ? fixed(gap * 1e12, 2) : sig(gap * 1e12, 3)}`}
            label="your sum minus the measurement, in units of 10^−12"
            tone={Math.abs(gap) < 2e-12 ? 'emerald' : 'rose'}
          />
          <DemoStat
            value={complete ? `${fixed(Math.abs(chosen.sigma), 1)} σ` : '—'}
            label="complete prediction against measurement, combined errors"
            tone="violet"
          />
          <DemoStat
            value={`${fixed(chosen.budget.alpha * 1e12, 3)} / ${fixed(Math.hypot(chosen.budget.tenthOrder, chosen.budget.hadronic) * 1e12, 3)} / ${fixed(measured.uncertainty * 1e12, 2)}`}
            label="errors (10^−12): from α / from the theory / of the measurement"
            tone="orange"
          />
          <DemoStat
            value={order === 0 ? '0' : diagramsSoFar.toLocaleString('en-US').replace(',', ' ')}
            label={`Feynman diagrams summed through order ${order}`}
            tone="violet"
          />
        </div>

        <DemoCallout tone={complete ? 'emerald' : 'violet'}>
          {order === 0 && (
            <>
              Dirac’s equation of 1928 gives g = 2 exactly, so a = 0. Kusch and Foley found in 1947 that g is larger
              by about a part in a thousand. Move the slider to add the loops.
            </>
          )}
          {order === 1 && (
            <>
              One diagram, in which the electron emits and reabsorbs a photon while it meets the magnetic field, gives
              a = α/2π = {fixed(terms[0], 7)}: Schwinger’s result of 1948. It is already right to one part in 660.
            </>
          )}
          {order > 1 && order < 5 && (
            <>
              Through {ORDER_NAMES[order]} the sum is {sig(Math.abs(gap), 2)} from the measurement, and the next term
              is {sig(Math.abs(terms[order]), 2)}: each order buys about two and a half more digits, at the price of{' '}
              {DIAGRAMS[order].toLocaleString('en-US').replace(',', ' ')} diagrams for the next one.
            </>
          )}
          {order === 5 && !others && (
            <>
              Electrons and photons alone leave the sum {fixed(Math.abs(gap) * 1e12, 2)} × 10<sup>−12</sup> from the
              measurement. At this precision the electron feels every other particle: loops of muons, taus and hadrons
              and the weak force add {fixed(otherTotal * 1e12, 2)} × 10<sup>−12</sup>. Switch them on.
            </>
          )}
          {complete && (
            <>
              With α from rubidium the prediction sits {fixed(Math.abs(full[0].difference) * 1e12, 2)} × 10
              <sup>−12</sup> {full[0].difference < 0 ? 'below' : 'above'} the measurement ({fixed(Math.abs(full[0].sigma), 1)} σ);
              with α from caesium, {fixed(Math.abs(full[1].difference) * 1e12, 2)} × 10<sup>−12</sup>{' '}
              {full[1].difference < 0 ? 'below' : 'above'} ({fixed(Math.abs(full[1].sigma), 1)} σ). Theory and
              experiment agree to about one part in 10<sup>12</sup> of g, and what limits the test is neither of them:
              it is that the two measurements of α disagree with each other. Read backwards, the measured g and the
              theory give 1/α = {alphaText(alphaFromG, alphaFromGError)}, between the two.
              {tenth.superseded && (
                <>
                  {' '}
                  This five-loop coefficient was revised by its authors in 2025; the change moves the prediction by less
                  than half the error of the measurement.
                </>
              )}
            </>
          )}
        </DemoCallout>

        <div>
          <h4 className="text-sm font-semibold text-foreground">Where every number comes from</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Nothing in this demo is simulated: it adds up published coefficients. Coefficients one to four are known
            exactly or to hundreds of digits; the fifth is a numerical integral with an error.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">Quantity</th>
                <th className="py-1 pr-3 font-medium">Value used</th>
                <th className="py-1 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {G2_COEFFICIENTS.map((c) => (
                <SourceRow
                  key={c.order}
                  name={
                    <>
                      C<sub>{c.order}</sub>, {c.diagrams} diagram{c.diagrams > 1 ? 's' : ''}
                    </>
                  }
                  value={fixed(c.value, c.order === 1 ? 1 : 9)}
                  citation={c.citation}
                  url={c.url}
                />
              ))}
              {(Object.keys(G2_TENTH_ORDER) as TenthOrderKey[]).map((key) => {
                const c = G2_TENTH_ORDER[key];
                return (
                  <SourceRow
                    key={key}
                    name={
                      <>
                        C<sub>5</sub>, 12 672 diagrams{c.superseded ? ' (superseded)' : ''}
                      </>
                    }
                    value={`${fixed(c.value, 3)} ± ${c.uncertainty.toFixed(3)}`}
                    citation={c.citation}
                    url={c.url}
                    active={key === tenthKey}
                  />
                );
              })}
              {G2_OTHER_TERMS.map((t) => (
                <SourceRow
                  key={t.name}
                  name={t.name}
                  value={`${sig(t.value * 1e12, 5)} × 10⁻¹²`}
                  citation={t.citation}
                  url={t.url}
                />
              ))}
              {(['rubidium', 'caesium'] as const).map((key) => (
                <SourceRow
                  key={key}
                  name={<>1/α, {key} recoil</>}
                  value={alphaText(ALPHA_INVERSE[key].value, ALPHA_INVERSE[key].uncertainty)}
                  citation={ALPHA_INVERSE[key].citation}
                  url={ALPHA_INVERSE[key].url}
                  active={key === alphaKey}
                />
              ))}
              <SourceRow name="a, measured" value="0.001 159 652 180 59 (13)" citation={measured.citation} url={measured.url} />
            </tbody>
          </table>
        </div>

        <DemoNote>
          The series is a = C<sub>1</sub>(α/π) + C<sub>2</sub>(α/π)<sup>2</sup> + … + C<sub>5</sub>(α/π)<sup>5</sup>,
          with α/π ≈ 0.00232. Violet bars are terms included, rose is the next one, teal the contribution of other
          particles (added from order {G2_OTHER_TERMS_FROM_ORDER}, where it first arises). Lime is a measurement and
          emerald a prediction; the orange line is the error the input α puts on the prediction; bars are one standard deviation, and the σ quoted combines the errors of the
          prediction and the measurement in quadrature. The Aoyama et al. 2025 coefficient is the sum of two published
          parts, added here. Checked against the sources on 22 November 2026.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SourceRow({
  name,
  value,
  citation,
  url,
  active = false,
}: {
  name: React.ReactNode;
  value: string;
  citation: string;
  url: string;
  active?: boolean;
}) {
  return (
    <tr className="border-t align-top" style={active ? { background: 'rgba(167, 139, 250, 0.12)' } : undefined}>
      <td className="py-1.5 pr-3">{name}</td>
      <td className="whitespace-nowrap py-1.5 pr-3 font-mono tabular-nums">{value}</td>
      <td className="py-1.5">
        <a href={url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-foreground">
          {citation}
        </a>
      </td>
    </tr>
  );
}
