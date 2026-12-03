'use client';

import React, { useState, useMemo, useCallback } from 'react';

// Minimize -x - y subject to:
// g1: x + 2y <= 4
// g2: x + y <= 3
// g3: -x <= 0  (x >= 0)
// g4: -y <= 0  (y >= 0)

interface Constraint {
  label: string;
  g: (x: number, y: number) => number; // g(x,y) <= 0 form
  display: string;
  nx: number; // normal direction for gradient
  ny: number;
}

const CONSTRAINTS: Constraint[] = [
  { label: 'g\u2081', g: (x, y) => x + 2 * y - 4, display: 'x + 2y \u2264 4', nx: 1, ny: 2 },
  { label: 'g\u2082', g: (x, y) => x + y - 3, display: 'x + y \u2264 3', nx: 1, ny: 1 },
  { label: 'g\u2083', g: (x) => -x, display: 'x \u2265 0', nx: -1, ny: 0 },
  { label: 'g\u2084', g: (_x, y) => -y, display: 'y \u2265 0', nx: 0, ny: -1 },
];

// Feasible region vertices (computed from constraint intersections)
const VERTICES = [
  { x: 0, y: 0 },
  { x: 3, y: 0 },
  { x: 2, y: 1 },
  { x: 0, y: 2 },
];

// Optimum: minimize -x-y => maximize x+y. At (2,1): x+y=3 (highest)
const OPTIMUM = { x: 2, y: 1 };
const OPT_F = -(OPTIMUM.x + OPTIMUM.y); // -3

// KKT multipliers at optimum
// Active: g2 (x+y=3), g1 inactive (2+2=4, active!). Actually check: 2+2*1=4, so g1 is active too!
// g1 active: x+2y-4=0 at (2,1), g2 active: x+y-3=0 at (2,1)
// Stationarity: -∇f = λ1∇g1 + λ2∇g2 => (1,1) = λ1(1,2) + λ2(1,1)
// 1 = λ1 + λ2, 1 = 2λ1 + λ2 => λ1 = 0, wait: 1=λ1+λ2, 1=2λ1+λ2 => subtract: 0=λ1 => λ1=0? No...
// From eq2-eq1: 0 = λ1, so λ1=0 and λ2=1. But then g1 is active with λ1=0. Actually that's fine (degenerate).
// Let me recheck: Actually g1 at (2,1): 2+2*1=4 yes active. g2: 2+1=3 yes active.
// ∇f = (-1,-1), so -∇f = (1,1). ∇g1=(1,2), ∇g2=(1,1).
// (1,1) = λ1(1,2) + λ2(1,1). x: 1=λ1+λ2, y: 1=2λ1+λ2. Subtract: 0=λ1. λ1=0, λ2=1.
const LAMBDAS = [0, 1, 0, 0];

const SVG_W = 500;
const SVG_H = 400;
const SCALE = 80;
const OX = 60;
const OY = SVG_H - 50;

function toSvgX(x: number) {
  return OX + x * SCALE;
}
function toSvgY(y: number) {
  return OY - y * SCALE;
}

