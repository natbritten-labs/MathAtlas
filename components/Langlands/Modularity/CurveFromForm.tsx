'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { CURVES, getCurve, invariants } from '@/lib/langlands/elliptic';
import {
  act,
  balancedBasePoint,
  compareTraces,
  invariantsAtTerms,
  period,
  periodPath,
  recoverCurve,
} from '@/lib/langlands/modularity';
import { FONT, INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { formatComplex, formatCount, formatFixed, formatSigned, formatSmall } from './format';

/**
 * The Eichler–Shimura direction. Starting from nothing but the q-series of a
 * weight 2 form, integrate it along paths in the upper half-plane; the values
 * land on a lattice; and the lattice is an elliptic curve whose invariants
 * come out as whole numbers.
 */

const CANVAS_HEIGHT = 250;
const ROWS = 12;
const ETA_CURVES = CURVES.filter((c) => c.eta);
/** Cremona's 11a1, the curve the level 11 lattice gives (checked in the tests). */
const OPTIMAL_11 = 'y² + y = x³ − x² − 10x − 20';

interface Complex {
  re: number;
  im: number;
}

function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 9 * Math.cos(angle - 0.4), y1 - 9 * Math.sin(angle - 0.4));
  ctx.lineTo(x1 - 9 * Math.cos(angle + 0.4), y1 - 9 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();
}

/** x³ − 13392x − 1080432 from the two coefficients. */
function shortEquation(c4: number, c6: number): string {
  const a = -27 * c4;
  const b = -54 * c6;
  const term = (v: number, tail: string) => (v === 0 ? '' : ` ${v < 0 ? '−' : '+'} ${formatCount(Math.abs(v))}${tail}`);
  return `y² = x³${term(a, 'x')}${term(b, '')}`;
}

