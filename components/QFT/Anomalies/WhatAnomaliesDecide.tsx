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
import {
  NEUTRON_EDM_BOUND,
  NEUTRON_EDM_PER_THETA,
  PION_DECAY_CONSTANT_MEV,
  PION_MASS_MEV,
  PION_WIDTH_MEASURED_EV,
  anomalySums,
  doubletCount,
  electricCharges,
  fadd,
  fisZero,
  formatFraction,
  frac,
  fvalue,
  neutronEdm,
  pionLifetimeSeconds,
  pionTwoPhotonWidth,
  solveHypercharges,
  standardModelGeneration,
  thetaBound,
  type Fraction,
  type MultipletId,
} from '@/lib/qft/topology';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { errorPoint, fixed, sig, verticalMarker } from '../Vacuum/plot';
import { PanelHeading } from './PanelHeading';

/**
 * Three things anomalies settle: the rate at which the neutral pion decays to
 * two photons, the pattern of hypercharges that makes the Standard Model
 * consistent (and hydrogen neutral), and how small the strong interaction's
 * theta angle must be given the neutron's missing electric dipole moment.
 */

const COLOURS = [1, 2, 3, 4, 5];
const CHARGE_MODES = [
  { value: 'fixed' as const, label: 'Quark charges fixed at 2/3 and −1/3' },
  { value: 'cancelling' as const, label: 'Charges that cancel the anomalies' },
];
const STEP = frac(1, 6);
const FLAT = '#2dd4bf';

type Charges = Record<MultipletId, Fraction>;

function standardCharges(): Charges {
  const out = {} as Charges;
  for (const f of standardModelGeneration()) out[f.id] = f.hypercharge;
  return out;
}

function chargesOf(colours: number): Charges {
  const out = {} as Charges;
  for (const f of solveHypercharges(colours)) out[f.id] = f.hypercharge;
  return out;
}

const SUMS: { key: 'colour' | 'weak' | 'cubic' | 'gravitational'; name: string; formula: React.ReactNode }[] = [
  {
    key: 'colour',
    name: 'SU(3)² U(1)',
    formula: (
      <>
        2Y<sub>Q</sub> − Y<sub>u</sub> − Y<sub>d</sub>
      </>
    ),
  },
  {
    key: 'weak',
    name: 'SU(2)² U(1)',
    formula: (
      <>
        N<sub>c</sub>Y<sub>Q</sub> + Y<sub>L</sub>
      </>
    ),
  },
  {
    key: 'cubic',
    name: 'U(1)³',
    formula: (
      <>
        N<sub>c</sub>(2Y<sub>Q</sub>
        <sup>3</sup> − Y<sub>u</sub>
        <sup>3</sup> − Y<sub>d</sub>
        <sup>3</sup>) + 2Y<sub>L</sub>
        <sup>3</sup> − Y<sub>e</sub>
        <sup>3</sup>
      </>
    ),
  },
  {
    key: 'gravitational',
    name: 'gravity² U(1)',
    formula: (
      <>
        N<sub>c</sub>(2Y<sub>Q</sub> − Y<sub>u</sub> − Y<sub>d</sub>) + 2Y<sub>L</sub> − Y<sub>e</sub>
      </>
    ),
  },
];

const SYMBOL: Record<MultipletId, React.ReactNode> = {
  Q: (
    <>
      Q<sub>L</sub>
    </>
  ),
  u: (
    <>
      u<sub>R</sub>
    </>
  ),
  d: (
    <>
      d<sub>R</sub>
    </>
  ),
  L: (
    <>
      L<sub>L</sub>
    </>
  ),
  e: (
    <>
      e<sub>R</sub>
    </>
  ),
};

