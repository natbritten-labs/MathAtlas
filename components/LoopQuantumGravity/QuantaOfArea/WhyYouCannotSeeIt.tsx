'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PLANCK_AREA } from '@/lib/loop-quantum-gravity/constants';
import {
  areaGap,
  areaInSquareMetres,
  areaSpectrum,
  meanLevelSpacing,
  punctureArea,
} from '@/lib/loop-quantum-gravity/spectra';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const CANVAS_W = 620;
const CANVAS_H = 360;
const PAD_L = 74;
const PAD_R = 18;
const PAD_T = 26;
const PAD_B = 46;
const PLOT_W = CANVAS_W - PAD_L - PAD_R;
const PLOT_H = CANVAS_H - PAD_T - PAD_B;

/**
 * How far the enumeration goes. Beyond eight punctures or spin 6 the list of
 * eigenvalues is no longer complete, so the measured curve stops there.
 */
const MAX_PUNCTURES = 7;
const J_MAX = 6;
/** Width of the window the mean spacing is averaged over, in Planck areas. */
const WINDOW = 6;

interface Landmark {
  id: string;
  label: string;
  squareMetres: number;
  note: string;
}

/**
 * Landmarks in square metres. Each is a cross-sectional area, so that all four
 * are the same kind of quantity as the surface the area operator acts on.
 */
const LANDMARKS: Landmark[] = [
  {
    id: 'gap',
    label: 'the area gap',
    squareMetres: areaInSquareMetres(areaGap()),
    note: 'One j = 1/2 puncture. The smallest nonzero area there is.',
  },
  {
    id: 'proton',
    label: 'proton cross-section',
    squareMetres: Math.PI * 0.8414e-15 * 0.8414e-15,
    note: 'A disc of the proton charge radius, 0.8414 fm.',
  },
  {
    id: 'virus',
    label: 'virus cross-section',
    squareMetres: Math.PI * 50e-9 * 50e-9,
    note: 'A disc 100 nm across, about the size of an influenza virion.',
  },
  {
    id: 'cm2',
    label: 'one square centimetre',
    squareMetres: 1e-4,
    note: 'A patch of surface you could point at.',
  },
];

/** Planck areas from square metres. The library only converts the other way. */
function inPlanckAreas(squareMetres: number): number {
  return squareMetres / PLANCK_AREA;
}

function formatSquareMetres(x: number): string {
  const exponent = Math.floor(Math.log10(x));
  const mantissa = x / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} m²`;
}

function formatCount(x: number): string {
  if (x < 1000) return x.toFixed(2);
  const exponent = Math.floor(Math.log10(x));
  const mantissa = x / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent}`;
}

/** A magnitude that may itself be astronomically large, as a bare exponent. */
function formatMagnitude(u: number): string {
  if (u < 1e4) return u < 10 ? u.toFixed(1) : Math.round(u).toString();
  const exponent = Math.floor(Math.log10(u));
  const mantissa = u / 10 ** exponent;
  return `${mantissa.toFixed(1)}e${exponent}`;
}

/** Render a mean spacing given only log10 of it, which can be hugely negative. */
function formatSpacing(log10Spacing: number): string {
  if (log10Spacing > -4) return `${(10 ** log10Spacing).toPrecision(3)} ℓ_P²`;
  return `10^{−${formatMagnitude(-log10Spacing)}} ℓ_P²`;
}

/**
 * The doubly logarithmic vertical coordinate: the spacing falls exponentially
 * in the area, so its logarithm is itself astronomically large and has to be
 * plotted on a log scale of its own.
 */
function verticalOf(log10Spacing: number): number {
  return Math.log10(1 + Math.max(0, -log10Spacing));
}

/** |log10 spacing| values worth drawing a gridline at. */
const Y_TICK_MAGNITUDES = [
  0, 0.5, 1, 2, 5, 10, 30, 100, 1e3, 1e4, 1e6, 1e9, 1e12, 1e18, 1e24, 1e30, 1e38, 1e48, 1e54,
  1e60, 1e64,
];

/**
 * Why a granular geometry looks perfectly smooth.
 *
 * The area spectrum is discrete at every scale, but the number of ways to build
 * a given area out of punctures grows so fast that the eigenvalues crowd
 * together long before any surface you could point at. Within the range that
 * can be enumerated exactly, the mean gap between neighbouring eigenvalues
 * falls by a factor of ten for roughly every twenty Planck areas of surface.
 * Extend that trend to a proton and the spacing is smaller than the area by a
 * factor whose exponent alone has thirty-nine digits. Discreteness is not
 * hidden by our instruments being crude. It is hidden by an exponential.
 */
