'use client';

import React, { useMemo, useState } from 'react';
import { PLANCK_ENERGY_GEV } from '@/lib/loop-quantum-gravity/constants';
import { GAMMA_RAY_BURSTS, energyScaleBound } from '@/lib/loop-quantum-gravity/phenomenology';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

const SVG_W = 620;
const ROW_H = 54;
const TOP_PAD = 34;
const BOTTOM_PAD = 46;
const AXIS_X0 = 132;
const AXIS_X1 = SVG_W - 24;

/** The plotted range of E_QG, as log10 of GeV. */
const LOG_MIN = 8;
const LOG_MAX = 22.5;

const SVG_H = TOP_PAD + GAMMA_RAY_BURSTS.length * ROW_H + BOTTOM_PAD;

const LOG_PLANCK = Math.log10(PLANCK_ENERGY_GEV);

type Mode = 1 | 2 | 'both';

function xOf(logE: number): number {
  const clamped = Math.max(LOG_MIN, Math.min(LOG_MAX, logE));
  return AXIS_X0 + ((clamped - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (AXIS_X1 - AXIS_X0);
}

function formatGeV(e: number): string {
  const exponent = Math.floor(Math.log10(e));
  const mantissa = e / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent}`;
}

function formatSeconds(t: number): string {
  if (t >= 0.01 && t < 1000) return `${t.toPrecision(3)} s`;
  return `${t.toExponential(2)} s`;
}

const AXIS_TICKS = [8, 10, 12, 14, 16, 18, 20, 22];

const ORDER_COLOUR: Record<1 | 2, string> = { 1: '#34d399', 2: '#fbbf24' };

/**
 * What the gamma-ray bursts actually bound.
 *
 * Seeing a photon of energy E from redshift z arrive within some window of the
 * rest of a burst puts a floor under the energy scale E_QG at which a modified
 * dispersion relation could switch on: any smaller scale would have produced a
 * delay someone would have noticed. Running that inversion over the four bursts
 * gives the real state of the field. At linear order the bounds sit above the
 * Planck energy, which is the headline result. At quadratic order the same data
 * bound E_QG only around 10^10 to 10^11 GeV, eight decades below the Planck
 * energy, so the quadratic case is wide open and will stay open.
 *
 * The dominant systematic is not the photon energies but the arrival window:
 * nobody knows how long a burst takes to emit its highest-energy photons
 * intrinsically, so the tolerance is an astrophysical assumption. The slider
 * exposes exactly how much the bound moves when that assumption moves.
 */
export function ConstraintLadder({ className = '' }: { className?: string }) {
  const [mode, setMode] = useState<Mode>(1);
  const [selected, setSelected] = useState(0);
  /** Decades by which the selected burst's arrival tolerance is rescaled. */
  const [toleranceShift, setToleranceShift] = useState(0);

  const rows = useMemo(
    () =>
      GAMMA_RAY_BURSTS.map((burst, i) => {
        const tolerance =
          i === selected ? burst.toleranceSeconds * 10 ** toleranceShift : burst.toleranceSeconds;
        return {
          burst,
          tolerance,
          adjusted: i === selected && toleranceShift !== 0,
          bound1: energyScaleBound(burst.photonEnergyGeV, burst.z, tolerance, 1),
          bound2: energyScaleBound(burst.photonEnergyGeV, burst.z, tolerance, 2),
        };
      }),
    [selected, toleranceShift]
  );

  const active = rows[selected];
  const orders: (1 | 2)[] = mode === 'both' ? [1, 2] : [mode];

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {(['1', '2', 'both'] as const).map((m) => {
          const value: Mode = m === 'both' ? 'both' : (Number(m) as 1 | 2);
          return (
            <ToggleButton pressed={mode === value} onPressedChange={() => setMode(value)} key={m}>
              {m === 'both' ? 'both orders' : `order n = ${m}`}
            </ToggleButton>
          );
        })}
        <span className="ml-auto text-[11px] font-mono text-gray-500">
          lower bound on E<sub>QG</sub>, GeV
        </span>
      </div>

      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="w-full rounded-md"
        style={{ background: '#0a0a1a' }}
        role="img"
        aria-label="Lower bounds on the quantum-gravity energy scale from four gamma-ray bursts"
      >
        {/* Decade gridlines. */}
        {AXIS_TICKS.map((t) => (
          <g key={t}>
            <line
              x1={xOf(t)}
              y1={TOP_PAD - 12}
              x2={xOf(t)}
              y2={SVG_H - BOTTOM_PAD + 6}
              stroke="rgba(71,85,105,0.35)"
              strokeWidth={1}
            />
            <text
              x={xOf(t)}
              y={SVG_H - BOTTOM_PAD + 22}
              fill="rgba(148,163,184,0.75)"
              fontSize={10}
              fontFamily="ui-monospace, monospace"
              textAnchor="middle"
            >
              <SvgMathText>{`10^{${t}}`}</SvgMathText>
            </text>
          </g>
        ))}

        {/* The Planck energy, the line that matters. */}
        <line
          x1={xOf(LOG_PLANCK)}
          y1={TOP_PAD - 18}
          x2={xOf(LOG_PLANCK)}
          y2={SVG_H - BOTTOM_PAD + 6}
          stroke="#f472b6"
          strokeWidth={1.6}
          strokeDasharray="5 4"
        />
        <text
          x={xOf(LOG_PLANCK) - 6}
          y={TOP_PAD - 22}
          fill="#f9a8d4"
          fontSize={10}
          fontFamily="ui-monospace, monospace"
          textAnchor="end"
        >
          Planck energy {formatGeV(PLANCK_ENERGY_GEV)} GeV
        </text>

        {rows.map((row, i) => {
          const yTop = TOP_PAD + i * ROW_H;
          const isSelected = i === selected;
          return (
            <g key={row.burst.name} onClick={() => setSelected(i)} style={{ cursor: 'pointer' }}>
              <rect
                x={4}
                y={yTop - 4}
                width={SVG_W - 8}
                height={ROW_H - 6}
                fill={isSelected ? 'rgba(16,185,129,0.08)' : 'transparent'}
                stroke={isSelected ? 'rgba(16,185,129,0.35)' : 'transparent'}
                rx={6}
              />
              <text
                x={12}
                y={yTop + 16}
                fill={isSelected ? '#6ee7b7' : '#cbd5e1'}
                fontSize={11}
                fontFamily="ui-monospace, monospace"
              >
                {row.burst.name}
              </text>
              <text
                x={12}
                y={yTop + 31}
                fill="rgba(148,163,184,0.7)"
                fontSize={9.5}
                fontFamily="ui-monospace, monospace"
              >
                z {row.burst.z}, {row.burst.photonEnergyGeV} GeV
              </text>
              <text
                x={12}
                y={yTop + 44}
                fill={row.adjusted ? '#fbbf24' : 'rgba(148,163,184,0.55)'}
                fontSize={9.5}
                fontFamily="ui-monospace, monospace"
              >
                ±{formatSeconds(row.tolerance)}
              </text>

              {orders.map((n, k) => {
                const bound = n === 1 ? row.bound1 : row.bound2;
                const barY =
                  orders.length === 1 ? yTop + 18 : yTop + 10 + k * 18;
                const xEnd = xOf(Math.log10(bound));
                return (
                  <g key={n}>
                    <line
                      x1={AXIS_X0}
                      y1={barY}
                      x2={xEnd}
                      y2={barY}
                      stroke={ORDER_COLOUR[n]}
                      strokeWidth={orders.length === 1 ? 9 : 7}
                      strokeLinecap="butt"
                      opacity={0.75}
                    />
                    <circle cx={xEnd} cy={barY} r={4} fill={ORDER_COLOUR[n]} />
                    <text
                      x={Math.min(xEnd + 9, SVG_W - 6)}
                      y={barY + 3.5}
                      fill={ORDER_COLOUR[n]}
                      fontSize={9.5}
                      fontFamily="ui-monospace, monospace"
                      textAnchor={xEnd > SVG_W - 110 ? 'end' : 'start'}
                    >
                      {formatGeV(bound)}
                      {orders.length > 1 ? `  (n=${n})` : ''}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        <text
          x={12}
          y={SVG_H - 10}
          fill="rgba(148,163,184,0.6)"
          fontSize={9.5}
          fontFamily="ui-monospace, monospace"
        >
          bars run from the bottom of the plotted range to the excluded-below bound
        </text>
      </svg>

      <div className="mt-3">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-32">
            {active.burst.name} window
          </span>
          <RangeInput
            min={-1}
            max={1.5}
            step={0.05}
            value={toleranceShift}
            onChange={(e) => setToleranceShift(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-24 text-right">{formatSeconds(active.tolerance)}</span>
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setToleranceShift(0)}>
            reset to published window
          </ActionButton>
          <span className="text-[11px] text-gray-500">
            click a burst in the chart to move the slider onto it
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">n = 1 bound</div>
          <div className="text-emerald-300">{formatGeV(active.bound1)} GeV</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">in Planck units</div>
          <div
            className={active.bound1 >= PLANCK_ENERGY_GEV ? 'text-emerald-300' : 'text-amber-300'}
          >
            {(active.bound1 / PLANCK_ENERGY_GEV).toPrecision(3)} E<sub>P</sub>
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">n = 2 bound</div>
          <div className="text-amber-300">{formatGeV(active.bound2)} GeV</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">in Planck units</div>
          <div className="text-amber-300">
            {(active.bound2 / PLANCK_ENERGY_GEV).toExponential(2)} E<sub>P</sub>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-md border border-rose-800/70 bg-rose-950/30 px-3 py-2.5">
        <div className="text-[10px] uppercase tracking-wide text-rose-300 font-semibold">
          read this before quoting the numbers
        </div>
        <p className="mt-1 text-xs text-rose-100/80 leading-relaxed">
          These are bounds on a phenomenological dispersion relation, not on loop quantum gravity.
          The theory does not unambiguously predict linear-in-energy Lorentz violation; some model
          calculations produce it, others argue that local Lorentz invariance survives quantum
          geometry, since a discrete operator spectrum is not the same thing as a preferred frame.
          A bound above the Planck energy closes off a class of ideas that quantum gravity might
          have produced. It does not test the theory in this module.
        </p>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Two things to notice. First, the n = 1 bars cross the Planck line and the n = 2 bars do
        not come within eight decades of it, because a quadratic suppression throws away almost
        all of the lever arm that billions of light years bought. Second, drag the window slider:
        a factor of ten in the assumed arrival window moves the linear bound by a factor of ten
        and the quadratic bound by only its square root. The astrophysics of how a burst emits its
        hardest photons, which nobody has nailed down, is the limiting uncertainty in the whole
        programme.
      </p>
    </div>
  );
}
