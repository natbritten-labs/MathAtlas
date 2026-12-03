'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  C_LIGHT,
  G_NEWTON,
  H_BAR,
  PLANCK_ENERGY_GEV,
} from '@/lib/loop-quantum-gravity/constants';
import { areaGap, areaSpectrum } from '@/lib/loop-quantum-gravity/spectra';
import { hawkingTemperature } from '@/lib/loop-quantum-gravity/black-hole';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const CANVAS_W = 620;
const CANVAS_H = 320;
const PAD_L = 52;
const PAD_R = 16;
const PAD_T = 22;
const PAD_B = 44;
const PLOT_W = CANVAS_W - PAD_L - PAD_R;
const PLOT_H = CANVAS_H - PAD_T - PAD_B;

/** The spectrum is drawn out to this many units of the Hawking temperature. */
const X_MAX = 8;
const J_MAX = 4;

/** Derived from the library's constants rather than typed in. */
const PLANCK_MASS_KG = Math.sqrt((H_BAR * C_LIGHT) / G_NEWTON);
const PLANCK_ENERGY_EV = PLANCK_ENERGY_GEV * 1e9;
/** Boltzmann's constant in eV/K, the one conversion the library does not carry. */
const BOLTZMANN_EV_PER_K = 8.617333262e-5;
const SOLAR_MASS_KG = 1.98847e30;
/** CMB temperature in kelvin: below this a hole absorbs more than it radiates. */
const T_CMB = 2.72548;

/**
 * The mass, in kilograms, at which the Hawking temperature equals the CMB
 * temperature. T = 1/(8 pi M) in Planck units, so M = 1/(8 pi T), and heavier
 * holes than this are net absorbers today.
 */
const CMB_BALANCE_KG =
  (1 / (8 * Math.PI * ((T_CMB * BOLTZMANN_EV_PER_K) / PLANCK_ENERGY_EV))) * PLANCK_MASS_KG;

interface Preset {
  id: string;
  label: string;
  area: number;
}

/** Horizon area in Planck areas for a hole of the given mass in kilograms. */
function areaFromKilograms(kg: number): number {
  const m = kg / PLANCK_MASS_KG;
  return 16 * Math.PI * m * m;
}

/**
 * The energy released when the horizon loses `deltaArea` Planck areas.
 *
 * M = sqrt(A / 16 pi), so the exact difference M(A) - M(A - dA) is
 * dA / (4 sqrt(pi) (sqrt(A) + sqrt(A - dA))), a form that stays accurate for
 * astrophysical areas where the naive difference of two square roots would
 * cancel to nothing in double precision.
 */
function emittedEnergy(area: number, deltaArea: number): number {
  if (deltaArea >= area) return NaN;
  return deltaArea / (4 * Math.sqrt(Math.PI) * (Math.sqrt(area) + Math.sqrt(area - deltaArea)));
}

function exponential(x: number, digits = 2): string {
  if (!Number.isFinite(x) || x === 0) return '0';
  const exponent = Math.floor(Math.log10(Math.abs(x)));
  return `${(x / 10 ** exponent).toFixed(digits)}e${exponent}`;
}

function formatKelvin(k: number): string {
  if (k > 1e-3 && k < 1e6) return `${k.toPrecision(3)} K`;
  return `${exponential(k)} K`;
}

function formatEnergyEv(ev: number): string {
  if (ev > 1e-3 && ev < 1e6) return `${ev.toPrecision(3)} eV`;
  return `${exponential(ev)} eV`;
}

