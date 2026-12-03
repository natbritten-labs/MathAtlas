'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import { DEMO_SHELL, Stat } from './chart';
import { largestEigenvalue, logLogSlope } from './edge';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * How fast does the largest eigenvalue settle down?
 *
 * A sum of n independent things has fluctuations of order n^(-1/2), and that is
 * the answer almost everywhere in probability. The eigenvalue at the edge of a
 * random matrix is not a sum of independent things — every eigenvalue below it
 * is pushing up against it — and its fluctuations are of order n^(-2/3)
 * instead, which is smaller.
 *
 * This demo does not assert the exponent. It measures the standard deviation of
 * the largest eigenvalue at several matrix sizes, plots them on log axes, and
 * fits a straight line. The number the fit returns is what gets displayed,
 * whatever it is.
 */

const SIZES = [25, 50, 100, 200, 400, 800];
const TRIALS = 400;

interface Point {
  n: number;
  sd: number;
  meanMax: number;
}

export function EdgeScaling() {
  const [beta, setBeta] = useState<1 | 2>(1);
  const [points, setPoints] = useState<Point[]>([]);
  const [running, setRunning] = useState(false);
  const cancelled = useRef(false);

  useEffect(
    () => () => {
      cancelled.current = true;
    },
    [],
  );

  const measure = () => {
    cancelled.current = false;
    setRunning(true);
    setPoints([]);
    let i = 0;
    const step = () => {
      if (cancelled.current) {
        setRunning(false);
        return;
      }
      const n = SIZES[i];
      const random = makeSeededRandom(9001 + n * 131 + beta);
      const raw: number[] = [];
      for (let t = 0; t < TRIALS; t++) raw.push(largestEigenvalue(n, beta, random));
      const m = moments(raw);
      setPoints((prev) => [...prev, { n, sd: Math.sqrt(m.variance), meanMax: m.mean }]);
      i++;
      if (i >= SIZES.length) {
        setRunning(false);
        return;
      }
      window.setTimeout(step, 0);
    };
    window.setTimeout(step, 0);
  };

  const slope = useMemo(
    () => (points.length >= 3 ? logLogSlope(points.map((p) => ({ x: p.n, y: p.sd }))) : NaN),
    [points],
  );
  const complete = points.length === SIZES.length;
  const closeToTwoThirds = complete && Math.abs(slope + 2 / 3) < 0.06;

  return (
    <div className={DEMO_SHELL}>
      <div className="p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={measure} disabled={running}>
            {running ? `Measuring n = ${SIZES[points.length] ?? ''}…` : 'Measure the exponent'}
          </ActionButton>
          {([1, 2] as const).map((b) => (
            <ToggleButton
              key={b}
              pressed={beta === b}
              onPressedChange={() => {
                setBeta(b);
                setPoints([]);
              }}
              disabled={running}
            >
              β = {b}
            </ToggleButton>
          ))}
        </div>

        <LogLogPlot points={points} slope={slope} />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={complete ? slope.toFixed(4) : points.length >= 3 ? slope.toFixed(3) : '—'}
            label="measured exponent, from the fitted line"
          />
          <Stat value={(-2 / 3).toFixed(4)} label="what the theory predicts" tone="amber" />
          <Stat value={(-0.5).toFixed(4)} label="what a central limit theorem would give" tone="muted" />
          <Stat
            value={complete ? (closeToTwoThirds ? 'matches −2/3' : 'off −2/3') : '—'}
            label={
              complete
                ? closeToTwoThirds
                  ? 'the fit lands within 0.06 of −2/3, and nowhere near −1/2'
                  : 'the fit did not land near −2/3 — read it as measured, not as the theory'
                : `${TRIALS} samples at each of ${SIZES.length} sizes`
            }
            tone={complete && closeToTwoThirds ? 'cyan' : 'muted'}
          />
        </div>

        {complete && (
          <div className="rounded-lg bg-muted/50 p-3 overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="text-muted-foreground font-sans">
                  <th className="text-left font-medium pb-1">n</th>
                  <th className="text-right font-medium pb-1">mean λmax</th>
                  <th className="text-right font-medium pb-1">sd of λmax</th>
                  <th className="text-right font-medium pb-1">sd · n<sup>2/3</sup></th>
                </tr>
              </thead>
              <tbody className="text-foreground">
                {points.map((p) => (
                  <tr key={p.n} className="border-t border-border">
                    <td className="py-1">{p.n}</td>
                    <td className="py-1 text-right">{p.meanMax.toFixed(4)}</td>
                    <td className="py-1 text-right">{p.sd.toFixed(5)}</td>
                    <td className="py-1 text-right text-module">
                      {(p.sd * Math.pow(p.n, 2 / 3)).toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-[11px] text-muted-foreground mt-2">
              The last column is the test that does not depend on fitting anything:
              multiply the measured spread by n<sup>2/3</sup> and it stops changing.
              Multiply by n<sup>1/2</sup> instead and it would keep sliding.
            </p>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          {TRIALS} tridiagonal β-ensemble spectra at each size from {SIZES[0]} to{' '}
          {SIZES[SIZES.length - 1]}, sampled one size per tick so the page keeps
          responding. The dashed lines are the two candidate slopes drawn through
          the leftmost measured point; the solid line is the least-squares fit to
          the data.
        </p>
      </div>
    </div>
  );
}

function LogLogPlot({ points, slope }: { points: Point[]; slope: number }) {
  const width = 640;
  const height = 240;
  const padLeft = 52;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 30;

  const xMin = Math.log(SIZES[0]) - 0.2;
  const xMax = Math.log(SIZES[SIZES.length - 1]) + 0.2;
  const yValues = points.map((p) => Math.log(p.sd));
  const yMin = yValues.length ? Math.min(...yValues) - 0.5 : -5;
  const yMax = yValues.length ? Math.max(...yValues) + 0.4 : 0;

  const toX = (n: number) =>
    padLeft + ((Math.log(n) - xMin) / (xMax - xMin)) * (width - padLeft - padRight);
  const toY = (sd: number) =>
    padTop + (1 - (Math.log(sd) - yMin) / (yMax - yMin)) * (height - padTop - padBottom);

  const anchor = points[0];

  const reference = (exponent: number) =>
    anchor
      ? SIZES.map((n) => `${toX(n)},${toY(anchor.sd * Math.pow(n / anchor.n, exponent))}`).join(' ')
      : '';

  const fitted =
    points.length >= 3 && Number.isFinite(slope) && anchor
      ? SIZES.map((n) => {
          // Draw the fitted line through the centroid, so it is the actual fit.
          const mx = points.reduce((s, p) => s + Math.log(p.n), 0) / points.length;
          const my = points.reduce((s, p) => s + Math.log(p.sd), 0) / points.length;
          const logSd = my + slope * (Math.log(n) - mx);
          return `${toX(n)},${toY(Math.exp(logSd))}`;
        }).join(' ')
      : '';

  return (
    <div className="rounded-lg" style={{ background: '#061016' }}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img"
        aria-label="Standard deviation of the largest eigenvalue against matrix size, on logarithmic axes">
        {SIZES.map((n) => (
          <g key={n}>
            <line
              x1={toX(n)}
              x2={toX(n)}
              y1={padTop}
              y2={height - padBottom}
              stroke="rgba(148,163,184,0.15)"
              strokeWidth={1}
            />
            <text
              x={toX(n)}
              y={height - 10}
              textAnchor="middle"
              fill="rgba(148,163,184,0.9)"
              fontSize={10}
              fontFamily="ui-monospace, monospace"
            >
              {n}
            </text>
          </g>
        ))}

        {anchor && (
          <>
            <polyline
              points={reference(-0.5)}
              fill="none"
              stroke="#94a3b8"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <polyline
              points={reference(-2 / 3)}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          </>
        )}
        {fitted && <polyline points={fitted} fill="none" stroke="#22d3ee" strokeWidth={2} />}

        {points.map((p) => (
          <circle key={p.n} cx={toX(p.n)} cy={toY(p.sd)} r={4} fill="#22d3ee" />
        ))}

        {anchor && (
          <>
            <text x={padLeft + 6} y={padTop + 12} fill="#94a3b8" fontSize={10}>
              slope −1/2 (a central limit theorem)
            </text>
            <text x={padLeft + 6} y={padTop + 26} fill="#f59e0b" fontSize={10}>
              slope −2/3 (Tracy–Widom)
            </text>
            {Number.isFinite(slope) && (
              <text x={padLeft + 6} y={padTop + 40} fill="#22d3ee" fontSize={10}>
                fitted slope {slope.toFixed(4)}
              </text>
            )}
          </>
        )}

        <text
          x={12}
          y={padTop + 10}
          fill="rgba(148,163,184,0.75)"
          fontSize={10}
          transform={`rotate(-90 12 ${padTop + 10})`}
        >
          sd(λmax)
        </text>
        <text
          x={width - padRight}
          y={height - 10}
          textAnchor="end"
          fill="rgba(148,163,184,0.6)"
          fontSize={10}
        >
          n (log scale)
        </text>
      </svg>
    </div>
  );
}