export function CurveFromForm() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [index, setIndex] = useState<number | null>(null);
  const [terms, setTerms] = useState(150);
  const [showLattice, setShowLattice] = useState(true);
  const [animating, setAnimating] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [, setTick] = useState(0);
  const progressRef = useRef(1);

  const entry = getCurve(curveLabel);
  const recovered = useMemo(() => recoverCurve(entry.eta!, entry.conductor), [entry]);
  const { data } = recovered;
  const count = data.matrices.length;
  // Before anything is pressed: the matrices with lower-left entry N already tried, ending on one
  // whose integral is not zero.
  const initial = useMemo(() => {
    const coords = data.lattice.coordinates;
    let last = 0;
    for (let j = 0; j < count && data.matrices[j].c === data.level; j++) {
      if (coords[j][0] !== 0 || coords[j][1] !== 0) last = j;
    }
    return last;
  }, [data, count]);
  const current = Math.min(index ?? initial, count - 1);
  const matrix = data.matrices[current];

  // Everything on screen is recomputed with the series cut off after `terms` terms.
  const truncated = useMemo(
    () => data.matrices.map((m) => period(data.coefficients, m, terms)),
    [data, terms],
  );
  const path = useMemo(() => periodPath(data.coefficients, matrix, terms, 48), [data, matrix, terms]);
  const now = useMemo(() => invariantsAtTerms(data, terms), [data, terms]);
  const c4 = Math.round(now.c4.re) || 0;
  const c6 = Math.round(now.c6.re) || 0;
  const c4Error = Math.hypot(now.c4.re - c4, now.c4.im);
  const c6Error = Math.hypot(now.c6.re - c6, now.c6.im);
  const settled = c4 === recovered.c4 && c6 === recovered.c6 && c4Error < 1e-3 && c6Error < 1e-3;
  const rows = useMemo(() => compareTraces(c4, c6, data.coefficients, ROWS), [c4, c6, data]);
  const allAgree = rows.length > 0 && rows.every((r) => r.agree);
  const catalogue = useMemo(() => invariants(entry.curve), [entry]);
  const sameAsCatalogue = catalogue.c4 === c4 && catalogue.c6 === c6;
  const scale = useMemo(() => data.periods.reduce((m, w) => Math.max(m, Math.hypot(w.re, w.im)), 0), [data]);

  useAnimationLoop((dt) => {
    progressRef.current = Math.min(1, progressRef.current + Math.max(0, dt) / (playing ? 0.35 : 1.3));
    if (progressRef.current >= 1) {
      if (playing && current < count - 1) {
        progressRef.current = 0;
        setIndex(current + 1);
      } else {
        setAnimating(false);
        setPlaying(false);
      }
    }
    setTick((t) => t + 1);
  }, animating);

  const go = (next: number, play = false) => {
    progressRef.current = 0;
    setIndex(Math.max(0, Math.min(count - 1, next)));
    setPlaying(play);
    setAnimating(true);
  };

  const togglePlay = () => {
    if (playing) {
      progressRef.current = 1;
      setPlaying(false);
      setAnimating(false);
    } else {
      go(current >= count - 1 ? 0 : current + 1, true);
    }
  };

  const chooseLevel = (value: string) => {
    setAnimating(false);
    setPlaying(false);
    progressRef.current = 1;
    setCurveLabel(value);
    setIndex(null);
  };

  const progress = progressRef.current;
  const pathSteps = Math.max(1, Math.round(progress * (path.length - 1)));
  const running = path[Math.min(path.length - 1, pathSteps)];
  const tau = balancedBasePoint(matrix);
  const image = act(matrix, tau);

  const planeRef = useCanvas(
    (ctx, width, height) => {
      const base = height - 26;
      const unit = Math.min((width - 20) / 2.1, (base - 12) / 1.08);
      const px = (x: number) => width / 2 + x * unit;
      const py = (y: number) => base - y * unit;
      // the standard tile, for orientation
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px(0), py(0), unit, Math.PI, 2 * Math.PI);
      for (const x of [-0.5, 0.5]) {
        ctx.moveTo(px(x), py(Math.sqrt(3) / 2));
        ctx.lineTo(px(x), 0);
      }
      ctx.stroke();
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(8, base);
      ctx.lineTo(width - 8, base);
      ctx.stroke();
      ctx.font = FONT;
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const [x, text] of [
        [-1, '−1'],
        [-0.5, '−½'],
        [0, '0'],
        [0.5, '½'],
        [1, '1'],
      ] as Array<[number, string]>) {
        ctx.fillRect(px(x) - 0.5, base - 3, 1, 6);
        ctx.fillText(text, px(x), base + 6);
      }
      // the whole path, faint, then the part travelled so far
      const stroke = (upTo: number, colour: string, lineWidth: number) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        for (let i = 0; i <= upTo; i++) {
          const z = path[i].z;
          if (i === 0) ctx.moveTo(px(z.re), py(z.im));
          else ctx.lineTo(px(z.re), py(z.im));
        }
        ctx.stroke();
      };
      stroke(path.length - 1, INK.automorphicSoft, 1.5);
      stroke(pathSteps, INK.automorphic, 2.5);
      disc(ctx, px(tau.re), py(tau.im), 4, INK.truth);
      disc(ctx, px(image.re), py(image.im), 4, INK.truth);
      disc(ctx, px(running.z.re), py(running.z.im), 5, INK.accent);
      label(ctx, 'τ', px(tau.re), py(tau.im) - 12, INK.text, 'center');
      label(ctx, 'γτ', px(image.re), py(image.im) - 12, INK.text, 'center');
    },
    [path, pathSteps, tau.re, tau.im, image.re, image.im],
  );

  const periodRef = useCanvas(
    (ctx, width, height) => {
      const unit = (Math.min(width, height) / 2 - 16) / (scale * 1.05 || 1);
      const px = (z: Complex) => width / 2 + z.re * unit;
      const py = (z: Complex) => height / 2 - z.im * unit;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.stroke();
      const { omega1, omega2 } = now;
      if (showLattice && Number.isFinite(omega1.re) && Math.hypot(omega1.re, omega1.im) > 1e-3 * scale) {
        const reach = Math.hypot(width, height) / 2 / unit;
        const shortest = Math.min(Math.hypot(omega1.re, omega1.im), Math.hypot(omega2.re, omega2.im));
        const K = Math.min(40, Math.ceil((2 * reach) / shortest) + 1);
        ctx.strokeStyle = INK.open;
        for (let m = -K; m <= K; m++) {
          for (let k = -K; k <= K; k++) {
            const x = width / 2 + (m * omega1.re + k * omega2.re) * unit;
            const y = height / 2 - (m * omega1.im + k * omega2.im) * unit;
            if (x < -4 || x > width + 4 || y < -4 || y > height + 4) continue;
            ctx.beginPath();
            ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
            ctx.stroke();
          }
        }
        arrow(ctx, width / 2, height / 2, px(omega1), py(omega1), INK.accent);
        arrow(ctx, width / 2, height / 2, px(omega2), py(omega2), INK.accent);
        label(ctx, 'ω₁', px(omega1) + 8, py(omega1) + 12, INK.accent);
        label(ctx, 'ω₂', px(omega2) + 8, py(omega2) - 10, INK.accent);
      }
      for (let j = 0; j < current; j++) disc(ctx, px(truncated[j]), py(truncated[j]), 3, INK.automorphic);
      // the running integral for the current matrix
      ctx.strokeStyle = INK.automorphic;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width / 2, height / 2);
      for (let i = 1; i <= pathSteps; i++) ctx.lineTo(px(path[i].integral), py(path[i].integral));
      ctx.stroke();
      disc(ctx, px(running.integral), py(running.integral), 5, progress >= 1 ? INK.automorphic : INK.accent);
      disc(ctx, width / 2, height / 2, 2.5, INK.truth);
    },
    [now, truncated, current, path, pathSteps, progress, showLattice, scale],
  );

  const latticeCoordinates = data.lattice.coordinates[current];

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.automorphic }}>
              1. A path in the upper half-plane
            </div>
            <div className="flex items-center gap-2 font-mono text-xs" aria-label={`The matrix gamma has rows ${matrix.a}, ${matrix.b} and ${matrix.c}, ${matrix.d}`}>
              <span style={{ color: INK.dim }}>γ =</span>
              <span className="grid grid-cols-2 gap-x-2 border-x px-1.5 text-right leading-tight" style={{ borderColor: INK.axis }}>
                <span>{formatSigned(matrix.a)}</span>
                <span>{formatSigned(matrix.b)}</span>
                <span>{formatSigned(matrix.c)}</span>
                <span>{formatSigned(matrix.d)}</span>
              </span>
            </div>
          </div>
          <canvas
            ref={planeRef}
            className="mt-2 block w-full"
            style={{ height: CANVAS_HEIGHT }}
            aria-label="The upper half-plane, with the path from the point tau to its image under the matrix gamma."
          />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.automorphic }}>
            2. Where the integrals land
          </div>
          <canvas
            ref={periodRef}
            className="mt-2 block w-full"
            style={{ height: CANVAS_HEIGHT }}
            aria-label={`The complex plane of periods: ${current + 1} of ${count} integrals plotted. They fall on the points of a lattice.`}
          />
        </div>

        <div className="min-w-0 space-y-2 rounded-lg border p-3 md:col-span-2" style={{ borderColor: settled ? INK.match : INK.automorphicSoft }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: settled ? INK.match : INK.automorphic }}>
            3. The curve of that lattice
          </div>
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 font-mono text-sm sm:grid-cols-2">
            <div className="overflow-x-auto whitespace-nowrap">
              <span style={{ color: INK.dim }}>ω₁ = </span>
              {formatComplex(now.omega1)}
            </div>
            <div className="overflow-x-auto whitespace-nowrap">
              <span style={{ color: INK.dim }}>ω₂ = </span>
              {formatComplex(now.omega2)}
            </div>
            <div className="overflow-x-auto whitespace-nowrap text-base font-bold" style={{ color: settled ? INK.match : INK.automorphic }}>
              c₄ = {formatFixed(now.c4.re, 8)}
            </div>
            <div className="overflow-x-auto whitespace-nowrap text-base font-bold" style={{ color: settled ? INK.match : INK.automorphic }}>
              c₆ = {formatFixed(now.c6.re, 8)}
            </div>
          </div>
          <div className="overflow-x-auto whitespace-nowrap font-mono text-sm">
            <span style={{ color: INK.dim }}>rounded: </span>
            <span style={{ color: INK.galois }}>{shortEquation(c4, c6)}</span>
          </div>
          <div className="text-xs" style={{ color: INK.dim }}>
            {!settled
              ? 'Not whole numbers yet. Add terms.'
              : curveLabel === '11a'
                ? `This is the curve ${OPTIMAL_11}, after a change of variables that removes the y and x² terms. The curve of the first demo, ${entry.equation}, has c₄ = 16 and c₆ = −152: a different curve with the same point counts.`
                : sameAsCatalogue
                  ? `c₄ and c₆ are exactly those of ${entry.equation}, the curve of conductor ${entry.conductor} in the first demo.`
                  : `The curve of the first demo, ${entry.equation}, has different invariants: the lattice has produced another curve with the same point counts.`}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border-t">
        <table className="w-full min-w-[520px] text-right font-mono text-xs tabular-nums">
          <tbody>
            <tr>
              <th className="px-3 py-1.5 text-left font-medium text-muted-foreground">prime p</th>
              {rows.map((r) => (
                <td key={r.p} className="px-2 py-1.5">
                  {r.p}
                </td>
              ))}
            </tr>
            <tr className="border-t">
              <th className="whitespace-nowrap px-3 py-1.5 text-left font-medium text-amber-600 dark:text-amber-400">
                recovered curve: p + 1 − points
              </th>
              {rows.map((r) => (
                <td key={r.p} className={r.agree ? 'px-2 py-1.5 text-amber-600 dark:text-amber-400' : 'px-2 py-1.5 text-rose-600 dark:text-rose-400'}>
                  {formatSigned(r.curve)}
                </td>
              ))}
            </tr>
            <tr className="border-t">
              <th className="whitespace-nowrap px-3 py-1.5 text-left font-medium text-sky-600 dark:text-sky-400">
                form: coefficient of q<sup>p</sup>
              </th>
              {rows.map((r) => (
                <td key={r.p} className={r.agree ? 'px-2 py-1.5 text-sky-600 dark:text-sky-400' : 'px-2 py-1.5 text-rose-600 dark:text-rose-400'}>
                  {formatSigned(r.form)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <DemoControls>
        <OptionGroup
          aria-label="Level of the form"
          value={curveLabel}
          onValueChange={chooseLevel}
          options={ETA_CURVES.map((c) => ({ value: c.label, label: `Level ${c.conductor}` }))}
        />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => go(current >= count - 1 ? 0 : current + 1)} disabled={playing}>
            Next path
          </ActionButton>
          <ActionButton onClick={togglePlay}>
            {playing ? 'Pause' : `Play all ${count} paths`}
          </ActionButton>
          <ActionButton onClick={() => go(current)} disabled={playing}>
            Replay this path
          </ActionButton>
          <ToggleButton pressed={showLattice} onPressedChange={setShowLattice}>
            Show the lattice
          </ToggleButton>
        </div>
        <LabeledSlider
          label="Terms of the q-series used"
          value={terms}
          min={5}
          max={400}
          step={1}
          onValueChange={setTerms}
          tone="cyan"
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${current + 1} of ${count}`} label="paths integrated" tone="cyan" />
          <DemoStat
            value={`${formatSigned(latticeCoordinates[0])}·ω₁ ${latticeCoordinates[1] < 0 ? '−' : '+'} ${Math.abs(latticeCoordinates[1])}·ω₂`}
            label="where this path’s integral lands"
            tone="cyan"
          />
          <DemoStat value={formatSmall(c4Error)} label="distance of c₄ from a whole number" tone="emerald" alarming={c4Error > 1e-3} />
          <DemoStat value={formatSmall(c6Error)} label="distance of c₆ from a whole number" tone="emerald" alarming={c6Error > 1e-3} />
        </div>

        {settled ? (
          <DemoCallout tone="emerald">
            With {terms} terms, c₄ and c₆ are within {formatSmall(Math.max(c4Error, c6Error))} of the whole numbers{' '}
            {formatSigned(c4)} and {formatSigned(c6)}. Nothing about a curve went in: only the coefficients of the form.
            {allAgree
              ? ` Counting points on the curve that came out gives back those same coefficients at all ${rows.length} primes in the table.`
              : ''}
          </DemoCallout>
        ) : (
          <DemoCallout tone="rose">
            With only {terms} terms the integrals are rough: the dots sit off the lattice, c₄ and c₆ are not close to
            whole numbers, and the rounded curve {rows.length === 0 || !allAgree ? 'does not reproduce' : 'need not reproduce'} the
            form’s coefficients. Slide the number of terms up and watch the decimals settle.
          </DemoCallout>
        )}
        <DemoNote>
          Sky is everything computed from the form: the path, the integral 2πi ∫ f(z) dz growing along it, and one dot
          for each finished path. Grey rings are the lattice spanned by ω₁ and ω₂ (violet), found by reducing all{' '}
          {count} integrals to a basis. Amber is the curve recovered from the lattice, written as y² = x³ − 27c₄x −
          54c₆ and checked at primes other than 2, 3 and those dividing the level. The paths use matrices with lower-left
          entry {entry.conductor}, {2 * entry.conductor} and {3 * entry.conductor}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
