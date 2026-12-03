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
  ELECTRON,
  confinementEnergy,
  diracPacket,
  evolveDiracFree,
  makeGrid,
  meanPositionTrace,
  negativeEnergyFraction,
  oneComponentNegativeFraction,
  pairThresholdWidth,
  projectEnergy,
  spinorDensity,
  tremblingMeanPosition,
  type PacketKind,
} from '@/lib/qft/relativistic-waves';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Legend, fixed, percent, sci } from './shared';

/**
 * A free Dirac packet built three ways, and what its mean position does.
 * Built from positive-energy states it sits still. Any admixture of
 * negative-energy states can interfere with the positive part at frequency
 * 2E; with the right relative phase the mean position itself trembles.
 * Below: how much negative-energy weight a one-component packet is forced to
 * carry as it narrows, and the energy budget that makes the general point.
 */

const M = 1;
const GRID = makeGrid(1024, 64);
const T_MAX = 20;
const TIMES = Array.from({ length: 201 }, (_, i) => (T_MAX * i) / 200);
const X_VIEW = 12;

const KINDS: Array<{ value: PacketKind; label: string; colour: string }> = [
  { value: 'positive', label: 'Positive energies only', colour: INK.particle },
  { value: 'one-component', label: 'One component only', colour: SERIES[2] },
  { value: 'quarter-turn', label: 'Two components, a quarter turn apart', colour: INK.accent },
];

const FRACTION_CURVE: [number, number][] = Array.from({ length: 61 }, (_, i) => {
  const logSigma = -1 + (1.7 * i) / 60;
  return [logSigma, oneComponentNegativeFraction(10 ** logSigma, M)] as [number, number];
});

const LOG_BOX_MIN = -1.3;
const LOG_BOX_MAX = 1;
const BUDGET_CURVE: [number, number][] = Array.from({ length: 93 }, (_, i) => {
  const u = LOG_BOX_MIN + ((LOG_BOX_MAX - LOG_BOX_MIN) * i) / 92;
  return [u, Math.log10(confinementEnergy(10 ** u, M))] as [number, number];
});

/** A length given in reduced Compton wavelengths of the electron, in everyday units. */
function electronLength(units: number): string {
  const fm = units * ELECTRON.reducedComptonFm;
  return fm >= 1000 ? `${(fm / 1000).toPrecision(3)} pm` : `${fm.toPrecision(3)} fm`;
}

