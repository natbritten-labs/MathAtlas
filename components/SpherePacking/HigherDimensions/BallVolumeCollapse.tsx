'use client';

import React, { useMemo, useState } from 'react';
import {
  logUnitBallVolume,
  PEAK_BALL_VOLUME_DIMENSION,
} from '@/lib/sphere-packing/highdim';
import { formatFromLog10, formatPercentFromLog10, superscript } from './format';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Ball Volume Collapse
// ---------------------------------------------------------------------------
// Two curves against dimension: the volume of the unit ball, and the fraction
// of the surrounding cube [−1,1]^n that the ball occupies. Both are computed
// in log space — the ball's volume passes 10⁻⁴⁰ around dimension 100 and the
// cube ratio is far smaller still, so nothing here survives being exponentiated
// first and plotted second.
// ---------------------------------------------------------------------------

const N_MIN = 1;
const N_MAX = 100;
const LOG10_FLOOR = -74;

interface Sample {
  n: number;
  /** log10 of the unit ball volume. */
  logVolume: number;
  /** log10 of ball volume ÷ cube volume. */
  logRatio: number;
}

function buildSamples(): Sample[] {
  const out: Sample[] = [];
  for (let n = N_MIN; n <= N_MAX; n++) {
    const lv = logUnitBallVolume(n) / Math.LN10;
    out.push({
      n,
      logVolume: lv,
      logRatio: lv - (n * Math.LN2) / Math.LN10,
    });
  }
  return out;
}

const W = 560;
const H = 300;
const PAD = { l: 58, r: 18, t: 20, b: 40 };

