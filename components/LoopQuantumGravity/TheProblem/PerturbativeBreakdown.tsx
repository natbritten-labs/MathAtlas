'use client';

import React, { useState } from 'react';
import { PLANCK_ENERGY_GEV } from '@/lib/loop-quantum-gravity/constants';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/** Fermi's constant, GeV^-2. */
const FERMI_CONSTANT = 1.1663787e-5;
/** Fine structure constant. */
const ALPHA = 1 / 137.035999;

type TheoryId = 'qed' | 'fermi' | 'gravity';

interface Theory {
  id: TheoryId;
  name: string;
  coupling: string;
  /** Mass dimension of the coupling that multiplies each extra loop. */
  dimension: number;
  /** The dimensionless loop expansion parameter at energy E (GeV). */
  expansion: (energyGeV: number) => number;
  /** Energy at which the expansion parameter reaches one, in GeV. */
  breakdown: number | null;
  renormalizable: boolean;
  verdict: string;
  counterterms: { order: string; needs: string; note: string }[];
}

const THEORIES: Theory[] = [
  {
    id: 'qed',
    name: 'Quantum electrodynamics',
    coupling: 'α ≈ 1/137',
    dimension: 0,
    expansion: () => ALPHA,
    breakdown: null,
    renormalizable: true,
    verdict:
      'The coupling is a pure number, so every loop costs the same small factor. Three counterterms absorb every infinity at every order, forever.',
    counterterms: [
      { order: '1 loop', needs: 'δm, δe, δZ', note: 'the same three constants' },
      { order: '2 loops', needs: 'δm, δe, δZ', note: 'still the same three' },
      { order: 'n loops', needs: 'δm, δe, δZ', note: 'always the same three' },
    ],
  },
  {
    id: 'fermi',
    name: 'Fermi theory of beta decay',
    coupling: 'G_F ≈ 1.17e-5 GeV⁻²',
    dimension: -2,
    expansion: (e) => FERMI_CONSTANT * e * e,
    breakdown: 1 / Math.sqrt(FERMI_CONSTANT),
    renormalizable: false,
    verdict:
      'A dimensionful coupling, so each loop costs G_F E² and the series dies around 300 GeV. The theory was not wrong, it was incomplete: the W boson showed up below the breakdown scale and cured it.',
    counterterms: [
      { order: '1 loop', needs: 'dimension-8 operator', note: 'a new constant' },
      { order: '2 loops', needs: 'dimension-10 operator', note: 'another new constant' },
      { order: 'n loops', needs: 'dimension-(6+2n)', note: 'a new constant every order' },
    ],
  },
  {
    id: 'gravity',
    name: 'Quantised general relativity',
    coupling: 'G = 1/M_P² ≈ 6.7e-39 GeV⁻²',
    dimension: -2,
    expansion: (e) => (e / PLANCK_ENERGY_GEV) ** 2,
    breakdown: PLANCK_ENERGY_GEV,
    renormalizable: false,
    verdict:
      'Structurally identical to Fermi theory, with the breakdown pushed out to 10¹⁹ GeV. The superficial degree of divergence is 2 + 2L, so loop L needs a counterterm with 2L + 2 derivatives — a fresh curvature invariant every single order.',
    counterterms: [
      {
        order: '1 loop',
        needs: 'R², R_μν R^μν',
        note: "vanishes on shell for pure gravity ('t Hooft & Veltman, 1974) — but not once matter is present",
      },
      {
        order: '2 loops',
        needs: 'R³ (the Weyl cube)',
        note: 'coefficient 209/2880 in units of (4π)⁻⁴, and it is not zero (Goroff & Sagnotti, 1986)',
      },
      {
        order: 'n loops',
        needs: 'R^(n+1)',
        note: 'infinitely many undetermined constants, so no predictions',
      },
    ],
  },
];

const LOOP_ORDERS = [0, 1, 2, 3, 4, 5, 6];

function formatSmall(value: number): string {
  if (value === 0) return '0';
  if (value >= 1e-3 && value < 1e4) return value.toPrecision(3);
  return value.toExponential(2);
}

function formatEnergy(gev: number): string {
  if (gev < 1e4) return `${gev.toPrecision(3)} GeV`;
  const exponent = Math.floor(Math.log10(gev));
  return `10^${exponent} GeV`;
}

