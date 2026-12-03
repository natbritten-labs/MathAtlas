'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import {
  FERMI_CONSTANT,
  INTERACTIONS,
  bareAmplitude,
  bareQuartic,
  bareQuarticResummed,
  bubble4,
  bubble4Difference,
  constantsNeeded,
  contactTermSize,
  countDiagram,
  couplingDimension,
  degreeFromDimensions,
  fermiScale,
  getInteraction,
  landauPoleLog10,
  predictedAmplitude,
  predictedAmplitudeLimit,
  verdict,
  type InteractionId,
  type Verdict,
} from '@/lib/qft/renormalisation';
import { INK, SERIES, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { fixed, niceTicks, sig, verticalMarker } from '../Vacuum/plot';
import { PanelHeading, log10, powerOfTen } from './shared';

/**
 * What a renormalised theory predicts. Panel 1: one-loop scattering in φ⁴
 * theory in four dimensions, with the bare coupling fixed or with one
 * measurement fixed. Panel 2: which interactions can be treated this way, by
 * counting dimensions. Panel 3: what the others cost.
 */

const MARGIN = { left: 54, right: 14, top: 26, bottom: 40 };

// ---------------------------------------------------------------------------
// Panel 1
// ---------------------------------------------------------------------------

type Mode = 'bare' | 'measured';

const Q_MAX = 8;
const QS: number[] = [];
for (let q = 0; q <= Q_MAX + 1e-9; q += 0.2) QS.push(q);
const CURVE_EXPONENTS = [1, 2, 3, 6];
const CURVE_COLOURS = [SERIES[0], SERIES[1], SERIES[2], SERIES[4]];
const TABLE_EXPONENTS = [1, 2, 3, 6, 12, 24];
const DRIFT_XS: number[] = [];
for (let x = 1; x <= 4 + 1e-9; x += 0.25) DRIFT_XS.push(x);

const minus = (v: number, decimals: number) => fixed(v, decimals);

function ScatteringPanel() {
  const [mode, setMode] = useState<Mode>('bare');
  const [coupling, setCoupling] = useState(3);
  const [mu, setMu] = useState(1);
  const [probe, setProbe] = useState(6);

  const measured = mode === 'measured';
  const mu2 = mu * mu;
  const probe2 = probe * probe;

  // B(q², Λ) on the plotting grid: computed once.
  const bubbles = useMemo(() => CURVE_EXPONENTS.map((exp) => QS.map((q) => bubble4(1, q * q, 10 ** exp))), []);
  const bubblesAtMu = useMemo(() => CURVE_EXPONENTS.map((exp) => bubble4(1, mu2, 10 ** exp)), [mu2]);

  const curves = useMemo(
    () =>
      bubbles.map((row, c) =>
        row.map((B, i) => {
          const value = measured
            ? coupling + 1.5 * coupling * coupling * (bubblesAtMu[c] - B)
            : coupling - 1.5 * coupling * coupling * B;
          return [QS[i], value] as [number, number];
        }),
      ),
    [bubbles, bubblesAtMu, coupling, measured],
  );
  const limit = useMemo(
    () => QS.map((q) => [q, predictedAmplitudeLimit(coupling, 1, mu2, q * q)] as [number, number]),
    [coupling, mu2],
  );

  /** log₁₀ of the change in the answer at the probe energy when Λ is multiplied by ten. */
  const drift = useMemo(() => {
    const B = DRIFT_XS.map((x) => bubble4(1, probe2, 10 ** x));
    const D = DRIFT_XS.map((x) => bubble4Difference(1, mu2, probe2, 10 ** x, 4000));
    const k = 1.5 * coupling * coupling;
    const series = (values: number[]) =>
      DRIFT_XS.slice(0, -4).map((x, i) => {
        const change = Math.abs(k * (values[i + 4] - values[i]));
        return [x, change > 1e-13 ? log10(change) : NaN] as [number, number];
      });
    return { bare: series(B), measured: series(D) };
  }, [coupling, mu2, probe2]);

  const rows = useMemo(
    () =>
      TABLE_EXPONENTS.map((exp) => {
        const cutoff = 10 ** exp;
        return {
          exp,
          oneLoop: measured ? bareQuartic(coupling, 1, mu2, cutoff) : coupling,
          resummed: measured ? bareQuarticResummed(coupling, 1, mu2, cutoff) : coupling,
          answer: measured ? predictedAmplitude(coupling, 1, mu2, probe2, cutoff) : bareAmplitude(coupling, 1, probe2, cutoff),
        };
      }),
    [measured, coupling, mu2, probe2],
  );
  const pole = landauPoleLog10(coupling, 1, mu2);
  const limitHere = predictedAmplitudeLimit(coupling, 1, mu2, probe2);
  const spread = Math.max(...rows.map((r) => r.answer)) - Math.min(...rows.map((r) => r.answer));

  const amplitudeRef = useCanvas(
    (ctx, width, height) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const c of measured ? [...curves, limit] : curves) {
        for (const [, y] of c) {
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
      }
      if (!measured) hi = Math.max(hi, coupling);
      const pad = Math.max(0.12 * (hi - lo), 1e-3);
      const yRange: [number, number] = [lo - pad, hi + pad];
      const plot = makePlot(width, height, [0, Q_MAX], yRange, MARGIN);
      drawAxes(ctx, plot, [0, 2, 4, 6, 8], niceTicks(yRange[0], yRange[1], 4), {
        xLabel: 'momentum Q through each channel, in units of m',
        yLabel: '−amplitude: the strength of scattering',
        fmtY: (v) => minus(v, hi - lo < 0.5 ? 2 : 1),
      });
      if (measured) drawCurve(ctx, plot, limit, INK.exactSoft, 7);
      else drawCurve(ctx, plot, [[0, coupling], [Q_MAX, coupling]], INK.vertex, 1.25, [5, 4]);
      curves.forEach((c, i) => drawCurve(ctx, plot, c, CURVE_COLOURS[i], 1.75));
      verticalMarker(ctx, plot, probe, INK.accent);
      if (measured) {
        verticalMarker(ctx, plot, mu, INK.sampled, [2, 4]);
        disc(ctx, plot.x(mu), plot.y(coupling), 5, INK.sampled);
        label(ctx, 'measured here', plot.x(mu) + 8, plot.y(coupling) + 12, INK.sampled);
      } else {
        label(ctx, 'dashed: λ_0 itself', plot.left + plot.width - 6, plot.y(coupling) + 11, INK.vertex, 'right');
      }
      let x = plot.left + 4;
      label(ctx, 'Λ/m =', x, plot.top - 13, INK.dim);
      x += 40;
      CURVE_EXPONENTS.forEach((exp, i) => {
        label(ctx, exp === 1 ? '10' : `10^${exp}`, x, plot.top - 13, CURVE_COLOURS[i]);
        x += exp === 1 ? 24 : 30;
      });
      if (measured) label(ctx, 'band: Λ → ∞', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
    },
    [curves, limit, measured, coupling, mu, probe],
  );

  const driftRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 3], [-13, 2], MARGIN);
      drawAxes(ctx, plot, [1, 1.5, 2, 2.5, 3], [-12, -9, -6, -3, 0], {
        xLabel: 'cutoff Λ / m',
        yLabel: `change at Q = ${probe.toFixed(1)} from Λ to 10Λ`,
        fmtX: (v) => (Number.isInteger(v) ? powerOfTen(v) : ''),
        fmtY: powerOfTen,
      });
      const first = drift.measured.find(([, y]) => Number.isFinite(y));
      if (first) {
        drawCurve(ctx, plot, [1, 3].map((x) => [x, first[1] - 4 * (x - first[0]) - 0.7] as [number, number]), INK.dim, 1.25, [2, 4]);
      }
      drawCurve(ctx, plot, drift.bare, INK.vertex, measured ? 1.5 : 2.5);
      drawCurve(ctx, plot, drift.measured, INK.exact, measured ? 2.5 : 1.5);
      for (const [x, y] of drift.measured) if (Number.isFinite(y)) disc(ctx, plot.x(x), plot.y(y), 2.5, INK.exact);
      for (const [x, y] of drift.bare) if (Number.isFinite(y)) disc(ctx, plot.x(x), plot.y(y), 2.5, INK.vertex);
      label(ctx, 'bare coupling fixed', plot.left + 2, plot.top - 13, INK.vertex);
      label(ctx, 'one measurement fixed', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'dotted: slope −4', plot.left + 8, plot.top + plot.height - 12, INK.dim);
    },
    [drift, measured, probe],
  );

  return (
    <>
      <PanelHeading step="1" title="Scattering in φ⁴ theory in four dimensions, at one loop">
        Minus the amplitude for two particles to scatter, λ<sub>0</sub> − (λ<sub>0</sub>
        <sup>2</sup>/2)[B(s) + B(t) + B(u)], with the loop momentum cut off at Λ. First hold the number in the action
        fixed, then hold a measurement fixed instead.
      </PanelHeading>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={amplitudeRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={
            measured
              ? `Predicted scattering strength against momentum for four cutoffs, with the value ${coupling.toFixed(1)} imposed at momentum ${mu.toFixed(2)}: the four curves coincide.`
              : `Scattering strength against momentum for four cutoffs at fixed bare coupling ${coupling.toFixed(1)}: the curves are far apart, lower for larger cutoffs.`
          }
        />
        <canvas
          ref={driftRef}
          className="h-[300px] w-full"
          role="img"
          aria-label="How much the answer changes when the cutoff is multiplied by ten: constant with the bare coupling fixed, falling as the fourth power of the cutoff with one measurement fixed."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">What is held fixed as the cutoff changes</span>
          <OptionGroup
            aria-label="What is held fixed as the cutoff changes"
            options={[
              { value: 'bare' as Mode, label: 'The bare coupling λ_0', tone: 'rose' as const },
              { value: 'measured' as Mode, label: 'One measurement, λ_R', tone: 'emerald' as const },
            ]}
            value={mode}
            onValueChange={setMode}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label={measured ? 'Measured strength λ_R at the reference momentum' : 'Bare coupling λ_0 in the action'}
            value={coupling}
            displayValue={`${measured ? 'λ_R' : 'λ_0'} = ${coupling.toFixed(1)}`}
            min={0.5}
            max={8}
            step={0.1}
            onValueChange={setCoupling}
            tone={measured ? 'emerald' : 'rose'}
          />
          <LabeledSlider
            label="Reference momentum μ where the measurement is made"
            value={mu}
            displayValue={`μ = ${mu.toFixed(2)} m`}
            min={0}
            max={5}
            step={0.25}
            onValueChange={setMu}
            disabled={!measured}
          />
          <LabeledSlider
            label="Momentum Q at which to predict"
            value={probe}
            displayValue={`Q = ${probe.toFixed(1)} m`}
            min={0}
            max={Q_MAX}
            step={0.2}
            onValueChange={setProbe}
          />
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[520px] text-left font-mono text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-2 font-normal">cutoff Λ/m</th>
                <th className="px-3 py-2 font-normal">bare coupling, one loop</th>
                <th className="px-3 py-2 font-normal">bare coupling, bubbles summed</th>
                <th className="px-3 py-2 font-normal">−amplitude at Q = {probe.toFixed(1)} m</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.exp} className="border-b last:border-b-0">
                  <td className="px-3 py-1.5" style={{ color: INK.uv }}>
                    <MathText>{row.exp === 1 ? '10' : `10^${row.exp}`}</MathText>
                  </td>
                  <td className="px-3 py-1.5" style={{ color: INK.vertex }}>
                    {fixed(row.oneLoop, 4)}
                  </td>
                  <td className="px-3 py-1.5" style={{ color: INK.vertex }}>
                    {Number.isFinite(row.resummed) ? sig(row.resummed, 5) : 'past the Landau pole'}
                  </td>
                  <td className="px-3 py-1.5" style={{ color: measured ? INK.exact : INK.text }}>
                    {fixed(row.answer, 6)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={sig(spread, 2)}
            label="spread of the answer over the six cutoffs in the table"
            alarming={!measured}
            tone="emerald"
          />
          {measured ? (
            <>
              <DemoStat value={fixed(limitHere, 6)} label={`prediction at Q = ${probe.toFixed(1)} m as Λ → ∞, closed form`} tone="emerald" />
              <DemoStat value={`10^{${fixed(pole, 1)}} m`} label="Landau pole: the cutoff where the summed bare coupling is infinite" tone="fuchsia" />
              <DemoStat
                value={`${fixed((100 * (limitHere - coupling)) / coupling, 2)}%`}
                label={`change in scattering strength between μ and Q`}
              />
            </>
          ) : (
            <>
              <DemoStat value={fixed((1.5 * coupling * coupling * Math.log(100)) / (16 * Math.PI * Math.PI), 4)} label="drop in the answer for every factor of ten in Λ" alarming />
              <DemoStat value={fixed(coupling, 1)} label="bare coupling λ_0, the same at every cutoff" tone="rose" />
              <DemoStat value="none" label="prediction that survives Λ → ∞" alarming />
            </>
          )}
        </div>

        {measured ? (
          <DemoCallout tone="emerald">
            One number is taken from experiment: the scattering strength is {coupling.toFixed(1)} at momentum μ ={' '}
            {mu.toFixed(2)} m. The bare coupling is whatever it has to be at each cutoff to reproduce that, and it
            grows with Λ. The strength at every other momentum is then a prediction, the same to{' '}
            {spread < 1e-6 ? 'better than six decimal places' : `within ${sig(spread, 2)}`} whether the cutoff is ten
            masses or 10<sup>24</sup>. With this cutoff the leftover dependence falls as 1/Λ<sup>4</sup>. If the chain of
            bubbles is summed, the bare coupling becomes infinite at Λ ≈ 10<sup>{fixed(pole, 1)}</sup> m: the Landau
            pole. A weakly coupled theory can be pushed a very long way, but this formula says not for ever (See
            also: What Is a Quantum Field Theory?).
          </DemoCallout>
        ) : (
          <DemoCallout tone="rose">
            With λ<sub>0</sub> = {coupling.toFixed(1)} fixed, the answer at Q = {probe.toFixed(1)} m is{' '}
            {fixed(rows[0].answer, 3)} with a cutoff of ten masses and {fixed(rows[3].answer, 3)} with a cutoff of a
            million. Every factor of ten in Λ lowers it by the same amount, because the bubble grows like ln Λ.
            {rows[rows.length - 1].answer < 0 ? ' At the largest cutoffs it has even changed sign.' : ''} The number in
            the action predicts nothing until the cutoff is named.
          </DemoCallout>
        )}

        <DemoNote>
          Natural units ħ = c = 1, momenta in units of the particle’s mass m. The amplitude is evaluated at a
          symmetric Euclidean point where all three channels carry the same momentum squared Q<sup>2</sup>, so the
          three bubbles are equal and nothing is complex; real collisions need the continuation to physical momenta.
          This is one loop only: “one measurement fixed” means the series is reorganised in powers of λ<sub>R</sub>{' '}
          and stopped at λ<sub>R</sub>
          <sup>2</sup>, and the mass is taken as already renormalised. The bubble’s angles are integrated exactly and
          its radial integral by Simpson’s rule; the emerald band is the closed form for Λ → ∞. Rose is the bare
          coupling, fuchsia the cutoff, lime the measurement.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ---------------------------------------------------------------------------
// Panel 2
// ---------------------------------------------------------------------------

const DIMS = [2, 3, 4, 5, 6];

const VERDICT_STYLE: Record<Verdict, { cell: string; tone: 'emerald' | 'amber' | 'rose'; short: string }> = {
  'super-renormalisable': {
    cell: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    tone: 'emerald',
    short: 'super-renormalisable',
  },
  renormalisable: { cell: 'bg-amber-500/20 text-amber-700 dark:text-amber-300', tone: 'amber', short: 'renormalisable' },
  'non-renormalisable': { cell: 'bg-rose-500/15 text-rose-700 dark:text-rose-300', tone: 'rose', short: 'non-renormalisable' },
};

/** A dimension such as 1, −2 or 1/2, with a true minus sign. */
function dimensionText(value: number): string {
  const sign = value < 0 ? '−' : '';
  const magnitude = Math.abs(value);
  return sign + (Number.isInteger(magnitude) ? String(magnitude) : `${Math.round(2 * magnitude)}/2`);
}

function PowerCountingPanel() {
  const [d, setD] = useState(4);
  const [id, setId] = useState<InteractionId>('phi4');
  const [L, setL] = useState(1);
  const [V, setV] = useState(2);
  const [externalBosons, setExternalBosons] = useState(0);

  const interaction = getInteraction(id);
  const dimension = couplingDimension(id, d);
  const kind = verdict(dimension);
  const mixed = interaction.fermions > 0 && interaction.bosons > 0;
  const Eb = mixed ? Math.min(externalBosons, V) : 0;
  const count = countDiagram(id, d, L, V, Eb);
  const gravity = id === 'gravity';
  const lines = gravity
    ? `${d}·${L} − 2·${count.internalBosons} + 2·${V}`
    : `${d}·${L} − 2·${count.internalBosons} − ${count.internalFermions}`;
  const viaDimensions = gravity ? NaN : degreeFromDimensions(id, d, V, count.externalBosons, count.externalFermions);

  const legs = gravity
    ? 'any number of external gravitons'
    : [
        count.externalBosons > 0 || interaction.fermions === 0
          ? `${count.externalBosons} external ${id === 'gauge' ? 'photon' : 'scalar'} line${count.externalBosons === 1 ? '' : 's'}`
          : null,
        interaction.fermions > 0 ? `${count.externalFermions} external fermion line${count.externalFermions === 1 ? '' : 's'}` : null,
      ]
        .filter(Boolean)
        .join(' and ');

  return (
    <>
      <PanelHeading step="2" title="Power counting: which theories can be treated this way">
        In units where ħ = c = 1 everything is a power of mass. The dimension of a coupling decides how a diagram’s
        divergence changes as vertices are added. Pick a cell, then build a diagram with the sliders.
      </PanelHeading>
      <DemoControls className="border-t-0 pt-2">
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-2 font-normal">interaction</th>
                {DIMS.map((dim) => (
                  <th key={dim} className="px-1 py-2 text-center font-normal">
                    d = {dim}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INTERACTIONS.map((it) => (
                <tr key={it.id} className="border-b last:border-b-0">
                  <td className="whitespace-nowrap px-3 py-1.5">
                    <span className="text-foreground">{it.name}</span>{' '}
                    <span className="font-mono text-muted-foreground">
                      <MathText>{it.term}</MathText>
                    </span>
                  </td>
                  {DIMS.map((dim) => {
                    const value = couplingDimension(it.id, dim);
                    const v = verdict(value);
                    const active = it.id === id && dim === d;
                    return (
                      <td key={dim} className="p-0.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setId(it.id);
                            setD(dim);
                          }}
                          aria-pressed={active}
                          aria-label={`${it.name} in ${dim} dimensions: coupling of mass dimension ${dimensionText(value)}, ${v}`}
                          className={`w-full rounded px-2 py-1.5 font-mono tabular-nums transition ${VERDICT_STYLE[v].cell} ${
                            active ? 'ring-2 ring-primary' : 'hover:brightness-125'
                          }`}
                        >
                          {dimensionText(value)}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>Each cell is the mass dimension of the coupling:</span>
          <span className="rounded px-1.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">positive: super-renormalisable</span>
          <span className="rounded px-1.5 bg-amber-500/20 text-amber-700 dark:text-amber-300">zero: renormalisable</span>
          <span className="rounded px-1.5 bg-rose-500/15 text-rose-700 dark:text-rose-300">negative: non-renormalisable</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Loops L" value={L} displayValue={`L = ${L}`} min={0} max={4} step={1} onValueChange={setL} />
          <LabeledSlider label="Vertices V" value={V} displayValue={`V = ${V}`} min={1} max={8} step={1} onValueChange={setV} tone="rose" />
          {mixed ? (
            <LabeledSlider
              label={`External ${id === 'gauge' ? 'photon' : 'scalar'} lines`}
              value={Eb}
              displayValue={String(Eb)}
              min={0}
              max={V}
              step={1}
              onValueChange={setExternalBosons}
            />
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dimensionText(dimension)} label={`mass dimension of the coupling in d = ${d}`} tone={VERDICT_STYLE[kind].tone} />
          <DemoStat value={VERDICT_STYLE[kind].short} label="verdict" tone={VERDICT_STYLE[kind].tone} />
          <DemoStat
            value={count.exists ? `D = ${dimensionText(count.degree)}` : 'no diagram'}
            label={
              count.exists
                ? `superficial degree of divergence: ${count.degree > 0 ? `grows like Λ^${count.degree}` : count.degree === 0 ? 'grows like ln Λ' : 'converges by this count'}`
                : 'no connected diagram has these numbers of loops, vertices and lines'
            }
            tone={count.exists && count.degree < 0 ? 'emerald' : 'fuchsia'}
            alarming={count.exists && count.degree >= 0}
          />
          <DemoStat value={count.exists ? (gravity ? 'any' : String(count.externalBosons + count.externalFermions)) : '—'} label={count.exists ? legs : 'try other values'} />
        </div>

        <DemoCallout tone={VERDICT_STYLE[kind].tone}>
          {count.exists ? (
            <>
              Counting lines: D = d·L − 2 × (internal boson lines) − (internal fermion lines)
              {gravity ? ' + 2 × (vertices)' : ''} = {lines} = {dimensionText(count.degree)}.{' '}
              {gravity ? (
                <>
                  Each graviton vertex carries two powers of momentum, so D = (d − 2)L + 2 whatever the number of
                  vertices, and it rises with every loop.
                </>
              ) : (
                <>
                  Counting dimensions gives the same number: D = d − [g]·V − (dimensions of the external fields) ={' '}
                  {dimensionText(viaDimensions)}. With the external lines fixed, each extra vertex changes D by{' '}
                  {dimensionText(-dimension)}.
                </>
              )}{' '}
            </>
          ) : (
            <>No connected diagram of this interaction has these numbers; change the loops, vertices or external lines. </>
          )}
          {kind === 'renormalisable' ? (
            <>
              The coupling is a pure number, so adding vertices does not make things worse: only a few kinds of
              amplitude diverge, and a few measured numbers absorb them all.
            </>
          ) : kind === 'super-renormalisable' ? (
            <>The coupling has positive dimension, so diagrams with more vertices diverge less: only finitely many diagrams diverge at all.</>
          ) : (
            <>
              The coupling has negative dimension, so every extra vertex raises D. Amplitudes with any number of
              external lines eventually diverge, and each needs its own measured constant.
            </>
          )}
          {d === 4 && (id === 'phi4' || id === 'gauge' || id === 'yukawa') ? (
            <> In four dimensions the gauge, Yukawa and Higgs self-couplings of the Standard Model are all of this kind.</>
          ) : null}
          {d === 4 && id === 'fourFermi' ? (
            <>
              {' '}
              Fermi’s constant for the weak interaction is G<sub>F</sub> = 1.166 × 10<sup>−5</sup> GeV<sup>−2</sup>,
              dimension −2: a mass scale of 1/√G<sub>F</sub> ≈ {Math.round(fermiScale())} GeV.
            </>
          ) : null}
          {d === 4 && id === 'gravity' ? (
            <>
              {' '}
              Newton’s constant is 1/M<sub>P</sub>
              <sup>2</sup> with the Planck mass M<sub>P</sub> ≈ 1.22 × 10<sup>19</sup> GeV, dimension −2.
            </>
          ) : null}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

// ---------------------------------------------------------------------------
// Panel 3
// ---------------------------------------------------------------------------

const ORDERS = [1, 2, 3, 4, 5, 6, 7, 8];
const MUON_MASS_GEV = 0.1057;
const W_MASS_GEV = 80.4;

function CostPanel() {
  const [logRatio, setLogRatio] = useState(-1);
  const [logPrecision, setLogPrecision] = useState(-4);
  const ratio = 10 ** logRatio;
  const precision = 10 ** logPrecision;
  const needed = constantsNeeded(ratio, precision);
  const scale = fermiScale();

  const ref = useCanvas(
    (ctx, width, height) => {
      const yRange: [number, number] = [-14, 2];
      const plot = makePlot(width, height, [0.3, ORDERS.length + 0.7], yRange, MARGIN);
      drawAxes(ctx, plot, ORDERS, [-12, -9, -6, -3, 0], {
        xLabel: 'order n: terms of relative size (E/M)^{2n}',
        yLabel: 'size relative to the leading term',
        fmtY: powerOfTen,
      });
      const bottom = plot.top + plot.height;
      const half = Math.min(22, plot.width / ORDERS.length / 2.6);
      for (const n of ORDERS) {
        const size = log10(contactTermSize(ratio, n));
        const y = Math.max(plot.top, Math.min(bottom, plot.y(size)));
        const matters = contactTermSize(ratio, n) >= precision;
        ctx.fillStyle = matters ? INK.vertexSoft : 'rgba(45, 212, 191, 0.22)';
        ctx.strokeStyle = matters ? INK.vertex : INK.ir;
        ctx.lineWidth = 1.5;
        ctx.fillRect(plot.x(n) - half, y, 2 * half, bottom - y);
        ctx.strokeRect(plot.x(n) - half, y, 2 * half, bottom - y);
      }
      drawCurve(ctx, plot, [[0.3, logPrecision], [ORDERS.length + 0.7, logPrecision]], INK.accent, 1.5, [6, 4]);
      drawCurve(ctx, plot, [[0.3, 0], [ORDERS.length + 0.7, 0]], INK.dim, 1, [2, 4]);
      label(ctx, 'wanted precision', plot.left + plot.width - 6, plot.y(logPrecision) - 9, INK.accent, 'right');
      label(ctx, 'needs its own measured constant', plot.left + 2, plot.top - 13, INK.vertex);
      label(ctx, 'too small to matter', plot.left + plot.width - 4, plot.top - 13, INK.ir, 'right');
    },
    [ratio, precision, logPrecision],
  );

  return (
    <>
      <PanelHeading step="3" title="What non-renormalisable costs">
        A coupling c/M<sup>2</sup> brings corrections of relative size (E/M)<sup>2</sup>, then (E/M)<sup>4</sup>, and
        so on, each order with new constants that no calculation inside the theory fixes. Slide the energy towards M.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[260px] w-full"
          role="img"
          aria-label={`Sizes of successive orders of corrections at energy ${sig(ratio, 2)} times M on a logarithmic axis. ${Number.isFinite(needed) ? `${needed} of them exceed the wanted precision.` : 'They do not shrink: all of them matter.'}`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Energy E of the process, as a fraction of the scale M"
            value={logRatio}
            displayValue={`E/M = ${sig(ratio, 2)}`}
            min={-4}
            max={0.2}
            step={0.02}
            onValueChange={setLogRatio}
          />
          <LabeledSlider
            label="Relative precision wanted"
            value={logPrecision}
            displayValue={sig(precision, 1)}
            min={-10}
            max={-1}
            step={1}
            onValueChange={setLogPrecision}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Fermi’s theory of the weak force, M = 1/√G<sub>F</sub>:</span>
          <ActionButton onClick={() => setLogRatio(Math.round(50 * Math.log10(MUON_MASS_GEV / scale)) / 50)}>
            Muon decay (E ≈ 0.106 GeV)
          </ActionButton>
          <ActionButton onClick={() => setLogRatio(Math.round(50 * Math.log10(W_MASS_GEV / scale)) / 50)}>
            At the W mass (80.4 GeV)
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(contactTermSize(ratio, 1), 2)} label="first correction, (E/M)^2" />
          <DemoStat value={sig(contactTermSize(ratio, 2), 2)} label="second correction, (E/M)^4" />
          <DemoStat
            value={Number.isFinite(needed) ? String(needed) : 'all of them'}
            label="orders of new constants needed for this precision"
            alarming={!Number.isFinite(needed) || needed > 3}
            tone="emerald"
          />
          <DemoStat value={`${sig(scale, 3)} GeV`} label={`1/√G_F for G_F = ${sig(FERMI_CONSTANT, 4)} GeV^−2`} />
        </div>
        <DemoCallout tone={ratio >= 1 ? 'rose' : 'violet'}>
          {ratio >= 1 ? (
            <>
              At E ≥ M the corrections no longer shrink: every order matters and the theory predicts nothing. Something
              new has to appear at or before this energy. For Fermi’s theory it was the W boson, at 80.4 GeV.
            </>
          ) : needed === 0 ? (
            <>
              At E/M = {sig(ratio, 2)} even the first correction, {sig(contactTermSize(ratio, 1), 2)}, is below the
              wanted precision. A non-renormalisable theory used far below its scale is as predictive as any other:
              Fermi’s theory describes muon decay this way, and general relativity as a quantum theory is in the same
              position at collider energies, where (E/M<sub>P</sub>)<sup>2</sup> is about 10<sup>−30</sup>.
            </>
          ) : (
            <>
              At E/M = {sig(ratio, 2)}, the first {needed} {needed === 1 ? 'order is' : 'orders are'} larger than the
              wanted precision of {sig(precision, 1)}, so the constants at {needed === 1 ? 'that order' : 'those orders'}{' '}
              must be measured before anything is predicted. The count grows without limit as E approaches M.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The bars assume coefficients of order one, which is an assumption about the unknown short-distance physics,
          not a theorem; real coefficients carry factors of couplings and of 4π. Rose bars exceed the wanted precision
          (the violet dashed line), teal bars do not. The Fermi-theory buttons use 1/√G<sub>F</sub> ≈ 293 GeV as the
          scale M; the W boson appears well below that because the weak coupling is itself less than one.
        </DemoNote>
      </DemoControls>
    </>
  );
}

export function WhatCanBePredicted() {
  return (
    <DemoFrame>
      <ScatteringPanel />
      <PowerCountingPanel />
      <CostPanel />
    </DemoFrame>
  );
}