export function BallVolumeCollapse() {
  const [scale, setScale] = useState<'log' | 'linear'>('log');
  const [n, setN] = useState(PEAK_BALL_VOLUME_DIMENSION);

  const samples = useMemo(buildSamples, []);
  const current = samples[n - 1];

  const geometry = useMemo(() => {
    const plotW = W - PAD.l - PAD.r;
    const plotH = H - PAD.t - PAD.b;
    const x = (dim: number) =>
      PAD.l + ((dim - N_MIN) / (N_MAX - N_MIN)) * plotW;

    if (scale === 'log') {
      const yMax = 1;
      const yMin = LOG10_FLOOR;
      const y = (log10Value: number) =>
        PAD.t + (1 - (log10Value - yMin) / (yMax - yMin)) * plotH;
      const path = (key: 'logVolume' | 'logRatio') =>
        samples
          // Never draw a point that has fallen off the bottom of the axis.
          .filter((s) => s[key] >= yMin)
          .map((s, i) => `${i === 0 ? 'M' : 'L'}${x(s.n).toFixed(2)},${y(s[key]).toFixed(2)}`)
          .join(' ');
      const ticks = [0, -10, -20, -30, -40, -50, -60, -70];
      return {
        x,
        y,
        volumePath: path('logVolume'),
        ratioPath: path('logRatio'),
        ticks: ticks.map((t) => ({
          value: t,
          label: t === 0 ? '1' : `10${superscript(t)}`,
          yPos: y(t),
        })),
        yOfVolume: (s: Sample) => y(s.logVolume),
        yOfRatio: (s: Sample) => y(s.logRatio),
        ratioVisible: (s: Sample) => s.logRatio >= yMin,
      };
    }

    const yMax = 5.8;
    const yMin = 0;
    const y = (value: number) =>
      PAD.t + (1 - (value - yMin) / (yMax - yMin)) * plotH;
    const linearPath = (key: 'logVolume' | 'logRatio') =>
      samples
        .map(
          (s, i) =>
            `${i === 0 ? 'M' : 'L'}${x(s.n).toFixed(2)},${y(Math.pow(10, s[key])).toFixed(2)}`,
        )
        .join(' ');
    return {
      x,
      y,
      volumePath: linearPath('logVolume'),
      ratioPath: linearPath('logRatio'),
      ticks: [0, 1, 2, 3, 4, 5].map((t) => ({
        value: t,
        label: String(t),
        yPos: y(t),
      })),
      yOfVolume: (s: Sample) => y(Math.pow(10, s.logVolume)),
      yOfRatio: (s: Sample) => y(Math.pow(10, s.logRatio)),
      ratioVisible: () => true,
    };
  }, [samples, scale]);

  const peak = samples[PEAK_BALL_VOLUME_DIMENSION - 1];
  const xTicks = [1, 20, 40, 60, 80, 100];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Volume of the unit ball, dimension 1 to 100
        </span>
        <div className="flex rounded-md overflow-hidden border border-border">
          {(['linear', 'log'] as const).map((mode) => (
            <ToggleButton
              pressed={scale === mode}
              onPressedChange={() => setScale(mode)}
              key={mode}
            >
              {mode === 'linear' ? 'Linear' : 'Log'}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="w-full bg-[#0a0a1a] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 320 }}
          role="img"
          aria-label="Unit ball volume and ball-to-cube ratio against dimension"
        >
          {/* horizontal gridlines */}
          {geometry.ticks.map((t) => (
            <g key={t.value}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={t.yPos}
                y2={t.yPos}
                stroke="#1e293b"
                strokeWidth={1}
              />
              <text
                x={PAD.l - 8}
                y={t.yPos + 3}
                textAnchor="end"
                fontSize="9"
                fill="#64748b"
              >
                {t.label}
              </text>
            </g>
          ))}

          {/* axes */}
          <line
            x1={PAD.l}
            x2={PAD.l}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke="#334155"
            strokeWidth={1}
          />
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={H - PAD.b}
            y2={H - PAD.b}
            stroke="#334155"
            strokeWidth={1}
          />
          {xTicks.map((t) => (
            <text
              key={t}
              x={geometry.x(t)}
              y={H - PAD.b + 14}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
            >
              {t}
            </text>
          ))}
          <text
            x={(PAD.l + W - PAD.r) / 2}
            y={H - 6}
            textAnchor="middle"
            fontSize="9"
            fill="#64748b"
          >
            dimension n
          </text>

          {/* selection marker */}
          <line
            x1={geometry.x(n)}
            x2={geometry.x(n)}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke="#f8fafc"
            strokeOpacity={0.28}
            strokeWidth={1}
          />

          {/* curves */}
          <path d={geometry.ratioPath} fill="none" stroke="#22d3ee" strokeWidth={1.75} />
          <path d={geometry.volumePath} fill="none" stroke="#a78bfa" strokeWidth={2} />

          {/* the peak at n = 5 */}
          <circle
            cx={geometry.x(PEAK_BALL_VOLUME_DIMENSION)}
            cy={geometry.yOfVolume(peak)}
            r={4}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={1.75}
          />
          <line
            x1={geometry.x(PEAK_BALL_VOLUME_DIMENSION)}
            x2={geometry.x(PEAK_BALL_VOLUME_DIMENSION) + 46}
            y1={geometry.yOfVolume(peak) - 6}
            y2={geometry.yOfVolume(peak) - 26}
            stroke="#fbbf24"
            strokeWidth={1}
            strokeOpacity={0.7}
          />
          <text
            x={geometry.x(PEAK_BALL_VOLUME_DIMENSION) + 50}
            y={geometry.yOfVolume(peak) - 28}
            fontSize="10"
            fill="#fbbf24"
          >
            peak: n = 5, V = 5.264
          </text>

          {/* current-dimension dots */}
          <circle cx={geometry.x(n)} cy={geometry.yOfVolume(current)} r={4} fill="#c4b5fd" />
          {geometry.ratioVisible(current) && (
            <circle cx={geometry.x(n)} cy={geometry.yOfRatio(current)} r={4} fill="#67e8f9" />
          )}

          {/* legend */}
          <g transform={`translate(${PAD.l + 10}, ${PAD.t + 6})`}>
            <line x1={0} x2={18} y1={0} y2={0} stroke="#a78bfa" strokeWidth={2} />
            <text x={24} y={3} fontSize="10" fill="#c4b5fd">
              unit ball volume
            </text>
            <line x1={0} x2={18} y1={14} y2={14} stroke="#22d3ee" strokeWidth={2} />
            <text x={24} y={17} fontSize="10" fill="#67e8f9">
              ball ÷ surrounding cube
            </text>
          </g>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Dimension n = {n}
          </label>
          <RangeInput
            min={N_MIN}
            max={N_MAX}
            step={1}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Unit ball volume</div>
            <div className="font-mono text-lg font-semibold text-module">
              {formatFromLog10(current.logVolume, 4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Share of the cube</div>
            <div className="font-mono text-lg font-semibold text-cyan-600 dark:text-cyan-400">
              {formatPercentFromLog10(current.logRatio)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Cube ÷ ball</div>
            <div className="font-mono text-lg text-foreground">
              {formatFromLog10(-current.logRatio)}×
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Share of the n = 5 peak</div>
            <div className="font-mono text-lg text-foreground">
              {formatFromLog10(current.logVolume - peak.logVolume, 3)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 5, 8, 12, 24, 50, 100].map((d) => (
            <ToggleButton
              pressed={n === d}
              onPressedChange={() => setN(d)}
              key={d}
              className="font-mono"
            >
              n = {d}
            </ToggleButton>
          ))}
        </div>

        <p className="text-xs text-gray-500">
          The volume of the unit ball is π<sup>n/2</sup> ÷ Γ(n/2 + 1). The numerator grows
          geometrically, the denominator factorially, and the factorial wins from dimension 6
          onward. The cyan curve divides that volume by 2<sup>n</sup>, the volume of the cube
          the ball is inscribed in, and falls faster still: whatever a high-dimensional cube
          contains, almost none of it is anywhere near the middle.
        </p>
      </div>
    </div>
  );
}