const ENERGY_MARKS: { label: string; gev: number }[] = [
  { label: 'beta decay', gev: 1e-3 },
  { label: 'LHC', gev: 1.4e4 },
  { label: 'GUT scale', gev: 1e16 },
  { label: 'Planck', gev: PLANCK_ENERGY_GEV },
];

/**
 * Why "just quantise it like everything else" fails.
 *
 * Perturbation theory works when each extra loop costs a small dimensionless
 * number. If the coupling carries mass dimension, that number has to be built
 * out of the energy, and the series eventually stops converging. Gravity and
 * Fermi's old theory of beta decay have the identical disease; the difference is
 * that Fermi's breakdown scale was reachable and the cure turned out to be a new
 * particle. Nobody knows what gravity's cure is, and the scale is 10^19 GeV.
 */
export function PerturbativeBreakdown({ className = '' }: { className?: string }) {
  const [theoryId, setTheoryId] = useState<TheoryId>('gravity');
  const [logEnergy, setLogEnergy] = useState(4);

  const theory = THEORIES.find((t) => t.id === theoryId)!;
  const energy = 10 ** logEnergy;
  const g = theory.expansion(energy);
  const diverging = g >= 1;

  // Bar length on a log scale spanning 24 decades below 1.
  const barFraction = (value: number) => {
    if (value <= 0) return 0;
    const decades = Math.log10(value);
    return Math.max(0.004, Math.min(1, (decades + 24) / 24));
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {THEORIES.map((t) => (
          <ToggleButton
            pressed={theoryId === t.id}
            onPressedChange={() => setTheoryId(t.id)}
            key={t.id}
          >
            {t.id === 'qed' ? 'QED' : t.id === 'fermi' ? 'Fermi theory' : 'gravity'}
          </ToggleButton>
        ))}
        <span className="ml-auto text-[11px] font-mono text-gray-500"><MathText>{theory.coupling}</MathText></span>
      </div>

      <label className="flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-16">energy</span>
        <RangeInput
          min={-3}
          max={20}
          step={0.1}
          value={logEnergy}
          onChange={(e) => setLogEnergy(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-24 text-right"><MathText>{formatEnergy(energy)}</MathText></span>
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        {ENERGY_MARKS.map((mark) => (
          <ActionButton onClick={() => setLogEnergy(Math.log10(mark.gev))} key={mark.label}>
            <MathText>{mark.label}</MathText>
          </ActionButton>
        ))}
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs text-gray-400">
            size of the L-loop term in the amplitude
          </span>
          <span
            className={`text-xs font-mono ${diverging ? 'text-red-400' : 'text-emerald-300'}`}
          >
            expansion parameter = <MathText>{formatSmall(g)}</MathText>
          </span>
        </div>
        <div className="space-y-1.5">
          {LOOP_ORDERS.map((L) => {
            const term = g ** L;
            const fraction = barFraction(term);
            return (
              <div key={L} className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-gray-500 w-14 shrink-0">
                  {L} loop{L === 1 ? ' ' : 's'}
                </span>
                <div className="flex-1 h-3.5 bg-gray-800 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      term >= 1 ? 'bg-red-500' : term > 0.1 ? 'bg-orange-400' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${fraction * 100}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-gray-400 w-20 text-right shrink-0">
                  <MathText>{formatSmall(term)}</MathText>
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-gray-500">
          <MathText>{diverging
            ? 'Every term is at least as big as the one before it. There is no leading order, so there is no prediction.'
            : theory.breakdown === null
              ? 'The bars shrink at the same rate no matter how hard you hit it. This series never stops making sense.'
              : `The bars shrink for now. They stop shrinking at ${formatEnergy(theory.breakdown)}.`}</MathText>
        </p>
      </div>

      <div className="mt-5 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
        <div className="text-xs text-gray-400 mb-2">
          new constants you must measure to absorb the infinities
        </div>
        <div className="space-y-1.5">
          {theory.counterterms.map((row) => (
            <div key={row.order} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="font-mono text-[11px] text-gray-500 w-16 shrink-0">
                <MathText>{row.order}</MathText>
              </span>
              <span
                className={`font-mono text-xs ${
                  theory.renormalizable ? 'text-emerald-300' : 'text-orange-300'
                }`}
              >
                <MathText>{row.needs}</MathText>
              </span>
              <span className="text-[11px] text-gray-500"><MathText>{row.note}</MathText></span>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed"><MathText>{theory.verdict}</MathText></p>
    </div>
  );
}