/** A bar that must sit at zero: emerald when it does, rose when it does not. */
function ZeroBar({ value }: { value: Fraction }) {
  const zero = fisZero(value);
  const v = fvalue(value);
  // A compressed scale, so that both 1/6 and 5 are visible.
  const reach = Math.min(1, Math.sqrt(Math.abs(v)) / 2.4) * 50;
  return (
    <div className="relative h-4 w-full rounded bg-slate-800/80" aria-hidden>
      <div className="absolute inset-y-0 left-1/2 w-px bg-slate-400/70" />
      {zero ? (
        <div className="absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400" />
      ) : (
        <div
          className="absolute inset-y-0.5 rounded-sm bg-rose-400"
          style={v > 0 ? { left: '50%', width: `${reach}%` } : { right: '50%', width: `${reach}%` }}
        />
      )}
    </div>
  );
}

export function WhatAnomaliesDecide() {
  const [colours, setColours] = useState(3);
  const [mode, setMode] = useState<'fixed' | 'cancelling'>('fixed');
  const [charges, setCharges] = useState<Charges>(standardCharges);
  const [logTheta, setLogTheta] = useState(-3);

  // ── (a) the pion ──
  const widthFor = (nc: number, m: 'fixed' | 'cancelling') => {
    if (m === 'fixed') return pionTwoPhotonWidth(nc);
    const q = electricCharges(solveHypercharges(nc), nc);
    return pionTwoPhotonWidth(nc, fvalue(q.up), fvalue(q.down));
  };
  const width = widthFor(colours, mode);
  const measured = PION_WIDTH_MEASURED_EV;
  const cancelling = electricCharges(solveHypercharges(colours), colours);

  const pionRef = useCanvas(
    (ctx, width_, height) => {
      const plot = makePlot(width_, height, [0.5, 5.5], [0, 24], { left: 48, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, COLOURS, [0, 5, 10, 15, 20], {
        xLabel: 'number of colours N_c',
        yLabel: 'Γ(π⁰ → γγ) in eV',
      });
      // The measurement, as a band across the plot.
      ctx.fillStyle = INK.sampledSoft;
      ctx.fillRect(plot.left, plot.y(measured.value + measured.error), plot.width, plot.y(measured.value - measured.error) - plot.y(measured.value + measured.error));
      drawCurve(ctx, plot, [[0.5, measured.value], [5.5, measured.value]], INK.sampled, 1);
      verticalMarker(ctx, plot, colours, INK.accent, []);
      const parabola: [number, number][] = [];
      for (let i = 0; i <= 60; i++) {
        const nc = 0.5 + (5 * i) / 60;
        parabola.push([nc, pionTwoPhotonWidth(nc)]);
      }
      drawCurve(ctx, plot, parabola, INK.exact, mode === 'fixed' ? 2.25 : 1, mode === 'fixed' ? [] : [4, 4]);
      drawCurve(ctx, plot, [[0.5, widthFor(3, 'cancelling')], [5.5, widthFor(3, 'cancelling')]], FLAT, mode === 'cancelling' ? 2.25 : 1, mode === 'cancelling' ? [] : [4, 4]);
      for (const nc of COLOURS) {
        disc(ctx, plot.x(nc), plot.y(widthFor(nc, 'fixed')), mode === 'fixed' ? 4 : 2.5, INK.exact);
        disc(ctx, plot.x(nc), plot.y(widthFor(nc, 'cancelling')), mode === 'cancelling' ? 4 : 2.5, FLAT);
      }
      errorPoint(ctx, plot, 3, measured.value, measured.value - measured.error, measured.value + measured.error, INK.sampled, 3);
      label(ctx, 'anomaly, charges fixed: ∝ N_c^2', plot.left + 4, plot.top - 13, INK.exact);
      label(ctx, 'measured 7.80 ± 0.12 eV', plot.left + plot.width - 4, plot.y(measured.value) + 12, INK.sampled, 'right');
      label(ctx, 'charges that cancel the anomalies', plot.left + plot.width - 4, plot.y(measured.value) - 12, FLAT, 'right');
    },
    [colours, mode],
  );

  // ── (b) hypercharges ──
  const fields = useMemo(() => standardModelGeneration().map((f) => ({ ...f, hypercharge: charges[f.id] })), [charges]);
  const sums = anomalySums(fields, colours);
  const allCancel = SUMS.every((s) => fisZero(sums[s.key]));
  const doublets = doubletCount(fields, colours);
  const electric = electricCharges(fields, colours);
  const nudge = (id: MultipletId, sign: number) =>
    setCharges((c) => ({ ...c, [id]: fadd(c[id], sign > 0 ? STEP : frac(-1, 6)) }));

  // ── (c) theta ──
  const theta = 10 ** logTheta;
  const edm = neutronEdm(theta);
  const bound = thetaBound();
  const excluded = edm > NEUTRON_EDM_BOUND;

  const thetaRef = useCanvas(
    (ctx, width_, height) => {
      const plot = makePlot(width_, height, [-14, 0], [-31, -15], { left: 56, right: 12, top: 26, bottom: 38 });
      const yBound = Math.log10(NEUTRON_EDM_BOUND);
      ctx.fillStyle = INK.vertexSoft;
      ctx.fillRect(plot.left, plot.top, plot.width, plot.y(yBound) - plot.top);
      drawAxes(ctx, plot, [-14, -12, -10, -8, -6, -4, -2, 0], [-30, -26, -22, -18], {
        xLabel: 'theta angle |θ|',
        yLabel: 'neutron dipole moment (e cm)',
        fmtX: (v) => (v === 0 ? '1' : `10^${fixed(v, 0)}`),
        fmtY: (v) => `10^${fixed(v, 0)}`,
      });
      // The estimate, with a band for the factor of a few by which calculations differ.
      const slope = Math.log10(NEUTRON_EDM_PER_THETA);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.fillStyle = INK.gaugeSoft;
      ctx.beginPath();
      ctx.moveTo(plot.x(-14), plot.y(-14 + slope + 0.5));
      ctx.lineTo(plot.x(0), plot.y(slope + 0.5));
      ctx.lineTo(plot.x(0), plot.y(slope - 0.5));
      ctx.lineTo(plot.x(-14), plot.y(-14 + slope - 0.5));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, plot, [[-14, -14 + slope], [0, slope]], INK.gauge, 2);
      drawCurve(ctx, plot, [[-14, yBound], [0, yBound]], INK.vertex, 1.5);
      verticalMarker(ctx, plot, Math.log10(bound), INK.vertex);
      disc(ctx, plot.x(logTheta), plot.y(Math.log10(edm)), 5, excluded ? INK.vertex : INK.exact);
      label(ctx, 'excluded by experiment', plot.left + 6, plot.top + 12, INK.vertex);
      label(ctx, 'measured: |d_n| < 1.8 × 10^−26 e cm', plot.left + plot.width - 4, plot.y(yBound) + 12, INK.vertex, 'right');
      label(ctx, 'estimate: d_n ≈ θ × 10^−16 e cm', plot.left + 4, plot.top - 13, INK.gauge);
    },
    [logTheta, edm, excluded, bound],
  );

  return (
    <DemoFrame>
      <PanelHeading step="a" title="How fast the neutral pion decays">
        Slide the number of colours and compare the predicted width with the measured band. Then switch to quark charges
        that cancel the anomalies and see what the rate stops depending on.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={pionRef}
          className="h-[260px] w-full sm:h-[300px]"
          role="img"
          aria-label={`Predicted width of the neutral pion to two photons against the number of colours. With ${colours} colours: ${fixed(width, 2)} electronvolts; measured ${fixed(measured.value, 2)} plus or minus ${fixed(measured.error, 2)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-[1fr_2fr] sm:items-end">
          <LabeledSlider
            label="Number of colours (also used in panel b)"
            value={colours}
            displayValue={`N_c = ${colours}`}
            min={1}
            max={5}
            step={1}
            onValueChange={setColours}
          />
          <OptionGroup options={CHARGE_MODES} value={mode} onValueChange={setMode} aria-label="Quark charges" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(width, 2)} eV`} label="predicted width Γ(π⁰ → γγ), from the anomaly" tone="emerald" />
          <DemoStat
            value={`${fixed(measured.value, 2)} ± ${fixed(measured.error, 2)} eV`}
            label={`measured (PrimEx, 2020); prediction is ${fixed(Math.abs(width - measured.value) / measured.error, 1)} σ away`}
          />
          <DemoStat value={`${sig(pionLifetimeSeconds(width), 3)} s`} label="predicted lifetime; measured (8.43 ± 0.13) × 10⁻¹⁷ s" tone="emerald" />
          <DemoStat
            value={
              mode === 'fixed' ? `${formatFraction(frac(2, 3))}, ${formatFraction(frac(-1, 3))}` : `${formatFraction(cancelling.up)}, ${formatFraction(cancelling.down)}`
            }
            label="charges of the up and down quarks used"
            tone="amber"
          />
        </div>
        <DemoCallout tone="violet">
          {mode === 'fixed' ? (
            <>
              With the quark charges held at 2/3 and −1/3 the amplitude is proportional to N<sub>c</sub>, so the rate
              goes as N<sub>c</sub>
              <sup>2</sup>: {fixed(widthFor(1, 'fixed'), 2)} eV for one colour, {fixed(widthFor(3, 'fixed'), 2)} eV for
              three. Only three lands in the measured band, which is how this decay was first read as evidence for
              colour.
            </>
          ) : (
            <>
              A caution. If the number of colours changes, the quark charges must change too or the gauge anomalies of
              panel b no longer cancel: they become {formatFraction(cancelling.up)} and{' '}
              {formatFraction(cancelling.down)} for N<sub>c</sub> = {colours}. The amplitude is proportional to N
              <sub>c</sub>(Q<sub>u</sub>
              <sup>2</sup> − Q<sub>d</sub>
              <sup>2</sup>), which is then 1 for every N<sub>c</sub>. In a consistent theory the pion’s lifetime does not
              count colours; what it tests is the anomaly itself.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Γ = α<sup>2</sup> m<sub>π</sub>
          <sup>3</sup> [N<sub>c</sub>(Q<sub>u</sub>
          <sup>2</sup> − Q<sub>d</sub>
          <sup>2</sup>)]<sup>2</sup> / (64 π<sup>3</sup> f<sub>π</sub>
          <sup>2</sup>), with m<sub>π</sub> = {PION_MASS_MEV} MeV and f<sub>π</sub> = {PION_DECAY_CONSTANT_MEV} MeV. This is
          the leading term, exact in the limit of massless quarks; corrections from the quark masses raise it by a few per cent.
          Emerald is the prediction with fixed charges, teal the prediction with anomaly-cancelling charges, lime the
          measurement with its error. The lifetime is ħ/Γ times the fraction of decays that go to two photons, 98.8 per
          cent.
        </DemoNote>
      </DemoControls>

      <PanelHeading step="b" title="Why the charges are what they are">
        Change any hypercharge with the − and + buttons, or the number of colours above, and watch the four sums leave
        zero. Solve finds the charges that bring them back.
      </PanelHeading>
      <DemoControls className="border-t-0 pt-0">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[340px] text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-1 pr-2 font-medium">Fermions</th>
                  <th className="py-1 pr-2 font-medium">Colours</th>
                  <th className="py-1 pr-2 font-medium">Weak</th>
                  <th className="py-1 font-medium">Hypercharge Y</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((f) => (
                  <tr key={f.id} className="border-t">
                    <td className="py-1.5 pr-2">
                      <span className="font-mono">{SYMBOL[f.id]}</span>{' '}
                      <span className="text-muted-foreground">{f.name}</span>
                    </td>
                    <td className="py-1.5 pr-2 font-mono tabular-nums">{f.coloured ? colours : 1}</td>
                    <td className="py-1.5 pr-2 font-mono tabular-nums">{f.weak}</td>
                    <td className="py-1.5">
                      <div className="flex items-center gap-1.5">
                        <ActionButton size="sm" onClick={() => nudge(f.id, -1)} title={`Lower the hypercharge of the ${f.name} by 1/6`}>
                          −
                        </ActionButton>
                        <span className="w-12 text-center font-mono tabular-nums">{formatFraction(f.hypercharge)}</span>
                        <ActionButton size="sm" onClick={() => nudge(f.id, 1)} title={`Raise the hypercharge of the ${f.name} by 1/6`}>
                          +
                        </ActionButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex flex-wrap gap-2">
              <ActionButton primary onClick={() => setCharges(chargesOf(colours))}>
                Solve for N<sub>c</sub> = {colours}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setCharges(standardCharges());
                  setColours(3);
                }}
              >
                Standard Model values
              </ActionButton>
            </div>
          </div>

          <div className="space-y-2.5">
            {SUMS.map((s) => (
              <div key={s.key}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span>
                    <span className="font-semibold">{s.name}</span>{' '}
                    <span className="text-muted-foreground">{s.formula}</span>
                  </span>
                  <span className={`font-mono tabular-nums ${fisZero(sums[s.key]) ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {formatFraction(sums[s.key])}
                  </span>
                </div>
                <ZeroBar value={sums[s.key]} />
              </div>
            ))}
            <p className="text-[11px] leading-snug text-muted-foreground">
              Each sum runs over left-handed fields minus right-handed ones and is exact arithmetic with fractions. Bar
              lengths are compressed (square root) so that small and large failures both show.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={allCancel ? 'all zero' : 'anomalous'} label="the four anomaly sums" tone="emerald" alarming={!allCancel} />
          <DemoStat value={formatFraction(electric.electron)} label="electron charge (Q = T_3 + Y)" tone="cyan" />
          <DemoStat
            value={electric.proton ? formatFraction(electric.proton) : '—'}
            label={
              electric.proton
                ? `charge of the baryon with ${(colours + 1) / 2} up and ${(colours - 1) / 2} down quarks${colours === 3 ? ', the proton' : ''}`
                : 'no proton-like baryon: an even number of quarks makes a boson'
            }
            tone="amber"
          />
          <DemoStat
            value={electric.hydrogen ? formatFraction(electric.hydrogen) : '—'}
            label="charge of that baryon plus an electron: a hydrogen atom"
            tone="emerald"
            alarming={!!electric.hydrogen && !fisZero(electric.hydrogen)}
          />
        </div>

        <DemoCallout tone={allCancel && doublets % 2 === 0 ? 'emerald' : 'rose'}>
          {allCancel && doublets % 2 === 0 ? (
            <>
              Every anomaly cancels, and it takes both kinds of matter to do it: the quarks’ contributions are undone
              by the leptons’. With these hypercharges the baryon made of {(colours + 1) / 2} up and{' '}
              {(colours - 1) / 2} down quarks has charge {electric.proton ? formatFraction(electric.proton) : '—'} and
              the electron {formatFraction(electric.electron)}
              {electric.hydrogen && fisZero(electric.hydrogen)
                ? ': the atom is neutral, exactly, because of a consistency condition of the quantum theory.'
                : '. The four sums allow this second pattern of charges, but it cannot give the fermions their masses through the Higgs field, and its atom is not neutral.'}
            </>
          ) : allCancel ? (
            <>
              The four sums vanish, but with N<sub>c</sub> = {colours} there are {doublets} weak doublets, an odd
              number, and an SU(2) gauge theory with an odd number of doublets is inconsistent for a different reason
              (Witten’s global anomaly, 1982). Within this pattern of fields the number of colours has to be odd.
            </>
          ) : (
            <>
              At least one sum is not zero. A gauge theory with these fermions would not conserve the current its gauge
              field couples to, and the quantum theory would be inconsistent
              {electric.hydrogen && !fisZero(electric.hydrogen)
                ? `; and a hydrogen atom would carry charge ${formatFraction(electric.hydrogen)}.`
                : '.'}{' '}
              Press Solve to find the hypercharges that work for N<sub>c</sub> = {colours}.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          One generation, with no right-handed neutrino; hypercharge is normalised so that electric charge is Q = T
          <sub>3</sub> + Y, which makes the charge of a right-handed field equal to its hypercharge. The first three
          sums must vanish for the gauge theory to exist; the fourth must vanish once gravity is included. Solve
          assumes that one Higgs doublet of hypercharge ½ gives every fermion its mass, so that Y<sub>u</sub> = Y
          <sub>Q</sub> + ½, Y<sub>d</sub> = Y<sub>Q</sub> − ½ and Y<sub>e</sub> = Y<sub>L</sub> − ½; the four conditions
          then leave exactly one solution, Y<sub>Q</sub> = 1/(2N<sub>c</sub>) and Y<sub>L</sub> = −½. The non-abelian
          sums are in units of the index ½ of the fundamental representation. The baryon charge uses the hypercharges
          of the right-handed quarks.
        </DemoNote>
      </DemoControls>

      <PanelHeading step="c" title="The angle that should not be zero, and is">
        Slide θ down from a natural size until the predicted dipole moment of the neutron drops out of the excluded
        region.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={thetaRef}
          className="h-[260px] w-full sm:h-[300px]"
          role="img"
          aria-label={`The neutron's electric dipole moment predicted for a theta angle of ${sig(theta, 2)}, against the measured upper bound. This value is ${excluded ? 'excluded' : 'allowed'}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Theta angle of the strong interaction (logarithmic)"
          value={logTheta}
          displayValue={`θ = ${sig(theta, 2)}`}
          min={-14}
          max={0}
          step={0.1}
          tone={excluded ? 'rose' : 'emerald'}
          onValueChange={setLogTheta}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(edm, 2)} e cm`} label="neutron dipole moment this θ would give (rough estimate)" alarming={excluded} tone="emerald" />
          <DemoStat value={`${sig(NEUTRON_EDM_BOUND, 2)} e cm`} label="measured upper bound, 90% confidence (Abel and colleagues, 2020)" />
          <DemoStat value={sig(bound, 2)} label="largest |θ| the bound allows, given the estimate" tone="amber" />
          <DemoStat
            value={excluded ? `${sig(edm / NEUTRON_EDM_BOUND, 2)} × too big` : 'allowed'}
            label={excluded ? 'predicted dipole moment over the bound' : 'below the experimental bound'}
            alarming={excluded}
            tone="emerald"
          />
        </div>
        <DemoCallout tone={excluded ? 'rose' : 'violet'}>
          {excluded ? (
            <>
              The sum over topological sectors of the first demo may carry a phase e<sup>iθQ</sup>, and nothing in the
              theory fixes θ. A value of {sig(theta, 2)} would give the neutron an electric dipole moment about{' '}
              {sig(edm / NEUTRON_EDM_BOUND, 2)} times larger than experiment allows.
            </>
          ) : (
            <>
              Allowed, at θ = {sig(theta, 2)}. An angle that could be anything between −π and π has to sit within about
              10<sup>−10</sup> of zero. Why it does is the strong CP problem. It is unsolved; the axion of Peccei and
              Quinn (1977) is a proposed answer, and no axion has been observed.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Both axes are logarithmic. The violet line is the estimate d<sub>n</sub> ≈ θ × 10<sup>−16</sup> e cm; its band
          is a reminder that calculations of the coefficient differ by a factor of a few, so the bound on θ is good to
          the same factor. Rose is the region excluded by the measured limit on the neutron’s dipole moment. In
          everyday terms 10<sup>−26</sup> e cm is two elementary charges of opposite sign held 10<sup>−26</sup> cm
          apart, about a ten-trillionth of the neutron’s own size.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
