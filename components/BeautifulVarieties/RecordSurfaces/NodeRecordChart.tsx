'use client';

import React, { useState, useMemo } from 'react';
import { NODE_RECORDS, miyaokaBound } from '@/lib/beautiful-varieties/record-surfaces';

const W = 720;
const H = 420;
const M = { top: 24, right: 26, bottom: 46, left: 62 };

/**
 * The record ladder as a chart: best known construction against the proven
 * upper bound, with the still-unknown gap shaded. Everything from degree 7 up
 * is an open problem.
 */
export function NodeRecordChart({ className = '' }: { className?: string }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [logScale, setLogScale] = useState(true);

  const records = NODE_RECORDS.filter((r) => r.degree >= 2);
  const dMin = 2;
  const dMax = Math.max(...records.map((r) => r.degree));
  const vMax = Math.max(...records.map((r) => Math.max(r.upperBound, miyaokaBound(r.degree))));

  const plotW = W - M.left - M.right;
  const plotH = H - M.top - M.bottom;

  const sx = (d: number) => M.left + ((d - dMin) / (dMax - dMin)) * plotW;
  const sy = useMemo(() => {
    if (!logScale) return (v: number) => M.top + plotH - (v / vMax) * plotH;
    const lo = Math.log(1);
    const hi = Math.log(vMax);
    return (v: number) =>
      M.top + plotH - ((Math.log(Math.max(v, 1)) - lo) / (hi - lo)) * plotH;
  }, [logScale, vMax, plotH]);

  // Shaded band between best-known construction and proven ceiling
  const bandPath = useMemo(() => {
    const top = records.map((r) => `${sx(r.degree)},${sy(r.upperBound)}`);
    const bottom = [...records].reverse().map((r) => `${sx(r.degree)},${sy(r.best)}`);
    return `M ${top.join(' L ')} L ${bottom.join(' L ')} Z`;
  }, [records, sy]); // eslint-disable-line react-hooks/exhaustive-deps

  const miyaokaPath = useMemo(() => {
    const pts: string[] = [];
    for (let d = Math.max(dMin, 3); d <= dMax; d += 0.25) pts.push(`${sx(d)},${sy(miyaokaBound(d))}`);
    return `M ${pts.join(' L ')}`;
  }, [sy]); // eslint-disable-line react-hooks/exhaustive-deps

  const bestPath = `M ${records.map((r) => `${sx(r.degree)},${sy(r.best)}`).join(' L ')}`;
  const active = hovered !== null ? records.find((r) => r.degree === hovered) : null;

  const yTicks = logScale ? [1, 4, 16, 65, 250, 900] : [0, 200, 400, 600, 800];

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={logScale}
            onChange={(e) => setLogScale(e.target.checked)}
            className="rounded border-gray-300 text-fuchsia-600 focus:ring-fuchsia-500"
          />
          Logarithmic node axis
        </label>
        <div className="flex flex-wrap gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-foreground/80">
            <span className="inline-block w-4 h-0.5 bg-fuchsia-500" /> best known construction
          </span>
          <span className="flex items-center gap-1.5 text-foreground/80">
            <span className="inline-block w-4 h-0.5 bg-amber-400" /> Miyaoka bound
          </span>
          <span className="flex items-center gap-1.5 text-foreground/80">
            <span className="inline-block w-3 h-3 rounded-sm bg-amber-400/25" /> nobody knows
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-gray-950 p-2 overflow-x-auto">
        <svg width={W} height={H} className="min-w-[680px]">
          {/* grid + y ticks */}
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={M.left} y1={sy(v)} x2={W - M.right} y2={sy(v)} stroke="#1f2937" strokeWidth={1} />
              <text x={M.left - 9} y={sy(v) + 4} textAnchor="end" fontSize={11} fill="#6b7280" className="font-mono">
                {v}
              </text>
            </g>
          ))}

          {/* x ticks */}
          {records.map((r) => (
            <text
              key={r.degree}
              x={sx(r.degree)}
              y={H - M.bottom + 18}
              textAnchor="middle"
              fontSize={11}
              fill={hovered === r.degree ? '#f0abfc' : '#6b7280'}
              className="font-mono"
            >
              {r.degree}
            </text>
          ))}
          <text x={M.left + plotW / 2} y={H - 8} textAnchor="middle" fontSize={12} fill="#9ca3af">
            degree d
          </text>
          <text
            x={16}
            y={M.top + plotH / 2}
            textAnchor="middle"
            fontSize={12}
            fill="#9ca3af"
            transform={`rotate(-90, 16, ${M.top + plotH / 2})`}
          >
            number of nodes
          </text>

          {/* the unknown band */}
          <path d={bandPath} fill="#fbbf24" fillOpacity={0.18} stroke="none" />

          {/* Miyaoka bound */}
          <path d={miyaokaPath} fill="none" stroke="#fbbf24" strokeWidth={1.8} strokeDasharray="5 4" />

          {/* best-known constructions */}
          <path d={bestPath} fill="none" stroke="#d946ef" strokeWidth={2.4} />

          {/* points */}
          {records.map((r) => (
            <g
              key={r.degree}
              onMouseEnter={() => setHovered(r.degree)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={sx(r.degree) - 14}
                y={M.top}
                width={28}
                height={plotH}
                fill="transparent"
              />
              <circle
                cx={sx(r.degree)}
                cy={sy(r.best)}
                r={hovered === r.degree ? 7 : 5}
                fill={r.exact ? '#f0abfc' : '#0a0a1a'}
                stroke="#d946ef"
                strokeWidth={2.2}
              />
              {!r.exact && (
                <circle cx={sx(r.degree)} cy={sy(r.upperBound)} r={3.5} fill="#fbbf24" opacity={0.9} />
              )}
            </g>
          ))}

          {/* proven / open divider */}
          <line
            x1={sx(6.5)}
            y1={M.top}
            x2={sx(6.5)}
            y2={M.top + plotH}
            stroke="#4b5563"
            strokeWidth={1}
            strokeDasharray="3 4"
          />
          <text x={sx(6.5) - 8} y={M.top + 14} textAnchor="end" fontSize={10} fill="#6b7280">
            solved
          </text>
          <text x={sx(6.5) + 8} y={M.top + 14} fontSize={10} fill="#fbbf24">
            open
          </text>
        </svg>
      </div>

      <div className="bg-muted/50 rounded-md p-4 min-h-[92px]">
        {active ? (
          <>
            <div className="flex flex-wrap items-baseline gap-x-3 mb-1">
              <span className="text-sm font-semibold text-module">
                Degree {active.degree}: {active.surface}
              </span>
              <span className="text-xs text-muted-foreground">
                {active.discoverer}
                {active.year ? `, ${active.year}` : ''}
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  active.exact
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                }`}
              >
                {active.exact
                  ? `μ(${active.degree}) = ${active.best}, settled`
                  : `${active.best} ≤ μ(${active.degree}) ≤ ${active.upperBound}, open`}
              </span>
            </div>
            <p className="text-sm text-foreground/80">{active.story}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Hover a degree to read its story. Filled dots are settled records; hollow dots are
            merely the best anyone has managed so far, with the small amber dot marking the proven
            ceiling above them.
          </p>
        )}
      </div>
    </div>
  );
}