/**
 * What a quantised horizon would do as it evaporates.
 *
 * If the area operator has a discrete spectrum then a black hole cannot shrink
 * continuously. It steps between area eigenvalues, and each step releases a
 * definite energy, so the emitted radiation should be a set of lines rather than
 * a smooth blackbody. The idea goes back to Bekenstein and Mukhanov, and loop
 * quantum gravity supplies the spectrum it needs. The arithmetic has a striking
 * consequence: because both the emitted energy and the Hawking temperature fall
 * like one over the square root of the area, the line positions measured in
 * units of the temperature do not depend on the mass at all. Sliding the mass
 * moves nothing in these units. What does wash the structure out is everything
 * else: transitions that move several punctures at once fill the gaps between
 * lines, any finite resolving power smears them together, the greybody factors
 * that the smooth curve here omits reshape the envelope, and for any
 * astrophysical hole the absolute energies are far below anything detectable and
 * the temperature is far below the microwave background, so the hole is
 * absorbing rather than radiating. Present this as suggestive. It is not a
 * prediction anyone can currently test.
 */
export function DiscreteEvaporation({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gap = areaGap();

  const [area, setArea] = useState(60 * gap);
  const [maxChanged, setMaxChanged] = useState(2);
  const [logResolvingPower, setLogResolvingPower] = useState(2.6);
  const [playing, setPlaying] = useState(false);

  const resolvingPower = 10 ** logResolvingPower;

  const presets: Preset[] = useMemo(
    () => [
      { id: 'tiny', label: 'ten quanta', area: 10 * gap },
      { id: 'planck', label: 'a Planck-mass hole', area: 16 * Math.PI },
      { id: 'gram', label: 'one gram', area: areaFromKilograms(1e-3) },
      { id: 'asteroid', label: 'a 10^12 kg hole', area: areaFromKilograms(1e12) },
      { id: 'solar', label: 'one solar mass', area: areaFromKilograms(SOLAR_MASS_KG) },
    ],
    [gap]
  );

  const areaMin = gap;
  const areaMax = areaFromKilograms(SOLAR_MASS_KG);
  const logArea = Math.log10(area);

  /** The area a hole can lose in one transition, if at most `maxChanged` punctures go. */
  const deltas = useMemo(() => {
    const levels = areaSpectrum(maxChanged, J_MAX);
    const out: number[] = [];
    let previous = -1;
    for (const level of levels) {
      // Merge exact degeneracies, which do occur: four spin 1/2 punctures and one
      // spin 3 puncture carry precisely the same area.
      if (level.area - previous > 1e-9) out.push(level.area);
      previous = level.area;
    }
    return out;
  }, [maxChanged]);

  const temperature = hawkingTemperature(area);
  const mass = Math.sqrt(area / (16 * Math.PI));
  const massKg = mass * PLANCK_MASS_KG;
  const temperatureK = (temperature * PLANCK_ENERGY_EV) / BOLTZMANN_EV_PER_K;
  const punctureCount = area / gap;

  const lines = useMemo(() => {
    const out: { omega: number; x: number }[] = [];
    for (const d of deltas) {
      const omega = emittedEnergy(area, d);
      if (!Number.isFinite(omega)) continue;
      const x = omega / temperature;
      if (x > X_MAX) break;
      out.push({ omega, x });
    }
    return out;
  }, [deltas, area, temperature]);

  const fundamental = lines.length > 0 ? lines[0] : null;
  const smallestSpacing = useMemo(() => {
    let best = Infinity;
    for (let i = 1; i < lines.length; i++) best = Math.min(best, lines[i].x - lines[i - 1].x);
    return Number.isFinite(best) ? best : NaN;
  }, [lines]);

  /** Planck's law in the shape used here: energy per unit frequency, greybody factors omitted. */
  const envelope = useMemo(() => {
    const f = (x: number) => (x <= 0 ? 0 : (x * x * x) / (Math.exp(x) - 1));
    // Wien's displacement for this form of the law: the peak sits near x = 2.8214.
    const peak = f(2.8214);
    return (x: number) => f(x) / peak;
  }, []);

  // The shrinking animation: one area quantum at a time.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setArea((a) => {
        const next = a - gap;
        if (next < gap * 1.001) {
          setPlaying(false);
          return gap;
        }
        return next;
      });
    }, 320);
    return () => window.clearInterval(id);
  }, [playing, gap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const xOf = (x: number) => PAD_L + (x / X_MAX) * PLOT_W;
    const yOf = (v: number) => PAD_T + PLOT_H - v * PLOT_H * 0.92;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let x = 0; x <= X_MAX; x += 1) {
      const px = xOf(x);
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      ctx.beginPath();
      ctx.moveTo(px + 0.5, PAD_T);
      ctx.lineTo(px + 0.5, PAD_T + PLOT_H);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.fillText(String(x), px, PAD_T + PLOT_H + 15);
    }
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.fillText(
      'photon energy, in units of the Hawking temperature',
      PAD_L + PLOT_W / 2,
      CANVAS_H - 8
    );
    ctx.save();
    ctx.translate(13, PAD_T + PLOT_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('emitted power, arbitrary units', 0, 0);
    ctx.restore();

    // The smooth Hawking curve.
    ctx.strokeStyle = 'rgba(251,191,36,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let px = 0; px <= PLOT_W; px++) {
      const x = (X_MAX * px) / PLOT_W;
      const y = yOf(envelope(x));
      if (px === 0) ctx.moveTo(PAD_L + px, y);
      else ctx.lineTo(PAD_L + px, y);
    }
    ctx.stroke();

    // The lines, at heights taken from the envelope.
    for (const line of lines) {
      const px = xOf(line.x);
      const h = envelope(line.x);
      ctx.strokeStyle = 'rgba(52,211,153,0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + 0.5, PAD_T + PLOT_H);
      ctx.lineTo(px + 0.5, yOf(h));
      ctx.stroke();
      ctx.fillStyle = '#6ee7b7';
      ctx.beginPath();
      ctx.arc(px, yOf(h), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // What an instrument of the given resolving power would record: the lines
    // convolved with a Gaussian of width omega / R.
    if (lines.length > 0) {
      const observed = new Float64Array(PLOT_W + 1);
      for (const line of lines) {
        const weight = envelope(line.x);
        if (weight <= 0) continue;
        const sigma = Math.max(line.x / resolvingPower, X_MAX / (PLOT_W * 2));
        const norm = 1 / (sigma * Math.sqrt(2 * Math.PI));
        for (let px = 0; px <= PLOT_W; px++) {
          const x = (X_MAX * px) / PLOT_W;
          const z = (x - line.x) / sigma;
          if (Math.abs(z) > 6) continue;
          observed[px] += weight * norm * Math.exp(-0.5 * z * z);
        }
      }
      let peak = 0;
      for (let px = 0; px <= PLOT_W; px++) peak = Math.max(peak, observed[px]);
      if (peak > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let px = 0; px <= PLOT_W; px++) {
          const y = yOf(observed[px] / peak);
          if (px === 0) ctx.moveTo(PAD_L + px, y);
          else ctx.lineTo(PAD_L + px, y);
        }
        ctx.stroke();
      }
    }

    ctx.textAlign = 'left';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(251,191,36,0.9)';
    ctx.fillText('amber: the smooth Hawking blackbody', PAD_L + 8, PAD_T + 12);
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('green: allowed transition energies', PAD_L + 8, PAD_T + 25);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('white: the same lines at the resolving power below', PAD_L + 8, PAD_T + 38);
  }, [lines, envelope, resolvingPower]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-36">horizon area</span>
        <RangeInput
          min={Math.log10(areaMin)}
          max={Math.log10(areaMax)}
          step={0.02}
          value={logArea}
          onChange={(e) => {
            setPlaying(false);
            setArea(10 ** parseFloat(e.target.value));
          }}
          className="flex-1"
        />
        <span className="font-mono w-32 text-right text-emerald-300">
          <MathText>{exponential(area)}</MathText> ℓ<sub>P</sub>²
        </span>
      </label>

      <label className="mt-2 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-36">punctures per transition</span>
        <RangeInput
          min={1}
          max={6}
          step={1}
          value={maxChanged}
          onChange={(e) => setMaxChanged(parseInt(e.target.value, 10))}
          className="flex-1"
        />
        <span className="font-mono w-32 text-right text-emerald-300">at most {maxChanged}</span>
      </label>

      <label className="mt-2 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-36">resolving power ω/δω</span>
        <RangeInput
          min={0.4}
          max={3.4}
          step={0.02}
          value={logResolvingPower}
          onChange={(e) => setLogResolvingPower(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-32 text-right text-emerald-300">
          R = <MathText>{resolvingPower < 100 ? resolvingPower.toFixed(0) : exponential(resolvingPower, 1)}</MathText>
        </span>
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {presets.map((preset) => (
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setArea(preset.area);
            }}
            key={preset.id}
          >
            <MathText>{preset.label}</MathText>
          </ActionButton>
        ))}
        <ActionButton
          onClick={() => {
            if (!playing && area > 40 * gap) setArea(40 * gap);
            setPlaying((p) => !p);
          }}
          className="ml-auto"
        >
          {playing ? 'pause the evaporation' : 'evaporate, one quantum per step'}
        </ActionButton>
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">mass</div>
          <div className="text-gray-200"><MathText>{exponential(massKg)}</MathText> kg</div>
          <div className="text-gray-500 text-[10px]">
            <MathText>{exponential(punctureCount)}</MathText> spin 1/2 punctures
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            Hawking temperature
          </div>
          <div className="text-emerald-300"><MathText>{formatKelvin(temperatureK)}</MathText></div>
          <div
            className={
              temperatureK > T_CMB ? 'text-gray-500 text-[10px]' : 'text-amber-400 text-[10px]'
            }
          >
            {temperatureK > T_CMB ? 'hotter than the CMB' : 'colder than the CMB: it absorbs'}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            fundamental line
          </div>
          <div className="text-emerald-300">
            <MathText>{fundamental ? `${fundamental.x.toFixed(3)} T` : '—'}</MathText>
          </div>
          <div className="text-gray-500 text-[10px]">
            <MathText>{fundamental ? formatEnergyEv(fundamental.omega * PLANCK_ENERGY_EV) : 'no transition'}</MathText>
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            closest pair of lines
          </div>
          <div className={smallestSpacing < 1 / resolvingPower ? 'text-amber-300' : 'text-gray-200'}>
            <MathText>{Number.isFinite(smallestSpacing) ? `${smallestSpacing.toFixed(4)} T` : '—'}</MathText>
          </div>
          <div className="text-gray-500 text-[10px]">{lines.length} lines below {X_MAX} T</div>
        </div>
      </div>

      <div className="mt-2 text-[11px] font-mono text-gray-500">
        one spin 1/2 puncture leaving the horizon costs <MathText>{gap.toFixed(3)}</MathText> ℓ<sub>P</sub>², which is{' '}
        <MathText>{(gap / 4).toFixed(3)}</MathText> T of energy in the large-area limit, independent of the mass
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Drag the mass slider first, and notice that nothing moves. Both the step energy and the
        Hawking temperature fall like one over the square root of the area, so in these units a
        Planck-mass hole and a solar-mass hole have their lines in exactly the same places. That
        scale invariance is what made the Bekenstein and Mukhanov idea interesting. Then drag the
        other two sliders and watch it die. Allowing a transition to move more than one puncture
        fills in line after line, and any finite resolving power smears the survivors into the
        smooth curve underneath. Three further caveats, all of which cut the same way: the line
        heights here are read off the blackbody envelope rather than computed, because the theory
        does not yet supply transition amplitudes; the envelope itself omits greybody factors;
        and for anything heavier than about <MathText>{exponential(CMB_BALANCE_KG, 1)}</MathText> kilograms the
        temperature is below the microwave background, so the hole is growing rather than shining.
        The discrete line spectrum is a suggestion the theory makes, not a measurement anyone is
        close to making.
      </p>
    </div>
  );
}
