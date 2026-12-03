'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PLANCK_ENERGY_GEV } from '@/lib/loop-quantum-gravity/constants';
import {
  GAMMA_RAY_BURSTS,
  HUBBLE_TIME_SECONDS,
  dispersionDelaySeconds,
  dispersionDistanceIntegral,
} from '@/lib/loop-quantum-gravity/phenomenology';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const CANVAS_W = 620;
const CANVAS_H = 400;

/** The race track: burst on the left, Earth on the right. */
const TRACK_Y = 132;
const TRACK_X0 = 76;
const TRACK_X1 = CANVAS_W - 68;
const TRACK_LEN = TRACK_X1 - TRACK_X0;

/** The arrival-window strip at the bottom, drawn in units of the burst tolerance. */
const STRIP_Y = 312;
const STRIP_X0 = 76;
const STRIP_X1 = CANVAS_W - 40;
const STRIP_MID = (STRIP_X0 + STRIP_X1) / 2;
const STRIP_HALF = (STRIP_X1 - STRIP_X0) / 2;
/** How many tolerance-widths fit between the centre of the strip and its edge. */
const STRIP_SPAN = 2.5;

const SECONDS_PER_GYR = 3.1557e16;

/** Log-slider range for the assumed quantum-gravity energy scale, in GeV. */
const LOG_EQG_MIN = 8;
const LOG_EQG_MAX = 24;

function formatSeconds(t: number): string {
  if (t === 0) return '0 s';
  if (t >= 1e-2 && t < 1e4) return `${t.toPrecision(3)} s`;
  const exponent = Math.floor(Math.log10(t));
  const mantissa = t / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} s`;
}

function formatGeV(e: number): string {
  if (e >= 1e-2 && e < 1e4) return `${e.toPrecision(3)} GeV`;
  const exponent = Math.floor(Math.log10(e));
  const mantissa = e / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} GeV`;
}

/**
 * An energy-dependent photon speed, raced across a cosmological baseline.
 *
 * No experiment gets anywhere near the Planck energy, so every proposed test of
 * Planck-scale structure works by amplification: take an effect of relative size
 * (E/E_QG)^n and let it accumulate over billions of years of travel. If the
 * vacuum dispersion relation picks up such a correction, a high-energy photon
 * and a low-energy one released together arrive apart, and the delay grows with
 * the Jacob-Piran distance integral. Gamma-ray bursts supply both halves of the
 * measurement: photons spanning several decades in energy, emitted within
 * seconds of each other, from redshifts of order one.
 *
 * The crucial caveat, which the page states and this demo cannot: the modified
 * dispersion relation is a phenomenological hypothesis. Loop quantum gravity
 * does not unambiguously predict it. What the race constrains is a class of
 * ideas quantum gravity might have produced, not the theory itself.
 */