export function KKTConditionsDemo() {
  const [hoveredConstraint, setHoveredConstraint] = useState<number | null>(null);

  const constraintStatus = useMemo(() => {
    return CONSTRAINTS.map((c, i) => {
      const val = c.g(OPTIMUM.x, OPTIMUM.y);
      const active = Math.abs(val) < 0.001;
      return {
        ...c,
        active,
        lambda: LAMBDAS[i],
        gVal: val,
      };
    });
  }, []);

  const contourLevels = useMemo(() => {
    const levels: number[] = [];
    for (let v = -4; v <= 1; v += 0.5) {
      levels.push(v);
    }
    return levels;
  }, []);

  const renderContours = useCallback(() => {
    return contourLevels.map((level) => {
      // -x - y = level => y = -x - level
      const x0 = 0;
      const y0 = -x0 - level;
      const x1 = 5;
      const y1 = -x1 - level;
      const isOpt = Math.abs(level - OPT_F) < 0.01;
      return (
        <line
          key={level}
          x1={toSvgX(x0)}
          y1={toSvgY(y0)}
          x2={toSvgX(x1)}
          y2={toSvgY(y1)}
          stroke={isOpt ? '#818cf8' : '#334155'}
          strokeWidth={isOpt ? 2 : 0.8}
          strokeDasharray={isOpt ? '' : '4 4'}
          opacity={isOpt ? 1 : 0.5}
        />
      );
    });
  }, [contourLevels]);

  const feasiblePath = useMemo(() => {
    const pts = VERTICES.map((v) => `${toSvgX(v.x)},${toSvgY(v.y)}`).join(' ');
    return pts;
  }, []);

  const renderConstraintLines = useCallback(() => {
    const lines: React.ReactNode[] = [];
    // g1: x + 2y = 4
    lines.push(
      <line key="c1" x1={toSvgX(0)} y1={toSvgY(2)} x2={toSvgX(4)} y2={toSvgY(0)}
        stroke={hoveredConstraint === 0 ? '#818cf8' : '#64748b'}
        strokeWidth={hoveredConstraint === 0 ? 2.5 : 1.5} />,
    );
    // g2: x + y = 3
    lines.push(
      <line key="c2" x1={toSvgX(0)} y1={toSvgY(3)} x2={toSvgX(3)} y2={toSvgY(0)}
        stroke={hoveredConstraint === 1 ? '#818cf8' : '#64748b'}
        strokeWidth={hoveredConstraint === 1 ? 2.5 : 1.5} />,
    );
    // x=0 and y=0 are the axes
    return lines;
  }, [hoveredConstraint]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-1 bg-gray-950 flex justify-center">
        <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="max-w-full">
          <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#0a0a1a" />

          {/* Grid */}
          {[0, 1, 2, 3, 4].map((v) => (
            <g key={`grid-${v}`}>
              <line x1={toSvgX(v)} y1={toSvgY(0)} x2={toSvgX(v)} y2={toSvgY(4)} stroke="#1a1a2e" strokeWidth="0.5" />
              <line x1={toSvgX(0)} y1={toSvgY(v)} x2={toSvgX(4)} y2={toSvgY(v)} stroke="#1a1a2e" strokeWidth="0.5" />
              <text x={toSvgX(v)} y={toSvgY(0) + 16} fill="#6b7280" fontSize="10" textAnchor="middle" fontFamily="monospace">{v}</text>
              {v > 0 && (
                <text x={toSvgX(0) - 10} y={toSvgY(v) + 4} fill="#6b7280" fontSize="10" textAnchor="end" fontFamily="monospace">{v}</text>
              )}
            </g>
          ))}

          {/* Axes */}
          <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(4.5)} y2={toSvgY(0)} stroke="#475569" strokeWidth="1" />
          <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(0)} y2={toSvgY(3.5)} stroke="#475569" strokeWidth="1" />
          <text x={toSvgX(4.5) + 8} y={toSvgY(0) + 4} fill="#94a3b8" fontSize="12" fontFamily="sans-serif">x</text>
          <text x={toSvgX(0) + 6} y={toSvgY(3.5) - 4} fill="#94a3b8" fontSize="12" fontFamily="sans-serif">y</text>

          {/* Objective contours */}
          {renderContours()}

          {/* Feasible region */}
          <polygon points={feasiblePath} fill="rgba(99,102,241,0.12)" stroke="rgba(129,140,248,0.4)" strokeWidth="1" />

          {/* Constraint boundary lines */}
          {renderConstraintLines()}

          {/* Constraint labels */}
          <text x={toSvgX(1.5)} y={toSvgY(1.25) - 8} fill="#94a3b8" fontSize="10" fontFamily="sans-serif">x+2y=4</text>
          <text x={toSvgX(0.8)} y={toSvgY(2.2) - 4} fill="#94a3b8" fontSize="10" fontFamily="sans-serif">x+y=3</text>

          {/* Vertices */}
          {VERTICES.map((v, i) => (
            <circle key={i} cx={toSvgX(v.x)} cy={toSvgY(v.y)} r="3" fill="#475569" />
          ))}

          {/* Optimum */}
          <circle cx={toSvgX(OPTIMUM.x)} cy={toSvgY(OPTIMUM.y)} r="7" fill="none" stroke="#818cf8" strokeWidth="2" />
          <circle cx={toSvgX(OPTIMUM.x)} cy={toSvgY(OPTIMUM.y)} r="3" fill="#818cf8" />
          <text x={toSvgX(OPTIMUM.x) + 12} y={toSvgY(OPTIMUM.y) - 8} fill="#818cf8" fontSize="11" fontFamily="sans-serif" fontWeight="bold">
            optimum (2, 1)
          </text>
          <text x={toSvgX(OPTIMUM.x) + 12} y={toSvgY(OPTIMUM.y) + 6} fill="#94a3b8" fontSize="10" fontFamily="monospace">
            f = {OPT_F}
          </text>

          {/* Gradient arrow -∇f at optimum */}
          <line x1={toSvgX(OPTIMUM.x)} y1={toSvgY(OPTIMUM.y)} x2={toSvgX(OPTIMUM.x + 0.5)} y2={toSvgY(OPTIMUM.y + 0.5)} stroke="#22d3ee" strokeWidth="2" markerEnd="url(#arrowCyan)" />
          <defs>
            <marker id="arrowCyan" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="#22d3ee" />
            </marker>
          </defs>
          <text x={toSvgX(OPTIMUM.x + 0.5) + 4} y={toSvgY(OPTIMUM.y + 0.5) - 4} fill="#22d3ee" fontSize="10" fontFamily="sans-serif">-{'\u2207f'}</text>

          {/* Title */}
          <text x={SVG_W / 2} y="18" fill="#e2e8f0" fontSize="13" fontFamily="sans-serif" textAnchor="middle">
            KKT Conditions: min -x-y, feasible region
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        {/* Constraint status */}
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2">Constraints at optimum (2, 1)</h4>
          <div className="grid grid-cols-2 gap-2">
            {constraintStatus.map((c, i) => (
              <div
                key={i}
                className={`p-2 rounded text-xs font-mono border ${
                  c.active
                    ? 'border-indigo-400 dark:border-indigo-500 bg-primary/10'
                    : 'border-border bg-secondary'
                }`}
                onMouseEnter={() => setHoveredConstraint(i)}
                onMouseLeave={() => setHoveredConstraint(null)}
              >
                <span className={c.active ? 'text-module font-bold' : 'text-muted-foreground'}>
                  {c.label}: {c.display}
                </span>
                <span className="ml-2 text-muted-foreground">
                  [{c.active ? 'active' : 'inactive'}] {'\u03BB'}={c.lambda}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* KKT conditions checklist */}
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2">KKT Conditions</h4>
          <div className="space-y-1.5">
            {[
              {
                name: 'Stationarity',
                desc: '\u2207f + \u03BB\u2081\u2207g\u2081 + \u03BB\u2082\u2207g\u2082 = 0  \u2192  (-1,-1) + 0\u00B7(1,2) + 1\u00B7(1,1) = (0,0)',
                ok: true,
              },
              {
                name: 'Primal feasibility',
                desc: 'g\u1D62(x*) \u2264 0 for all i  \u2192  all constraints satisfied at (2,1)',
                ok: true,
              },
              {
                name: 'Dual feasibility',
                desc: '\u03BB\u1D62 \u2265 0 for all i  \u2192  \u03BB = [0, 1, 0, 0] \u2265 0',
                ok: true,
              },
              {
                name: 'Complementary slackness',
                desc: '\u03BB\u1D62 g\u1D62(x*) = 0 for all i  \u2192  only \u03BB\u2082=1 is nonzero, and g\u2082=0 (active)',
                ok: true,
              },
            ].map((cond) => (
              <div key={cond.name} className="flex items-start gap-2 p-2 rounded bg-secondary">
                <span className="text-green-500 font-bold text-sm mt-0.5">{cond.ok ? '\u2713' : '\u2717'}</span>
                <div>
                  <div className="text-sm font-medium text-foreground/80">{cond.name}</div>
                  <div className="text-xs text-muted-foreground font-mono">{cond.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          The KKT conditions are necessary for optimality in constrained optimization with inequality
          constraints. At the optimum, active constraints (on the boundary) can have positive multipliers,
          while inactive constraints must have zero multipliers (complementary slackness).
        </p>
      </div>
    </div>
  );
}