export function WhyYouCannotSeeIt({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logArea, setLogArea] = useState(20);

  const gap = areaGap();

  const levels = useMemo(() => areaSpectrum(MAX_PUNCTURES, J_MAX), []);

  // Where the enumerated spectrum is still complete, and so where the measured
  // spacing means anything.
  const completeUpTo = Math.min((MAX_PUNCTURES + 1) * gap, punctureArea(J_MAX + 0.5));
  const measuredLo = 2 * gap;
  const measuredHi = completeUpTo - WINDOW / 2;

  const measured = useMemo(() => {
    const points: { area: number; spacing: number }[] = [];
    const steps = 40;
    for (let k = 0; k <= steps; k++) {
      const area = measuredLo + ((measuredHi - measuredLo) * k) / steps;
      points.push({ area, spacing: meanLevelSpacing(levels, area, WINDOW) });
    }
    return points;
  }, [levels, measuredLo, measuredHi]);

  // Least squares on ln(spacing) against area: the decay is exponential, so
  // this is a straight-line fit, and its quality is reported to the reader.
  const fit = useMemo(() => {
    const n = measured.length;
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let sxy = 0;
    for (const p of measured) {
      const y = Math.log(p.spacing);
      sx += p.area;
      sy += y;
      sxx += p.area * p.area;
      sxy += p.area * y;
    }
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    const intercept = (sy - slope * sx) / n;
    const mean = sy / n;
    let ssr = 0;
    let sst = 0;
    for (const p of measured) {
      const y = Math.log(p.spacing);
      ssr += (y - (intercept + slope * p.area)) ** 2;
      sst += (y - mean) ** 2;
    }
    return { slope, intercept, r2: 1 - ssr / sst };
  }, [measured]);

  const log10SpacingAt = useMemo(
    () => (area: number) => (fit.intercept + fit.slope * area) / Math.LN10,
    [fit]
  );

  /** Planck areas per factor of ten in the spacing. */
  const decadeWidth = Math.LN10 / -fit.slope;

  const selectedArea = 10 ** logArea;
  const selectedInMetres = areaInSquareMetres(selectedArea);
  const selectedLog10Spacing = log10SpacingAt(selectedArea);
  const selectedIsMeasured = selectedArea >= measuredLo && selectedArea <= measuredHi;
  const selectedSpacing = selectedIsMeasured
    ? Math.log10(meanLevelSpacing(levels, selectedArea, WINDOW))
    : selectedLog10Spacing;

  const xMin = Math.log10(gap);
  const xMax = Math.max(logArea + 0.5, 2.2);
  const vMax = Math.max(0.6, verticalOf(log10SpacingAt(10 ** xMax)) * 1.06);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const xOf = (log10Area: number) =>
      PAD_L + ((log10Area - xMin) / (xMax - xMin)) * PLOT_W;
    const yOf = (log10Spacing: number) =>
      PAD_T + (verticalOf(log10Spacing) / vMax) * PLOT_H;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Horizontal gridlines, one per drawable order of magnitude of the spacing.
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'right';
    let lastTickLabelY = -Infinity;
    for (const u of Y_TICK_MAGNITUDES) {
      const v = Math.log10(1 + u);
      if (v > vMax) continue;
      const y = PAD_T + (v / vMax) * PLOT_H;
      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      ctx.beginPath();
      ctx.moveTo(PAD_L, y + 0.5);
      ctx.lineTo(CANVAS_W - PAD_R, y + 0.5);
      ctx.stroke();
      // Keep the gridline, but drop a label that would sit on the one before it.
      if (y - lastTickLabelY < 12) continue;
      lastTickLabelY = y;
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      fillMathText(ctx, u === 0 ? '1' : `10^{−${formatMagnitude(u)}}`, PAD_L - 6, y + 3);
    }

    // Vertical axis, in decades of area.
    ctx.textAlign = 'center';
    const decades = xMax - xMin;
    const step = decades > 40 ? 10 : decades > 16 ? 5 : decades > 6 ? 2 : 1;
    for (let e = Math.ceil(xMin); e <= xMax; e += step) {
      const x = xOf(e);
      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      ctx.beginPath();
      ctx.moveTo(x + 0.5, PAD_T);
      ctx.lineTo(x + 0.5, PAD_T + PLOT_H);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      fillMathText(ctx, `10^${e}`, x, PAD_T + PLOT_H + 15);
    }
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.fillText('area of the surface, in Planck areas', PAD_L + PLOT_W / 2, CANVAS_H - 10);

    ctx.save();
    ctx.translate(14, PAD_T + PLOT_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    fillMathText(ctx, 'mean spacing, ℓ_P² (doubly log)', 0, 0);
    ctx.restore();

    // The landmarks.
    for (const landmark of LANDMARKS) {
      const lx = Math.log10(inPlanckAreas(landmark.squareMetres));
      if (lx < xMin || lx > xMax) continue;
      const x = xOf(lx);
      ctx.strokeStyle = 'rgba(251,191,36,0.45)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(x + 0.5, PAD_T);
      ctx.lineTo(x + 0.5, PAD_T + PLOT_H);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.translate(x - 4, PAD_T + 6);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(251,191,36,0.85)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(landmark.label, 0, 0);
      ctx.restore();
    }

    // The extrapolated curve, dashed, because it is a fit and not a count.
    ctx.strokeStyle = 'rgba(52,211,153,0.55)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px <= PLOT_W; px++) {
      const lx = xMin + ((xMax - xMin) * px) / PLOT_W;
      const area = 10 ** lx;
      if (area < measuredLo) continue;
      const y = yOf(log10SpacingAt(area));
      if (!started) {
        ctx.moveTo(PAD_L + px, y);
        started = true;
      } else {
        ctx.lineTo(PAD_L + px, y);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // The measured curve: an exact count of eigenvalues, drawn solid.
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    measured.forEach((p, i) => {
      const x = xOf(Math.log10(p.area));
      const y = yOf(Math.log10(p.spacing));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    for (const p of measured) {
      ctx.beginPath();
      ctx.arc(xOf(Math.log10(p.area)), yOf(Math.log10(p.spacing)), 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // The selected surface.
    const sx = xOf(logArea);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx + 0.5, PAD_T);
    ctx.lineTo(sx + 0.5, PAD_T + PLOT_H);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, yOf(selectedSpacing), 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(110,231,183,0.9)';
    ctx.fillText('solid: exact count of eigenvalues', PAD_L + 6, PAD_T + 12);
    ctx.fillStyle = 'rgba(52,211,153,0.6)';
    ctx.fillText('dashed: the same trend extended', PAD_L + 6, PAD_T + 25);
  }, [
    measured,
    logArea,
    selectedSpacing,
    log10SpacingAt,
    measuredLo,
    xMin,
    xMax,
    vMax,
  ]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-28">zoom out to</span>
        <RangeInput
          min={Math.log10(gap)}
          max={66}
          step={0.05}
          value={logArea}
          onChange={(e) => setLogArea(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-28 text-right">10<sup>{logArea.toFixed(1)}</sup> ℓ<sub>P</sub>²</span>
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {LANDMARKS.map((landmark) => (
          <ActionButton
            onClick={() => setLogArea(Math.log10(inPlanckAreas(landmark.squareMetres)))}
            key={landmark.id}
          >
            <MathText>{landmark.label}</MathText>
          </ActionButton>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            selected surface
          </div>
          <div className="text-gray-200"><MathText>{formatSquareMetres(selectedInMetres)}</MathText></div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            quanta needed
          </div>
          <div className="text-emerald-300"><MathText>{formatCount(selectedArea / gap)}</MathText></div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            mean level spacing
          </div>
          <div className="text-emerald-300"><MathText>{formatSpacing(selectedSpacing)}</MathText></div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            this number is
          </div>
          <div className={selectedIsMeasured ? 'text-emerald-300' : 'text-amber-300'}>
            {selectedIsMeasured ? 'counted' : 'extrapolated'}
          </div>
        </div>
      </div>

      <div className="mt-2 text-[11px] font-mono text-gray-500">
        counted over <MathText>{levels.length.toLocaleString()}</MathText> eigenvalues, complete to{' '}
        <MathText>{completeUpTo.toFixed(1)}</MathText> ℓ<sub>P</sub>². fit: spacing falls tenfold every{' '}
        <MathText>{decadeWidth.toFixed(1)}</MathText> ℓ<sub>P</sub>², R² = <MathText>{fit.r2.toFixed(3)}</MathText>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The solid stretch is an exact count: enumerate every eigenvalue built from at most{' '}
        {MAX_PUNCTURES} punctures of spin at most {J_MAX}, and the mean gap between neighbours
        falls by a factor of ten for every <MathText>{decadeWidth.toFixed(0)}</MathText> Planck areas of surface. The
        dashed line continues that measured trend, and the vertical axis has to be logarithmic
        twice over to hold the result. At a proton&rsquo;s cross-section the gaps are already
        smaller than any number physics has a use for. Two honest caveats: the truncation throws
        away eigenvalues, so the real spectrum is denser and the real spacing smaller than the
        dashed line says, and an extrapolated fit is not a theorem. Neither caveat changes the
        conclusion, because both push the same way.
      </p>
    </div>
  );
}