export function TremblingMotion() {
  const [kind, setKind] = useState<PacketKind>('quarter-turn');
  const [sigma, setSigma] = useState(1);
  const [p0, setP0] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [logBox, setLogBox] = useState(0);

  const packets = useMemo(
    () => KINDS.map((k) => diracPacket(GRID, { sigma, p0, m: M, kind: k.value })),
    [sigma, p0]
  );
  const traces = useMemo(() => packets.map((s) => meanPositionTrace(GRID, s, TIMES, M)), [packets]);
  const selected = KINDS.findIndex((k) => k.value === kind);
  const packet = packets[selected];
  const trace = traces[selected];
  const colour = KINDS[selected].colour;
  const negative = useMemo(() => negativeEnergyFraction(GRID, packet, M), [packet]);
  const exact = useMemo(
    () => (p0 === 0 ? TIMES.map((t) => [t, tremblingMeanPosition(t, sigma, M)] as [number, number]) : null),
    [sigma, p0]
  );
  const now = useMemo(() => evolveDiracFree(GRID, packet, time, M), [packet, time]);
  const meanNow = meanPositionTrace(GRID, packet, [time], M)[0];
  const swing = Math.max(...trace) - Math.min(...trace);
  const drift = trace[trace.length - 1] / T_MAX;

  useAnimationLoop((dt) => {
    setTime((t) => {
      const next = t + 1.5 * dt;
      if (next >= T_MAX) {
        setPlaying(false);
        return T_MAX;
      }
      return next;
    });
  }, playing);

  const densityRef = useCanvas(
    (ctx, width, height) => {
      const plus = spinorDensity(projectEnergy(GRID, now, M, 1));
      const minus = spinorDensity(projectEnergy(GRID, now, M, -1));
      const total = spinorDensity(now);
      const first = spinorDensity(packet);
      let peak = 0;
      for (let j = 0; j < GRID.n; j++) peak = Math.max(peak, first[j]);
      const centre = Math.abs(meanNow) > X_VIEW - 3 ? meanNow : 0;
      const plot = makePlot(width, height, [centre - X_VIEW, centre + X_VIEW], [0, peak * 1.25]);
      const ticks = [-12, -8, -4, 0, 4, 8, 12].map((v) => Math.round(centre) + v);
      drawAxes(ctx, plot, ticks, [0, peak / 2, peak], {
        xLabel: 'position x (Compton wavelengths)',
        yLabel: 'density',
        fmtX: (v) => String(v).replace('-', '−'),
        fmtY: (v) => fixed(v, 2),
      });
      const line = (d: Float64Array): [number, number][] => Array.from(GRID.x, (x, j) => [x, d[j]] as [number, number]);
      drawCurve(ctx, plot, line(total), INK.text, 1.25);
      drawCurve(ctx, plot, line(plus), INK.particle, 1.75);
      drawCurve(ctx, plot, line(minus), INK.antiparticle, 1.75);
      // The mean position.
      drawCurve(
        ctx,
        plot,
        [
          [meanNow, 0],
          [meanNow, peak * 1.25],
        ],
        colour,
        1.5,
        [5, 4]
      );
      disc(ctx, plot.x(meanNow), plot.top + 8, 4, colour);
      label(ctx, `⟨x⟩ = ${fixed(meanNow, 3)}`, plot.x(meanNow) + 8, plot.top + 9, colour);
      label(ctx, `t = ${fixed(time, 2)}`, plot.left + plot.width - 6, plot.top + 10, INK.dim, 'right');
    },
    [now, packet, meanNow, colour]
  );

  const traceRef = useCanvas(
    (ctx, width, height) => {
      let lo = -0.6;
      let hi = 0.6;
      for (const tr of traces) {
        for (const v of tr) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
      const pad = 0.08 * (hi - lo);
      const plot = makePlot(width, height, [0, T_MAX], [lo - pad, hi + pad]);
      const yTicks = hi - lo > 4 ? [Math.ceil(lo), 0, Math.floor(hi)] : [-1, -0.5, 0, 0.5, 1].filter((v) => v >= lo && v <= hi);
      drawAxes(ctx, plot, [0, 5, 10, 15, 20], yTicks, {
        xLabel: 'time t (units of ħ/mc²)',
        yLabel: 'mean position ⟨x⟩',
        fmtY: (v) => String(v).replace('-', '−'),
      });
      if (exact && kind === 'quarter-turn') drawCurve(ctx, plot, exact, INK.exact, 5);
      traces.forEach((tr, i) => {
        if (i === selected) return;
        drawCurve(ctx, plot, tr.map((v, j) => [TIMES[j], v] as [number, number]), KINDS[i].colour, 1, [3, 3]);
      });
      drawCurve(ctx, plot, trace.map((v, j) => [TIMES[j], v] as [number, number]), colour, 2);
      drawCurve(
        ctx,
        plot,
        [
          [time, lo - pad],
          [time, hi + pad],
        ],
        INK.text,
        1,
        [3, 3]
      );
      disc(ctx, plot.x(time), plot.y(meanNow), 4.5, colour);
    },
    [traces, selected, exact, kind, time, meanNow, colour]
  );

  const fractionRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-1, 0.7], [0, 0.55]);
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5], [0, 0.25, 0.5], {
        xLabel: 'packet width σ (Compton wavelengths)',
        yLabel: 'negative-energy weight',
        fmtX: (v) => (10 ** v).toPrecision(v < 0 ? 1 : 2).replace(/\.0$/, ''),
        fmtY: (v) => fixed(v, 2),
      });
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [0, 0.55],
        ],
        INK.muted,
        1,
        [4, 4]
      );
      label(ctx, 'σ = 1/m', plot.x(0) + 6, plot.top + 10, INK.dim);
      drawCurve(
        ctx,
        plot,
        [
          [-1, 0.5],
          [0.7, 0.5],
        ],
        KINDS[2].colour,
        1,
        [3, 3]
      );
      drawCurve(ctx, plot, FRACTION_CURVE, KINDS[1].colour, 2);
      drawCurve(
        ctx,
        plot,
        [
          [-1, 0.002],
          [0.7, 0.002],
        ],
        KINDS[0].colour,
        1,
        [3, 3]
      );
      disc(ctx, plot.x(Math.log10(sigma)), plot.y(negative), 5.5, colour);
      label(ctx, percent(negative), plot.x(Math.log10(sigma)) + 9, plot.y(negative) - 9, colour);
    },
    [sigma, negative, colour]
  );

  const box = 10 ** logBox;
  const boxEnergy = confinementEnergy(box, M);
  const threshold = pairThresholdWidth(M);
  const pairs = (boxEnergy - M) / (2 * M);
  const budgetRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_BOX_MIN, LOG_BOX_MAX], [-0.2, 1.4]);
      ctx.fillStyle = 'rgba(232, 121, 249, 0.12)';
      ctx.fillRect(plot.left, plot.top, plot.x(Math.log10(threshold)) - plot.left, plot.height);
      drawAxes(ctx, plot, [-1, 0, 1], [0, Math.log10(3), 1], {
        xLabel: 'size of the region Δx (Compton wavelengths)',
        yLabel: 'energy (units of mc²)',
        fmtX: (v) => String(10 ** v),
        fmtY: (v) => String(Math.round(10 ** v)),
      });
      drawCurve(
        ctx,
        plot,
        [
          [LOG_BOX_MIN, Math.log10(3)],
          [LOG_BOX_MAX, Math.log10(3)],
        ],
        INK.vertex,
        1.5,
        [6, 4]
      );
      label(ctx, 'rest energy + 2mc²: a pair can be made', plot.left + plot.width - 6, plot.y(Math.log10(3)) - 10, INK.vertex, 'right');
      label(ctx, 'rest energy mc²', plot.left + plot.width - 6, plot.y(0) + 11, INK.dim, 'right');
      drawCurve(ctx, plot, BUDGET_CURVE, INK.text, 2);
      label(ctx, 'short distance', plot.left + 6, plot.top + 10, INK.uv);
      disc(ctx, plot.x(logBox), plot.y(Math.log10(boxEnergy)), 5.5, pairs >= 1 ? INK.vertex : INK.ir);
    },
    [logBox, boxEnergy, threshold, pairs]
  );

  return (
    <DemoFrame>
      <canvas
        ref={densityRef}
        className="h-[220px] w-full"
        role="img"
        aria-label={`Density of a free Dirac wave packet at time ${fixed(time, 1)}, split into positive- and negative-energy parts; its mean position is ${fixed(meanNow, 3)}`}
      />
      <canvas
        ref={traceRef}
        className="h-[210px] w-full"
        role="img"
        aria-label={`Mean position against time for the three ways of building the packet; the selected one swings through ${fixed(swing, 2)} Compton wavelengths`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={percent(negative)} label="weight in negative-energy states" tone="cyan" />
          {p0 === 0 ? (
            <DemoStat value={swing < 1e-6 ? '0' : fixed(swing, 3)} label="swing of ⟨x⟩, peak to peak (Compton wavelengths)" />
          ) : (
            <DemoStat value={fixed(drift, 3)} label="average velocity over the run (units of c)" />
          )}
          <DemoStat value={fixed(meanNow, 3)} label={`mean position at t = ${fixed(time, 1)}`} />
          <DemoStat value="2m" label="trembling frequency for a wide packet: period π/m ≈ 3.14" />
        </div>
        <OptionGroup
          options={KINDS.map(({ value, label: text }) => ({ value, label: text }))}
          value={kind}
          onValueChange={setKind}
          aria-label="How the packet is built"
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Packet width σ (Compton wavelengths)"
            value={sigma}
            min={0.2}
            max={4}
            step={0.05}
            displayValue={fixed(sigma, 2)}
            onValueChange={setSigma}
          />
          <LabeledSlider
            label="Mean momentum (units of mc)"
            value={p0}
            min={0}
            max={1.5}
            step={0.05}
            displayValue={p0 === 0 ? 'at rest' : fixed(p0, 2)}
            onValueChange={setP0}
          />
          <LabeledSlider
            label="Time"
            value={time}
            min={0}
            max={T_MAX}
            step={0.05}
            displayValue={fixed(time, 2)}
            onValueChange={(v) => {
              setPlaying(false);
              setTime(v);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && time >= T_MAX) setTime(0);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setTime(0);
            }}
          >
            Reset to t = 0
          </ActionButton>
        </div>
        <DemoCallout tone={kind === 'positive' ? 'amber' : kind === 'one-component' ? 'rose' : 'violet'}>
          {kind === 'positive' ? (
            <>
              Built from positive-energy states alone, the packet spreads and{' '}
              {p0 === 0 ? 'its centre does not move at all' : 'its centre moves at a steady speed'}. The price: it
              cannot be squeezed much below a Compton wavelength, and both components are occupied.
            </>
          ) : kind === 'one-component' ? (
            <>
              A Gaussian in one component alone carries {percent(negative)} of its weight in negative-energy states,
              more as it narrows.{' '}
              {p0 === 0
                ? 'At rest its mirror symmetry holds the centre still while the two parts interfere inside it; give it some momentum and the centre trembles.'
                : 'The two parts interfere at frequency 2E, and the centre advances in jerks.'}
            </>
          ) : (
            <>
              Half of this packet is in negative-energy states at every width. The two halves interfere at frequency
              2E, and the centre swings to and fro through about 1/m, one reduced Compton wavelength, on a wide packet.
              {exact ? ' The thick emerald curve is the interference formula −⟨(m/2E²)(1 − cos 2Et)⟩.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.particle, label: 'positive-energy part of the density' },
            { colour: INK.antiparticle, label: 'negative-energy part' },
            { colour: INK.text, label: 'total density' },
            ...KINDS.map((k) => ({ colour: k.colour, label: `⟨x⟩: ${k.label.toLowerCase()}`, dashed: k.value !== kind })),
            ...(exact && kind === 'quarter-turn' ? [{ colour: INK.exact, label: 'interference formula' }] : []),
          ]}
        />
      </DemoControls>

      <div className="grid border-t md:grid-cols-2">
        <canvas
          ref={fractionRef}
          className="h-[220px] w-full"
          role="img"
          aria-label={`Negative-energy weight of a one-component packet against its width; the selected packet has ${percent(negative)}`}
        />
        <canvas
          ref={budgetRef}
          className="h-[220px] w-full"
          role="img"
          aria-label={`Energy needed to confine a particle against the size of the region; at ${fixed(box, 2)} Compton wavelengths the estimate is ${fixed(boxEnergy, 2)} rest energies`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Size of the region Δx you try to hold the particle in"
          value={logBox}
          min={LOG_BOX_MIN}
          max={LOG_BOX_MAX}
          step={0.01}
          displayValue={`${box.toPrecision(2)} ƛ = ${electronLength(box)} for an electron`}
          onValueChange={setLogBox}
          tone="fuchsia"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(boxEnergy, 2)} mc²`} label="energy scale √(m² + 1/Δx²)" />
          <DemoStat value={`${(boxEnergy * ELECTRON.restEnergyMeV).toPrecision(3)} MeV`} label="the same for an electron" />
          <DemoStat
            value={fixed(pairs, 2)}
            label="energy above rest, in units of a pair’s cost 2mc²"
            alarming={pairs >= 1}
          />
          <DemoStat value={electronLength(threshold)} label="where the estimate reaches a pair, for an electron" tone="fuchsia" />
        </div>
        <DemoNote>
          Natural units, ħ = c = 1, m = 1; H = σ<sub>x</sub>p + σ<sub>z</sub>m, evolved exactly in momentum space on a
          ring of 1,024 points, 64 units round. For an electron the length unit is ħ/mc = 386 fm (the Compton
          wavelength h/mc is 2π times that, 2.43 pm), the energy unit is 0.511 MeV, and the time unit is{' '}
          {sci(ELECTRON.timeUnitSeconds)} s, so one tremble lasts about 4 × 10<sup>−21</sup> s. Lower left: the curve is
          the negative-energy weight a one-component packet at rest must carry; the dot is the packet selected above.
          Lower right: an order-of-magnitude estimate from the uncertainty principle, not a sharp bound. A region
          smaller than about a third of ħ/mc costs enough energy to make a pair.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