export function PhotonRace({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(0);
  const phaseRef = useRef(0);

  const [burstIndex, setBurstIndex] = useState(0);
  const [logEnergy, setLogEnergy] = useState(Math.log10(GAMMA_RAY_BURSTS[0].photonEnergyGeV));
  const [logEQG, setLogEQG] = useState(Math.log10(PLANCK_ENERGY_GEV));
  const [order, setOrder] = useState<1 | 2>(1);

  const burst = GAMMA_RAY_BURSTS[burstIndex];
  const energyGeV = 10 ** logEnergy;
  const eQG = 10 ** logEQG;

  /**
   * The distance integrals are Simpson sums over two thousand steps, so they are
   * computed once per interaction rather than once per animation frame. Taking
   * the integral at n = -1 gives the ordinary light-travel time, since the
   * (1+z)^n weight then cancels the redshift factor.
   */
  const { delaySeconds, travelSeconds } = useMemo(
    () => ({
      delaySeconds: dispersionDelaySeconds(energyGeV, burst.z, eQG, order),
      travelSeconds: dispersionDistanceIntegral(burst.z, -1) * HUBBLE_TIME_SECONDS,
    }),
    [energyGeV, burst.z, eQG, order]
  );

  const tolerance = burst.toleranceSeconds;
  const ratio = delaySeconds / tolerance;
  const excluded = ratio > 1;
  const fractionalLag = delaySeconds / travelSeconds;

  /**
   * The true lag is one part in 10^18 or so, which is invisible on any track a
   * screen can draw, so the gap between the two photons is stretched by a
   * bounded monotone function of delay/tolerance. The readouts carry the real
   * numbers; the picture only carries the ordering.
   */
  const visualLag = 0.42 * (1 - 1 / (1 + ratio));

  const draw = useCallback(
    (phase: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // A sprinkle of fixed stars, so the baseline reads as a baseline.
      ctx.fillStyle = 'rgba(148,163,184,0.28)';
      for (let i = 0; i < 60; i++) {
        const x = ((i * 97) % CANVAS_W) + ((i * 31) % 7);
        const y = ((i * 53) % 200) + 12;
        ctx.fillRect(x, y, 1.4, 1.4);
      }

      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(148,163,184,0.9)';
      ctx.fillText(`${burst.name}   z = ${burst.z}`, 20, 24);
      ctx.fillText(
        `light travel time ${(travelSeconds / SECONDS_PER_GYR).toFixed(2)} Gyr`,
        20,
        42
      );

      // The track.
      ctx.strokeStyle = 'rgba(71,85,105,0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(TRACK_X0, TRACK_Y + 26);
      ctx.lineTo(TRACK_X1, TRACK_Y + 26);
      ctx.stroke();

      // The burst, pulsing gently at the left end.
      const pulse = 0.6 + 0.4 * Math.sin(phase * 3);
      const burstGlow = ctx.createRadialGradient(
        TRACK_X0,
        TRACK_Y,
        1,
        TRACK_X0,
        TRACK_Y,
        30 + 6 * pulse
      );
      burstGlow.addColorStop(0, 'rgba(251,191,36,0.95)');
      burstGlow.addColorStop(0.45, 'rgba(244,114,182,0.35)');
      burstGlow.addColorStop(1, 'rgba(244,114,182,0)');
      ctx.fillStyle = burstGlow;
      ctx.beginPath();
      ctx.arc(TRACK_X0, TRACK_Y, 30 + 6 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Earth at the right end.
      ctx.beginPath();
      ctx.arc(TRACK_X1, TRACK_Y, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.fillStyle = 'rgba(148,163,184,0.85)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('burst', TRACK_X0, TRACK_Y + 52);
      ctx.fillText('Fermi', TRACK_X1, TRACK_Y + 52);
      ctx.textAlign = 'left';

      // The two photons. The low-energy one sets the pace; the high-energy one
      // trails it by the (exaggerated) lag.
      const cycle = (phase * 0.22) % 1.35;
      const pLow = Math.min(1, cycle);
      const pHigh = Math.min(1, Math.max(0, cycle * (1 - visualLag)));

      const drawPhoton = (p: number, colour: string, offsetY: number, label: string) => {
        const x = TRACK_X0 + p * TRACK_LEN;
        const y = TRACK_Y + offsetY;
        const trail = ctx.createLinearGradient(x - 46, y, x, y);
        trail.addColorStop(0, 'rgba(0,0,0,0)');
        trail.addColorStop(1, colour);
        ctx.strokeStyle = trail;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(Math.max(TRACK_X0, x - 46), y);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = colour;
        ctx.fill();
        ctx.fillStyle = 'rgba(203,213,225,0.75)';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(label, TRACK_X0 - 56, y + 3);
      };

      drawPhoton(pLow, '#e2e8f0', -14, 'low E');
      drawPhoton(pHigh, '#34d399', 14, formatGeV(energyGeV).replace(' GeV', ''));

      if (visualLag > 0.005 && pLow >= 1 && pHigh < 1) {
        const xHigh = TRACK_X0 + pHigh * TRACK_LEN;
        ctx.strokeStyle = 'rgba(248,113,113,0.6)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(xHigh, TRACK_Y + 14);
        ctx.lineTo(TRACK_X1, TRACK_Y + 14);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = 'rgba(100,116,139,0.85)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('separation on the track is exaggerated; the readouts are exact', 20, 222);

      // The arrival window: the only place the real numbers are drawn to scale.
      ctx.strokeStyle = 'rgba(71,85,105,0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(STRIP_X0, STRIP_Y);
      ctx.lineTo(STRIP_X1, STRIP_Y);
      ctx.stroke();

      // Tolerance band.
      const tolPx = STRIP_HALF / STRIP_SPAN;
      ctx.fillStyle = 'rgba(52,211,153,0.13)';
      ctx.fillRect(STRIP_MID - tolPx, STRIP_Y - 34, 2 * tolPx, 68);
      ctx.strokeStyle = 'rgba(52,211,153,0.55)';
      ctx.setLineDash([3, 3]);
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(STRIP_MID + sign * tolPx, STRIP_Y - 34);
        ctx.lineTo(STRIP_MID + sign * tolPx, STRIP_Y + 34);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(148,163,184,0.9)';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('arrival window, drawn to scale', 20, STRIP_Y - 56);
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('trigger', STRIP_MID, STRIP_Y + 48);
      ctx.fillText(`+${formatSeconds(tolerance)}`, STRIP_MID + tolPx, STRIP_Y - 42);
      ctx.fillText(`-${formatSeconds(tolerance)}`, STRIP_MID - tolPx, STRIP_Y - 42);
      ctx.textAlign = 'left';

      // Zero-energy photon marker.
      ctx.beginPath();
      ctx.arc(STRIP_MID, STRIP_Y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();

      // The high-energy photon's arrival, clamped to the edge when it runs off.
      const markerOffset = (delaySeconds / (STRIP_SPAN * tolerance)) * STRIP_HALF;
      const offScale = markerOffset > STRIP_HALF - 6;
      const markerX = offScale ? STRIP_X1 - 6 : STRIP_MID + markerOffset;
      ctx.beginPath();
      ctx.arc(markerX, STRIP_Y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = excluded ? '#f87171' : '#34d399';
      ctx.fill();
      if (offScale) {
        ctx.beginPath();
        ctx.moveTo(markerX + 8, STRIP_Y - 6);
        ctx.lineTo(markerX + 18, STRIP_Y);
        ctx.lineTo(markerX + 8, STRIP_Y + 6);
        ctx.closePath();
        ctx.fillStyle = '#f87171';
        ctx.fill();
      }

      ctx.font = 'bold 13px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = excluded ? '#fca5a5' : '#6ee7b7';
      fillMathText(ctx, excluded
          ? `delay ${formatSeconds(delaySeconds)} — this E_QG is ruled out by this burst`
          : `delay ${formatSeconds(delaySeconds)} — consistent with what was observed`,
        CANVAS_W / 2,
        STRIP_Y + 76
      );
      ctx.textAlign = 'left';
    },
    [burst, energyGeV, delaySeconds, travelSeconds, tolerance, excluded, visualLag]
  );

  useEffect(() => {
    const loop = () => {
      phaseRef.current += 0.016;
      draw(phaseRef.current);
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {GAMMA_RAY_BURSTS.map((b, i) => (
          <ToggleButton
            pressed={burstIndex === i}
            onPressedChange={() => {
              setBurstIndex(i);
              setLogEnergy(Math.log10(b.photonEnergyGeV));
            }}
            key={b.name}
          >
            {b.name}
          </ToggleButton>
        ))}
        <div className="ml-auto flex gap-2">
          {([1, 2] as const).map((n) => (
            <ToggleButton pressed={order === n} onPressedChange={() => setOrder(n)} key={n}>
              n = {n}
            </ToggleButton>
          ))}
        </div>
      </div>

      <p className="mt-2 text-[11px] text-gray-500">{burst.note}</p>

      <div className="mt-3 space-y-2">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-24">photon energy</span>
          <RangeInput
            min={-1}
            max={4}
            step={0.02}
            value={logEnergy}
            onChange={(e) => setLogEnergy(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-28 text-right">{formatGeV(energyGeV)}</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-24">scale E<sub>QG</sub></span>
          <RangeInput
            min={LOG_EQG_MIN}
            max={LOG_EQG_MAX}
            step={0.02}
            value={logEQG}
            onChange={(e) => setLogEQG(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-28 text-right">{formatGeV(eQG)}</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLogEQG(Math.log10(PLANCK_ENERGY_GEV))}>
            Planck energy
          </ActionButton>
          <ActionButton onClick={() => setLogEQG(Math.log10(PLANCK_ENERGY_GEV) - 2)}>
            E<sub>P</sub> / 100
          </ActionButton>
          <ActionButton onClick={() => setLogEQG(16)}>
            10<sup>16</sup> GeV
          </ActionButton>
          <ActionButton onClick={() => setLogEQG(11)}>
            10<sup>11</sup> GeV
          </ActionButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">travel time</div>
          <div className="text-gray-300">
            {(travelSeconds / SECONDS_PER_GYR).toFixed(2)} Gyr
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">arrival delay</div>
          <div className={excluded ? 'text-red-400' : 'text-emerald-300'}>
            {formatSeconds(delaySeconds)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            delay / tolerance
          </div>
          <div className={excluded ? 'text-red-400' : 'text-gray-300'}>
            {ratio < 1e-3 || ratio > 1e4 ? ratio.toExponential(2) : ratio.toPrecision(3)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">fractional lag</div>
          <div className="text-gray-300">{fractionalLag.toExponential(2)}</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The fractional lag in the last box is the whole strategy in one number: the effect is a
        part in 10<sup>18</sup> or smaller, and it is only measurable because it has ten billion
        years to accumulate. Slide E<sub>QG</sub> down from the Planck energy and watch the model
        die &mdash; at linear order, GRB 090510 alone kills every scale below roughly the Planck
        energy itself. Then switch to n = 2 and slide all the way to 10<sup>11</sup> GeV before
        anything goes red: a quadratic effect is suppressed so much harder that gamma-ray bursts
        say almost nothing about it. What is being excluded here is a dispersion relation someone
        wrote down, not loop quantum gravity, which does not require one.
      </p>
    </div>
  );
}
