'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import {
  UNITARITY_SOURCES,
  WEAK,
  contactAmplitude,
  contactError,
  contactPartialWave,
  exchangeAmplitude,
  exchangePartialWave,
  fermiConstantFrom,
  unitarityScale,
} from '@/lib/qft/state-of-play';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { SourceList, energyText } from './shared';

/**
 * Fermi's contact interaction against W exchange: the two amplitudes on a
 * logarithmic energy axis, and the partial wave that tells the contact theory
 * where it must fail.
 */

/** The energy axis, as log₁₀(E/GeV): 1 MeV to 1 TeV. */
const X_RANGE: [number, number] = [-3, 3];
const X_TICKS = [-3, -2, -1, 0, 1, 2, 3];
const TICK_NAMES = ['1 MeV', '10 MeV', '100 MeV', '1 GeV', '10 GeV', '100 GeV', '1 TeV'];
const SAMPLES = 240;

function xs(): number[] {
  return Array.from({ length: SAMPLES + 1 }, (_, i) => X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / SAMPLES);
}

export function FermiPanel() {
  const [logE, setLogE] = useState(1.5);
  const energy = 10 ** logE;
  const mW = Math.log10(WEAK.mW);
  const breakdown = unitarityScale();
  const error = contactError(energy);
  const contactWave = contactPartialWave(energy);
  const exchangeWave = exchangePartialWave(energy);
  const tickName = (width: number) => (v: number) => {
    const i = X_TICKS.indexOf(v);
    return width < 460 && i % 2 === 1 ? '' : TICK_NAMES[i];
  };

  const amplitudeRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, [-2.6, 0.5], { left: 46, right: 14, top: 24, bottom: 40 });
      drawAxes(ctx, plot, X_TICKS, [-2, -1, 0], {
        xLabel: 'momentum transfer Q',
        fmtX: tickName(width),
        fmtY: (v) => (v === 0 ? '1' : `10^−${Math.abs(v)}`),
      });
      label(ctx, 'strength of the interaction, in units of G_F/√2', plot.left + 2, 11, INK.text);
      verticalMarker(ctx, plot, mW, INK.uv);
      label(ctx, 'M_W', plot.x(mW) + 5, plot.top + 12, INK.uv);
      const contact = Math.log10(1);
      drawCurve(ctx, plot, [[X_RANGE[0], contact], [X_RANGE[1], contact]], INK.ir, 2, [6, 4]);
      drawCurve(
        ctx,
        plot,
        xs().map((x) => [x, Math.log10(exchangeAmplitude(10 ** x) / contactAmplitude())]),
        INK.exact,
        2.5,
      );
      label(ctx, 'Fermi: a constant', plot.left + 6, plot.y(0) - 10, INK.ir);
      label(ctx, 'with the W', plot.x(2.1), plot.y(-1.2) - 14, INK.exact, 'right');
      verticalMarker(ctx, plot, logE, INK.accent, [2, 3]);
      disc(ctx, plot.x(logE), plot.y(0), 4, INK.ir);
      disc(ctx, plot.x(logE), plot.y(Math.log10(exchangeAmplitude(energy) / contactAmplitude())), 4.5, INK.exact);
    },
    [logE],
  );

  const waveRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, [-13, 1.5], { left: 46, right: 14, top: 24, bottom: 40 });
      drawAxes(ctx, plot, X_TICKS, [-12, -9, -6, -3, 0], {
        xLabel: 'collision energy √s',
        fmtX: tickName(width),
        fmtY: (v) => (v === 0 ? '1' : `10^−${Math.abs(v)}`),
      });
      label(ctx, 'partial wave a_0 of ν_μ e → μ ν_e', plot.left + 2, 11, INK.text);
      // The region unitarity forbids.
      const bound = Math.log10(0.5);
      ctx.fillStyle = INK.vertexSoft;
      ctx.fillRect(plot.left, plot.top, plot.width, plot.y(bound) - plot.top);
      drawCurve(ctx, plot, [[X_RANGE[0], bound], [X_RANGE[1], bound]], INK.vertex, 1.5, [5, 4]);
      label(ctx, 'forbidden by unitarity: a_0 above ½', plot.left + 6, plot.top + 9, INK.vertex);
      drawCurve(ctx, plot, xs().map((x) => [x, Math.log10(contactPartialWave(10 ** x))]), INK.ir, 2, [6, 4]);
      drawCurve(ctx, plot, xs().map((x) => [x, Math.log10(exchangePartialWave(10 ** x))]), INK.exact, 2.5);
      const cross = Math.log10(breakdown);
      disc(ctx, plot.x(cross), plot.y(bound), 5, INK.vertex);
      label(ctx, `${Math.round(breakdown)} GeV`, plot.x(cross) - 8, plot.y(bound) + 14, INK.vertex, 'right');
      verticalMarker(ctx, plot, logE, INK.accent, [2, 3]);
      disc(ctx, plot.x(logE), plot.y(Math.log10(contactWave)), 4, INK.ir);
      disc(ctx, plot.x(logE), plot.y(Math.log10(exchangeWave)), 4.5, INK.exact);
    },
    [logE],
  );

  return (
    <div>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={amplitudeRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={`The interaction strength against momentum transfer from 1 MeV to 1 TeV. Fermi’s contact theory is a constant; the amplitude with the W boson falls away above the W mass. At ${energyText(logE + 9)} the contact theory is too large by ${sig(error * 100, 2)} per cent.`}
        />
        <canvas
          ref={waveRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={`The s-wave amplitude against collision energy. The contact theory’s grows as the energy squared and crosses the unitarity bound of one half at ${Math.round(breakdown)} GeV; with the W boson it grows only as a logarithm and stays below.`}
        />
      </div>
      <div className="space-y-4 border-t p-4">
        <LabeledSlider
          label="Energy"
          value={logE}
          displayValue={energyText(logE + 9)}
          min={-3}
          max={3}
          step={0.02}
          onValueChange={setLogE}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={error < 0.01 ? sig(error, 2) : `${sig(error * 100, 3)}%`}
            label="by how much the contact theory overestimates the amplitude: (Q/M_W)^2"
            tone={error < 0.01 ? 'emerald' : error < 1 ? 'amber' : 'rose'}
          />
          <DemoStat value={sig(contactWave, 2)} label="a_0 in Fermi’s theory" alarming={contactWave > 0.5} tone="teal" />
          <DemoStat value={sig(exchangeWave, 2)} label="a_0 with the W boson" tone="emerald" />
          <DemoStat value={`${Math.round(breakdown)} GeV`} label="where Fermi’s theory breaks unitarity" tone="rose" />
        </div>
        <DemoCallout tone={contactWave > 0.5 ? 'rose' : error < 0.01 ? 'emerald' : 'violet'}>
          {error < 0.01 && (
            <>
              At {energyText(logE + 9)} the two descriptions differ by {sig(error, 2)}: about{' '}
              {error < 1e-4 ? 'one part in ' + sig(1 / error, 1) : sig(error * 100, 1) + ' per cent'}. Every weak decay of
              a nucleus, a muon or a pion happens here, which is why Fermi’s theory of 1934 served for half a century
              with no W boson in it.
            </>
          )}
          {error >= 0.01 && energy < WEAK.mW && (
            <>
              At {energyText(logE + 9)} the contact theory is off by {sig(error * 100, 2)} per cent, and the error
              grows as the square of the energy. The correction is itself predicted: it is the first term in an
              expansion in (Q/M<sub>W</sub>)<sup>2</sup>, and measuring it would tell you the W mass before you had
              the energy to make a W.
            </>
          )}
          {energy >= WEAK.mW && contactWave <= 0.5 && (
            <>
              Above the W mass the contact theory is wrong by a factor of {sig(1 + error, 2)}. The exchanged W can no
              longer be treated as a point: the full amplitude falls as 1/Q<sup>2</sup> while Fermi’s stays constant.
            </>
          )}
          {contactWave > 0.5 && (
            <>
              Fermi’s theory now gives a<sub>0</sub> = {fixed(contactWave, 2)}, more than quantum mechanics allows for
              any scattering process: probabilities would add up to more than one. The theory announces its own
              failure by {Math.round(breakdown)} GeV at the latest. Something new had to appear below that energy, and
              the W boson, found at CERN in 1983, weighs {fixed(WEAK.mW, 1)} GeV.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Natural units, ħ = c = 1. Emerald is the full theory, with the W propagator g<sup>2</sup>/(8(Q<sup>2</sup> +
          M<sub>W</sub>
          <sup>2</sup>)) at spacelike momentum transfer Q; dashed teal is the low-energy contact theory, the constant G
          <sub>F</sub>/√2 = g<sup>2</sup>/(8M<sub>W</sub>
          <sup>2</sup>). With g = {WEAK.g} and M<sub>W</sub> = {fixed(WEAK.mW, 2)} GeV that formula gives G<sub>F</sub> ={' '}
          {sig(fermiConstantFrom(), 4)} GeV<sup>−2</sup> at tree level, against the measured {sig(WEAK.fermiConstant, 5)}.
          The one slider sets Q on the left and √s on the right. The partial wave is for ν<sub>μ</sub> e → μ ν
          <sub>e</sub> with lepton masses neglected, a<sub>0</sub> = G<sub>F</sub> s/(2√2 π) in the contact theory,
          normalised so that unitarity requires |Re a<sub>0</sub>| ≤ ½; the looser condition |a<sub>0</sub>| ≤ 1 gives{' '}
          {Math.round(unitarityScale(1))} GeV. This demo evaluates formulas; nothing is simulated.
        </DemoNote>
        <SourceList sources={[...UNITARITY_SOURCES, ...WEAK.sources]} />
      </div>
    </div>
  );
}
