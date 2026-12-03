'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import {
  ATMOSPHERIC_SPLITTING,
  COSMOLOGY,
  HIGGS_MASS,
  HIGGS_VEV,
  PLANCK_MASS,
  WEINBERG_SOURCE,
  darkEnergyScale,
  higgsFineTuning,
  higgsMassCorrection,
  minimumNeutrinoMass,
  naiveVacuumScale,
  neutrinoMass,
  seesawScale,
  vacuumEnergyMismatch,
} from '@/lib/qft/state-of-play';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { SourceList, energyText, tenTo } from './shared';

/**
 * One heavy scale Λ, three consequences: the neutrino mass it would give
 * through the dimension-five term (which works), and the vacuum energy and
 * Higgs mass that naive estimates say it should give (which do not).
 */

const X_RANGE: [number, number] = [3, 19];

export function HeavyScalePanel() {
  const [logScale, setLogScale] = useState(14.8);
  const scale = 10 ** logScale;
  const mass = neutrinoMass(scale);
  const floor = minimumNeutrinoMass();
  const best = seesawScale(floor);
  const measuredVacuum = darkEnergyScale();
  const mismatch = vacuumEnergyMismatch(scale);
  const tuning = higgsFineTuning(scale);
  const fits = mass >= floor / 3 && mass <= floor * 20;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, [-6.5, 11.5], { left: 52, right: 14, top: 24, bottom: 40 });
      drawAxes(ctx, plot, width < 460 ? [3, 7, 11, 15, 19] : [3, 5, 7, 9, 11, 13, 15, 17, 19], [-6, -3, 0, 3, 6, 9], {
        xLabel: 'scale Λ of the new physics (GeV)',
        fmtX: (v) => `10^${v}`,
        fmtY: (v) => ['1 μeV', '1 meV', '1 eV', '1 keV', '1 MeV', '1 GeV'][(v + 6) / 3],
      });
      label(ctx, 'neutrino mass from the dimension-five term', plot.left + 2, 11, INK.text);
      const y = Math.log10(floor);
      drawCurve(ctx, plot, [[X_RANGE[0], y], [X_RANGE[1], y]], INK.sampled, 2);
      label(ctx, 'measured: at least one neutrino is this heavy', plot.left + 6, plot.y(y) + 12, INK.sampled);
      drawCurve(
        ctx,
        plot,
        [X_RANGE[0], X_RANGE[1]].map((x) => [x, Math.log10(neutrinoMass(10 ** x))] as [number, number]),
        INK.exact,
        2.5,
      );
      label(ctx, 'm = v²/2Λ', plot.x(6.3), plot.y(Math.log10(neutrinoMass(10 ** 6.3))) - 12, INK.exact);
      verticalMarker(ctx, plot, Math.log10(best), INK.sampled, [3, 4]);
      verticalMarker(ctx, plot, Math.log10(PLANCK_MASS), INK.uv, [3, 4]);
      label(ctx, 'Planck', plot.x(Math.log10(PLANCK_MASS)) - 5, plot.top + 10, INK.uv, 'right');
      verticalMarker(ctx, plot, logScale, INK.accent, [2, 3]);
      disc(ctx, plot.x(logScale), plot.y(Math.log10(mass)), 5, INK.exact);
    },
    [logScale],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[280px] w-full"
          role="img"
          aria-label={`Neutrino mass against the scale of new physics on logarithmic axes: a falling straight line, crossing the measured minimum of ${fixed(floor, 3)} eV at ${sig(best, 2)} GeV. At the chosen scale of ${energyText(logScale + 9)} the mass would be ${sig(mass, 2)} eV.`}
        />
      </div>
      <div className="space-y-4 border-t p-4">
        <LabeledSlider
          label="Scale Λ at which the Standard Model gives way"
          value={logScale}
          displayValue={energyText(logScale + 9)}
          min={3}
          max={19}
          step={0.1}
          onValueChange={setLogScale}
          tone="fuchsia"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(mass, 2)} eV`} label="neutrino mass v^2/2Λ, coefficient one" tone={fits ? 'emerald' : 'amber'} />
          <DemoStat value={`${sig(best, 2)} GeV`} label={`the Λ that gives the measured ${fixed(floor, 4)} eV`} tone="emerald" />
          <DemoStat
            value={mismatch > 0 ? `${tenTo(Math.round(mismatch))} × too big` : 'small enough'}
            label="naive vacuum energy density Λ^4/16π^2 against the measured one"
            alarming={mismatch > 1}
          />
          <DemoStat
            value={tuning > 1.5 ? `1 part in ${sig(tuning, 2)}` : 'none needed'}
            label="cancellation needed to keep the Higgs boson at 125 GeV"
            alarming={tuning > 100}
            tone="amber"
          />
        </div>
        <DemoCallout tone={fits ? 'emerald' : 'violet'}>
          {fits ? (
            <>
              <strong>Where the logic works.</strong> The Standard Model’s fields allow exactly one extra term
              suppressed by a single power of Λ (Weinberg, 1979), and all it does is give neutrinos a mass v
              <sup>2</sup>/2Λ. Neutrinos do have masses, and at Λ = {energyText(logScale + 9)} the term gives{' '}
              {sig(mass, 2)} eV, the size observed. The smallness of neutrino masses is then a measurement of a very
              high scale, near {sig(best, 1)} GeV if the coefficient is of order one.
            </>
          ) : mass > floor ? (
            <>
              With Λ = {energyText(logScale + 9)} and a coefficient of order one, neutrinos would weigh {sig(mass, 2)}{' '}
              eV, {sig(mass / floor, 2)} times the observed scale. Either the new physics is much further up, or its
              coefficient is small. Slide towards 10<sup>15</sup> GeV.
            </>
          ) : (
            <>
              With Λ = {energyText(logScale + 9)} the term gives only {sig(mass, 2)} eV, less than the{' '}
              {fixed(floor, 3)} eV that oscillation experiments require of at least one neutrino. The scale behind
              neutrino masses cannot be this high unless the coefficient is large.
            </>
          )}
        </DemoCallout>
        <DemoCallout tone="rose">
          <strong>Where the same logic fails: two open puzzles.</strong> Heavy physics at Λ should also feed the two
          parameters that are not protected by any symmetry. The vacuum energy density should be of order Λ
          <sup>4</sup>; the measured dark-energy density is ({fixed(measuredVacuum * 1e12, 1)} meV)<sup>4</sup>, and
          for Λ = {energyText(logScale + 9)} the naive estimate is ({energyText(Math.log10(naiveVacuumScale(scale)) + 9)})
          <sup>4</sup>
          {mismatch > 1 ? (
            <>
              , too large by a factor of about {tenTo(Math.round(mismatch))}
            </>
          ) : (
            <>, which would be acceptable</>
          )}
          ; at the Planck scale the factor is {tenTo(Math.round(vacuumEnergyMismatch(PLANCK_MASS)))}. And the Higgs
          mass squared should receive corrections of order Λ<sup>2</sup>: the top-quark loop alone gives (
          {energyText(Math.log10(Math.sqrt(higgsMassCorrection(scale))) + 9)})<sup>2</sup>
          {tuning > 1.5 ? (
            <>
              , which something must cancel to one part in {sig(tuning, 2)} to leave {fixed(HIGGS_MASS, 0)} GeV
            </>
          ) : (
            <>, no larger than the mass itself</>
          )}
          . Nobody knows why either number is small. These are estimates of what would be natural, not predictions
          that failed a test.
        </DemoCallout>
        <DemoNote>
          Conventions: the term is (LH)(LH)/Λ with the Higgs field’s vacuum value ⟨H⟩ = v/√2 and v ={' '}
          {fixed(HIGGS_VEV, 1)} GeV, so m = v<sup>2</sup>/2Λ. The lime line is √Δm<sup>2</sup> for the atmospheric
          splitting Δm<sup>2</sup> = {sig(ATMOSPHERIC_SPLITTING.value, 4)} eV<sup>2</sup>: at least one neutrino is at
          least that heavy. The vacuum estimate is the zero-point energy of one massless field with its modes cut off
          at Λ, Λ<sup>4</sup>/16π<sup>2</sup>; the measured density uses H<sub>0</sub> = {COSMOLOGY.hubble} km/s/Mpc and
          a dark-energy fraction of {fixed(1 - COSMOLOGY.matterFraction, 3)}. The Higgs estimate is 3y<sub>t</sub>
          <sup>2</sup>Λ<sup>2</sup>/8π<sup>2</sup> with the top quark’s coupling y<sub>t</sub> ≈ 1.
        </DemoNote>
        <SourceList
          sources={[
            WEINBERG_SOURCE,
            { citation: ATMOSPHERIC_SPLITTING.citation, url: ATMOSPHERIC_SPLITTING.url },
            { citation: COSMOLOGY.citation, url: COSMOLOGY.url },
          ]}
        />
      </div>
    </div>
  );
}
