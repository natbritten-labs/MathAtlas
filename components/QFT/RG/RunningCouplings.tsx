'use client';

import React, { useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  INPUTS_AT_MZ,
  INVERSE_ALPHA_0,
  LEPTON_MASSES,
  MSSM_BETA,
  M_Z,
  SM_BETA,
  alphaStrong,
  crossingScale,
  inverseAlphaLeptonic,
  inverseGaugeCoupling,
  log10QcdLambda,
  qcdBeta0,
  type RunningOptions,
} from '@/lib/qft/rg';
import { INK, drawAxes, drawCurve, disc, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { errorPoint, fixed, sig, verticalMarker } from '../Vacuum/plot';
import { powerOfTen, scientificFromLog10 } from './shared';

/**
 * One-loop running of the Standard Model's three gauge couplings from the Z
 * mass to the Planck scale, with or without superpartners; of the strong
 * coupling for any number of quark flavours; and of the electromagnetic
 * coupling from the charged leptons alone, against the measured values.
 */

const COLOURS = ['#fbbf24', '#38bdf8', '#f472b6'];
const NAMES = ['1/α_1, U(1)', '1/α_2, SU(2)', '1/α_3, SU(3)'];
const GROUPS = ['U(1)', 'SU(2)', 'SU(3)'];
const PAIRS: [0 | 1 | 2, 0 | 1 | 2][] = [
  [0, 1],
  [0, 2],
  [1, 2],
];
const LOG_MZ = Math.log10(M_Z);
const X_RANGE: [number, number] = [1.6, 19.4];
const MAIN_MARGIN = { left: 48, right: 14, top: 26, bottom: 40 };
/** The Planck mass in GeV. */
const LOG_PLANCK = Math.log10(1.22e19);
/** Measured 1/α at the Z mass in the two usual conventions: MS-bar and on-shell. */
const INVERSE_ALPHA_MZ = [INPUTS_AT_MZ.inverseAlphaEm, 128.95];
const LEPTON_NAMES = ['e', 'μ', 'τ'];

const energy = (log10: number) => (log10 >= 4 ? `${scientificFromLog10(log10, 2)} GeV` : `${sig(10 ** log10, 3)} GeV`);

export function RunningCouplings() {
  const [superpartners, setSuperpartners] = useState(false);
  const [logThreshold, setLogThreshold] = useState(3);
  const [cursor, setCursor] = useState(16);
  const [nf, setNf] = useState(5);

  const options: RunningOptions = { superpartners, threshold: 10 ** logThreshold };
  const crossings = PAIRS.map(([i, j]) => {
    const scale = crossingScale(i, j, options);
    return { i, j, log: Math.log10(scale), value: inverseGaugeCoupling(i, scale, options) };
  });
  const logs = crossings.map((c) => c.log).filter(Number.isFinite);
  const spread = logs.length === 3 ? Math.max(...logs) - Math.min(...logs) : NaN;
  const atCursor = ([0, 1, 2] as const).map((i) => inverseGaugeCoupling(i, 10 ** cursor, options));
  const beta = superpartners ? MSSM_BETA : SM_BETA;

  const mainRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, [0, 66], MAIN_MARGIN);
      drawAxes(ctx, plot, [2, 4, 6, 8, 10, 12, 14, 16, 18], [0, 10, 20, 30, 40, 50, 60], {
        xLabel: 'energy μ (GeV)',
        yLabel: 'inverse coupling 1/α',
        fmtX: powerOfTen,
      });
      verticalMarker(ctx, plot, LOG_PLANCK, INK.open);
      label(ctx, 'Planck', plot.x(LOG_PLANCK) - 4, plot.top + plot.height - 10, INK.dim, 'right');
      if (superpartners) {
        verticalMarker(ctx, plot, logThreshold, INK.uv);
        label(ctx, 'superpartners enter', plot.x(logThreshold) + 5, plot.top + plot.height - 10, INK.uv);
      }

      // The triangle between the three crossings.
      if (logs.length === 3) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.beginPath();
        crossings.forEach((c, k) => {
          if (k === 0) ctx.moveTo(plot.x(c.log), plot.y(c.value));
          else ctx.lineTo(plot.x(c.log), plot.y(c.value));
        });
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ([0, 1, 2] as const).forEach((i) => {
        const pts: [number, number][] = [];
        const knots = [LOG_MZ, ...(superpartners ? [logThreshold] : []), X_RANGE[1]];
        for (const knot of knots) pts.push([knot, inverseGaugeCoupling(i, 10 ** knot, options)]);
        drawCurve(ctx, plot, pts, COLOURS[i], 2.5);
        const start = inverseGaugeCoupling(i, M_Z, options);
        disc(ctx, plot.x(LOG_MZ), plot.y(start), 3.5, INK.sampled);
        label(ctx, NAMES[i], plot.x(LOG_MZ) + 8, plot.y(start) + (i === 0 ? 13 : -11), COLOURS[i]);
      });

      for (const c of crossings) {
        if (!Number.isFinite(c.log) || c.log > X_RANGE[1]) continue;
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(plot.x(c.log), plot.y(c.value), 5, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // The reader's energy cursor.
      verticalMarker(ctx, plot, cursor, INK.accent, []);
      atCursor.forEach((v, i) => disc(ctx, plot.x(cursor), plot.y(v), 3.5, COLOURS[i]));
      label(ctx, `μ = ${energy(cursor)}`, plot.left + plot.width - 4, plot.top - 13, INK.accent, 'right');
      label(ctx, 'inputs measured at M_Z', plot.left + 4, plot.top - 13, INK.sampled);
    },
    [superpartners, logThreshold, cursor],
  );

  const moveCursor = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const plot = makePlot(box.width, box.height, X_RANGE, [0, 66], MAIN_MARGIN);
    setCursor(Math.min(19, Math.max(LOG_MZ, Number(plot.xInv(px).toFixed(2)))));
  };

  // The strong force alone.
  const b0 = qcdBeta0(nf);
  const logLambda = log10QcdLambda(nf);
  const free = b0 > 0;
  const strongTop = nf >= 14 ? 0.2 : 0.6;
  const strongRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-1, 4], [0, strongTop], { left: 48, right: 14, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [-1, 0, 1, 2, 3, 4], nf >= 14 ? [0, 0.05, 0.1, 0.15, 0.2] : [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], {
        xLabel: 'energy μ (GeV)',
        yLabel: 'strong coupling α_s',
        fmtX: powerOfTen,
      });
      // Below about 1 GeV the coupling is too large for a one-loop formula to mean much.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.fillRect(plot.left, plot.top, plot.x(0) - plot.left, plot.height);
      if (free && logLambda > -1) {
        verticalMarker(ctx, plot, logLambda, INK.ir);
        label(ctx, 'Λ', plot.x(logLambda) + 5, plot.top + 12, INK.ir);
      }
      const pts: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const x = -1 + (5 * i) / 400;
        const a = alphaStrong(10 ** x, nf);
        pts.push([x, Number.isFinite(a) ? Math.min(a, 50) : NaN]);
      }
      drawCurve(ctx, plot, pts, COLOURS[2], 2.5);
      errorPoint(ctx, plot, LOG_MZ, INPUTS_AT_MZ.alphaS, INPUTS_AT_MZ.alphaS - 0.0009, INPUTS_AT_MZ.alphaS + 0.0009, INK.sampled, 3.5);
      label(ctx, 'measured at M_Z', plot.x(LOG_MZ), plot.y(INPUTS_AT_MZ.alphaS) - 14, INK.sampled, 'center');
      label(ctx, `one loop, n_f = ${nf}`, plot.left + plot.width - 4, plot.top - 13, COLOURS[2], 'right');
      label(ctx, 'the strong force alone', plot.left + 4, plot.top - 13, INK.text);
    },
    [nf, strongTop, logLambda, free],
  );

  // Electromagnetism.
  const leptonicAtMZ = inverseAlphaLeptonic(M_Z);
  const qedRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-4.3, 2.3], [126.5, 139.5], { left: 48, right: 14, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [-4, -3, -2, -1, 0, 1, 2], [128, 130, 132, 134, 136, 138], {
        xLabel: 'energy μ (GeV)',
        yLabel: 'inverse coupling 1/α',
        fmtX: powerOfTen,
      });
      LEPTON_MASSES.forEach((m, k) => {
        verticalMarker(ctx, plot, Math.log10(m), INK.axis, [2, 3]);
        label(ctx, `m_${LEPTON_NAMES[k]}`, plot.x(Math.log10(m)) + 4, plot.top + plot.height - 10, INK.dim);
      });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const x = -4.3 + ((LOG_MZ + 4.3) * i) / 300;
        pts.push([x, inverseAlphaLeptonic(10 ** x)]);
      }
      drawCurve(ctx, plot, pts, INK.exact, 2.5);
      // What the leptons do not account for.
      drawCurve(
        ctx,
        plot,
        [
          [LOG_MZ, leptonicAtMZ],
          [LOG_MZ, INVERSE_ALPHA_MZ[1]],
        ],
        INK.open,
        1.5,
        [4, 3],
      );
      label(ctx, 'quarks: from data', plot.x(LOG_MZ) - 7, plot.y((leptonicAtMZ + INVERSE_ALPHA_MZ[1]) / 2), INK.dim, 'right');
      disc(ctx, plot.x(-4.3) + 6, plot.y(INVERSE_ALPHA_0), 4, INK.sampled);
      label(ctx, 'measured at low energy: 137.036', plot.x(-4.3) + 14, plot.y(INVERSE_ALPHA_0) - 12, INK.sampled);
      ctx.strokeStyle = INK.sampled;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(plot.x(LOG_MZ), plot.y(INVERSE_ALPHA_MZ[0]));
      ctx.lineTo(plot.x(LOG_MZ), plot.y(INVERSE_ALPHA_MZ[1]));
      ctx.stroke();
      disc(ctx, plot.x(LOG_MZ), plot.y(INVERSE_ALPHA_MZ[0]), 3.5, INK.sampled);
      disc(ctx, plot.x(LOG_MZ), plot.y(INVERSE_ALPHA_MZ[1]), 3.5, INK.sampled);
      label(ctx, 'measured at M_Z: about 128', plot.x(LOG_MZ) - 7, plot.y(INVERSE_ALPHA_MZ[0]) + 2, INK.sampled, 'right');
      label(ctx, 'leptons only, one loop', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'electromagnetism', plot.left + 4, plot.top - 13, INK.text);
    },
    [leptonicAtMZ],
  );

  const lambdaText = free
    ? logLambda > -3
      ? `${sig(10 ** (logLambda + 3), 3)} MeV`
      : `${scientificFromLog10(logLambda, 2)} GeV`
    : b0 === 0
      ? 'none'
      : `${scientificFromLog10(logLambda, 2)} GeV`;

  return (
    <DemoFrame embedId="running-couplings">
      <div style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[340px] w-full cursor-crosshair touch-pan-y sm:h-[420px]"
          onPointerDown={moveCursor}
          onPointerMove={moveCursor}
          role="img"
          aria-label={`The inverse couplings of the three gauge groups against energy from 100 GeV to 10 to the 19 GeV, at one loop, ${
            superpartners ? 'with' : 'without'
          } superpartners. At ${energy(cursor)} they are ${atCursor.map((v) => fixed(v, 1)).join(', ')}.`}
        />
        <div className="grid lg:grid-cols-2">
          <canvas
            ref={strongRef}
            className="h-[280px] w-full"
            role="img"
            aria-label={`The strong coupling against energy at one loop with ${nf} quark flavours: it ${
              free ? 'falls' : b0 === 0 ? 'stays constant' : 'rises'
            } as the energy rises.`}
          />
          <canvas
            ref={qedRef}
            className="h-[280px] w-full"
            role="img"
            aria-label={`The inverse electromagnetic coupling against energy: 137.036 at low energy; the charged leptons alone bring it to ${fixed(leptonicAtMZ, 1)} at the Z mass; the measured value there is about 128.`}
          />
        </div>
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-2">
            <ToggleButton pressed={superpartners} onPressedChange={setSuperpartners}>
              Add superpartners (hypothetical)
            </ToggleButton>
            <span className="text-xs text-muted-foreground">
              Slopes b = ({beta.map((b) => fixed(b, 2)).join(', ')}){superpartners ? ' above the threshold' : ''}
            </span>
          </div>
          <LabeledSlider
            label="Superpartner mass (where the slopes change)"
            value={logThreshold}
            displayValue={energy(logThreshold)}
            min={2.5}
            max={6}
            step={0.1}
            onValueChange={setLogThreshold}
            disabled={!superpartners}
            tone="fuchsia"
          />
        </div>
        <LabeledSlider
          label="Energy cursor (or move across the top chart)"
          value={cursor}
          displayValue={`μ = ${energy(cursor)}: 1/α = ${atCursor.map((v) => fixed(v, 1)).join(', ')}`}
          min={2}
          max={19}
          step={0.05}
          onValueChange={setCursor}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {crossings.map((c) => (
            <DemoStat
              key={`${c.i}${c.j}`}
              value={Number.isFinite(c.log) ? `${scientificFromLog10(c.log, 2)} GeV` : 'never'}
              label={`${GROUPS[c.i]} meets ${GROUPS[c.j]}${Number.isFinite(c.log) ? `, at 1/α = ${fixed(c.value, 1)}` : ''}`}
            />
          ))}
          <DemoStat
            value={Number.isFinite(spread) ? `${fixed(spread, 2)} decades` : '—'}
            label="spread of the three meeting points in energy"
            alarming={spread > 1}
            tone="emerald"
          />
        </div>

        <DemoCallout tone="violet">
          {superpartners ? (
            <>
              With a superpartner for every known particle entering at {energy(logThreshold)}, the three lines pass
              within {fixed(spread, 2)} decades of one another near 10<sup>16</sup> GeV. This is a one-loop observation,
              made with the precise LEP couplings in 1991 by Amaldi, de Boer and Fürstenau. It is not evidence that
              superpartners exist: none has been found at the Large Hadron Collider, and whether the three forces unify
              at all is unknown.
            </>
          ) : (
            <>
              With only the known particles the three lines form a triangle: the pairs meet at energies spread over{' '}
              {fixed(spread, 1)} decades. The inputs at the Z mass are known to about a percent or better, so the miss is
              real at this order. Straight lines on this chart are the whole content of one-loop running: each inverse
              coupling changes by a fixed amount, b/2π × ln 10, per decade of energy.
            </>
          )}
        </DemoCallout>

        <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
          <LabeledSlider
            label="Number of quark flavours n_f (lower left chart)"
            value={nf}
            displayValue={`n_f = ${nf}, b_0 = 11 − 2n_f/3 = ${fixed(b0, 2)}`}
            min={0}
            max={18}
            step={1}
            onValueChange={setNf}
            tone="rose"
          />
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={fixed(alphaStrong(10, nf), 3)} label="α_s at 10 GeV" tone="rose" />
            <DemoStat value={fixed(alphaStrong(1000, nf), 3)} label="α_s at 1000 GeV" tone="rose" />
            <DemoStat value={lambdaText} label={free ? 'Λ, where one-loop α_s blows up (low energy)' : 'where α_s blows up (high energy)'} tone="teal" />
          </div>
        </div>

        <DemoCallout tone={free ? 'rose' : 'amber'}>
          {free ? (
            <>
              With {nf} flavours b<sub>0</sub> is positive and the strong coupling falls as the energy rises: asymptotic
              freedom. Run the other way and it grows, and the one-loop formula diverges at Λ ≈ {lambdaText}
              {nf >= 3 && nf <= 5
                ? ', fixed by nothing but the measured coupling at the Z mass. This is where the mass scale of the proton (938 MeV) comes from.'
                : nf === 16
                  ? ', absurdly small because the coupling hardly runs at all.'
                  : '.'}{' '}
              Each quark flavour screens the charge and pushes the other way; the gluons win as long as there are at
              most 16.
            </>
          ) : (
            <>
              With {nf} flavours b<sub>0</sub> = {fixed(b0, 2)} is negative. The quarks’ screening has beaten the gluons’
              anti-screening and the coupling now grows with energy, as in electromagnetism. Asymptotic freedom is
              lost at 17 flavours; nature has 6.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Natural units ħ = c = 1; energies in GeV on logarithmic axes. All curves are one-loop formulae, 1/α(μ) =
          1/α(M<sub>Z</sub>) − (b/2π) ln(μ/M<sub>Z</sub>); real analyses use two or more loops and treat each particle
          threshold with care. Lime marks measured inputs at M<sub>Z</sub> = 91.19 GeV: 1/α = 127.95 for
          electromagnetism, sin<sup>2</sup>θ<sub>W</sub> = 0.2312 and α<sub>s</sub> = 0.118 ± 0.0009, from which 1/α
          <sub>1</sub> = 59.0 (with the factor 5/3 that a unified group would require), 1/α<sub>2</sub> = 29.6 and 1/α
          <sub>3</sub> = 8.5. Amber, sky blue and pink are the couplings of U(1), SU(2) and SU(3); fuchsia marks the
          superpartner threshold; open circles the meeting points. The lower left chart keeps the number of flavours
          fixed at all energies, whereas in nature the number of active flavours rises from 3 to 6 as the energy
          passes each quark mass, so its Λ (about 90 to 250 MeV for 3 to 5 flavours) is indicative; the grey band below
          1 GeV is where a one-loop formula should not be trusted. Lower right: the emerald curve is computed from the
          electron, muon and tau alone and reaches 1/α = {fixed(leptonicAtMZ, 1)} at the Z mass. The measured value
          there is about 128 (127.95 or 128.95 depending on the convention). The rest comes from quarks, which at low
          energy are bound into hadrons and are taken from measured electron–positron collisions, not from a formula
          like this one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
