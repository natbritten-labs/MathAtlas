'use client';

import React, { useState, useMemo } from 'react';
import {
  cornerLocus,
  tropicalVertices,
  dualSubdivision,
  newtonPolygon,
  type TropicalMonomial,
} from '@/lib/beautiful-varieties/tropical';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CURVE_SIZE = 400;
const NEWTON_SIZE = 300;
const RANGE = 6;

/** Default lift c_ij = ½(i² + j²) + ¼ij — strictly convex, and the ¼ij term
 *  breaks the square degeneracy so the dual subdivision is a full unimodular
 *  triangulation (d² triangles, every vertex trivalent). */
function defaultC(i: number, j: number): number {
  return 0.5 * (i * i + j * j) + 0.25 * i * j;
}

function buildMonomials(degree: number, coeffs: number[]): TropicalMonomial[] {
  const out: TropicalMonomial[] = [];
  let k = 0;
  for (let i = 0; i <= degree; i++) {
    for (let j = 0; j <= degree - i; j++) {
      out.push({ i, j, c: coeffs[k] ?? defaultC(i, j) });
      k++;
    }
  }
  return out;
}

function defaultCoeffs(degree: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= degree; i++) {
    for (let j = 0; j <= degree - i; j++) out.push(defaultC(i, j));
  }
  return out;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function monLabel(i: number, j: number): string {
  if (i === 0 && j === 0) return '1';
  const part = (v: string, n: number) => (n === 0 ? '' : n === 1 ? v : `${v}${SUP[n]}`);
  return `${part('x', i)}${part('y', j)}`;
}

/**
 * Build tropical plane curves by hand. A tropical polynomial is a minimum of
 * affine functions c + iX + jY; the curve is the corner locus, where the
 * minimum is attained at least twice. Every piece of the curve is dual to an
 * edge of a subdivision of the Newton polygon — hover to see the pairing.
 */
export function TropicalCurveBuilder({ className = '' }: { className?: string }) {
  const [degree, setDegree] = useState(2);
  const [coeffs, setCoeffs] = useState<number[]>(() => defaultCoeffs(2));
  const [hovered, setHovered] = useState<{ p: number; q: number } | null>(null);

  const mons = useMemo(() => buildMonomials(degree, coeffs), [degree, coeffs]);
  const bounds = { xMin: -RANGE, xMax: RANGE, yMin: -RANGE, yMax: RANGE };

  const segments = useMemo(() => cornerLocus(mons, bounds, 'min'), [mons]); // eslint-disable-line react-hooks/exhaustive-deps
  const vertices = useMemo(() => tropicalVertices(mons, bounds, 'min'), [mons]); // eslint-disable-line react-hooks/exhaustive-deps
  const dual = useMemo(() => dualSubdivision(mons, bounds, 'min'), [mons]); // eslint-disable-line react-hooks/exhaustive-deps
  const newton = useMemo(() => newtonPolygon(mons), [mons]);

  const changeDegree = (d: number) => {
    setDegree(d);
    setCoeffs(defaultCoeffs(d));
    setHovered(null);
  };

  const setCoeff = (k: number, v: number) => {
    setCoeffs((c) => {
      const next = [...c];
      next[k] = v;
      return next;
    });
  };

  // Curve-plane transform
  const cx = (X: number) => ((X + RANGE) / (2 * RANGE)) * CURVE_SIZE;
  const cy = (Y: number) => CURVE_SIZE - ((Y + RANGE) / (2 * RANGE)) * CURVE_SIZE;

  // Newton-plane transform
  const pad = 34;
  const nScale = (NEWTON_SIZE - 2 * pad) / degree;
  const nx = (i: number) => pad + i * nScale;
  const ny = (j: number) => NEWTON_SIZE - pad - j * nScale;

  const isHot = (p: number, q: number) =>
    hovered !== null &&
    ((hovered.p === p && hovered.q === q) || (hovered.p === q && hovered.q === p));

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex gap-2">
          {[1, 2, 3].map((d) => (
            <ToggleButton
              pressed={degree === d}
              onPressedChange={() => changeDegree(d)}
              size="default"
              key={d}
            >
              Degree {d}
            </ToggleButton>
          ))}
        </div>
        <ActionButton onClick={() => setCoeffs(defaultCoeffs(degree))} size="default">
          Reset coefficients
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          {vertices.length} vertices &middot; {dual.cells.length} dual triangles
        </span>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* The tropical curve */}
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto">
          <svg width={CURVE_SIZE} height={CURVE_SIZE}>
            {/* axes */}
            <line x1={cx(-RANGE)} y1={cy(0)} x2={cx(RANGE)} y2={cy(0)} stroke="#1f2937" strokeWidth={1} />
            <line x1={cx(0)} y1={cy(-RANGE)} x2={cx(0)} y2={cy(RANGE)} stroke="#1f2937" strokeWidth={1} />

            {segments.map((s, idx) => {
              const hot = isHot(s.p, s.q);
              return (
                <line
                  key={idx}
                  x1={cx(s.x1)}
                  y1={cy(s.y1)}
                  x2={cx(s.x2)}
                  y2={cy(s.y2)}
                  stroke={hot ? '#f0abfc' : '#d946ef'}
                  strokeWidth={hot ? 5 : 2.6}
                  strokeLinecap="round"
                  opacity={hovered && !hot ? 0.25 : 1}
                  onMouseEnter={() => setHovered({ p: s.p, q: s.q })}
                  onMouseLeave={() => setHovered(null)}
                  style={{ cursor: 'pointer' }}
                />
              );
            })}

            {vertices.map((v, idx) => (
              <circle
                key={idx}
                cx={cx(v.x)}
                cy={cy(v.y)}
                r={4.5}
                fill="#fdf4ff"
                stroke="#d946ef"
                strokeWidth={1.5}
                opacity={hovered ? 0.4 : 1}
              />
            ))}

            <text x={CURVE_SIZE - 30} y={cy(0) - 8} fill="#4b5563" fontSize={11} className="font-mono">
              X
            </text>
            <text x={cx(0) + 8} y={16} fill="#4b5563" fontSize={11} className="font-mono">
              Y
            </text>
          </svg>
          <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
            the tropical curve: where min(c + iX + jY) is achieved twice
          </div>
        </div>

        {/* Newton polygon + dual subdivision */}
        <div className="space-y-3 mx-auto">
          <div className="rounded-lg border border-border bg-gray-950 p-2">
            <svg width={NEWTON_SIZE} height={NEWTON_SIZE}>
              {/* Newton polygon outline */}
              <polygon
                points={newton.map(([i, j]) => `${nx(i)},${ny(j)}`).join(' ')}
                fill="#d946ef"
                fillOpacity={0.07}
                stroke="#7e2a86"
                strokeWidth={2}
              />

              {/* dual subdivision cells */}
              {dual.cells.map((cell, idx) => (
                <polygon
                  key={`c${idx}`}
                  points={cell.map(([i, j]) => `${nx(i)},${ny(j)}`).join(' ')}
                  fill="#d946ef"
                  fillOpacity={0.1}
                  stroke="none"
                />
              ))}

              {/* dual edges */}
              {dual.edges.map((e, idx) => {
                const a = mons[e.p];
                const b = mons[e.q];
                const hot = isHot(e.p, e.q);
                return (
                  <line
                    key={`e${idx}`}
                    x1={nx(a.i)}
                    y1={ny(a.j)}
                    x2={nx(b.i)}
                    y2={ny(b.j)}
                    stroke={hot ? '#f0abfc' : '#a855f7'}
                    strokeWidth={hot ? 5 : 2}
                    strokeLinecap="round"
                    opacity={hovered && !hot ? 0.25 : 1}
                    onMouseEnter={() => setHovered({ p: e.p, q: e.q })}
                    onMouseLeave={() => setHovered(null)}
                    style={{ cursor: 'pointer' }}
                  />
                );
              })}

              {/* lattice points = monomials */}
              {mons.map((m, k) => (
                <g key={k}>
                  <circle cx={nx(m.i)} cy={ny(m.j)} r={5} fill="#f5d0fe" stroke="#d946ef" strokeWidth={1.5} />
                  <text
                    x={nx(m.i)}
                    y={ny(m.j) - 11}
                    textAnchor="middle"
                    fontSize={10}
                    fill="#c084fc"
                    className="font-mono"
                  >
                    {monLabel(m.i, m.j)}
                  </text>
                </g>
              ))}
            </svg>
            <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
              Newton polygon, subdivided — one triangle per curve vertex
            </div>
          </div>

          <div className="bg-muted/50 rounded-md p-3 text-xs text-foreground/80 min-h-[64px] max-w-[300px]">
            {hovered ? (
              <>
                <span className="font-semibold text-module">
                  {monLabel(mons[hovered.p].i, mons[hovered.p].j)} &harr;{' '}
                  {monLabel(mons[hovered.q].i, mons[hovered.q].j)}
                </span>
                <br />
                This edge of the curve is where those two monomials tie for the minimum. It runs{' '}
                <em>perpendicular</em> to the dual edge joining their exponents — rotate one by a
                right angle and you get the other.
              </>
            ) : (
              <>Hover any edge, in either panel, to see its partner in the other.</>
            )}
          </div>
        </div>
      </div>

      {/* Coefficient sliders */}
      <div className="bg-muted/50 rounded-md p-4">
        <div className="text-sm font-semibold text-module mb-3">
          Coefficients c<sub>ij</sub> of the tropical polynomial
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-2">
          {mons.map((m, k) => (
            <div key={k}>
              <label className="block text-xs text-muted-foreground mb-0.5 font-mono">
                {monLabel(m.i, m.j)}: {m.c.toFixed(2)}
              </label>
              <RangeInput
                min={-2}
                max={6}
                step={0.05}
                value={m.c}
                onChange={(e) => setCoeff(k, Number(e.target.value))}
                className="w-full"
              />
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Every vertex is <strong>balanced</strong>: give each edge leaving it a primitive integer
        direction vector, weight it by the lattice length of its dual edge, and the vectors sum to
        zero. That single condition is what makes tropical curves behave like algebraic ones —
        it is the tropical shadow of the fact that a polynomial has as many roots as its degree.
        Push the sliders far enough and edges collapse: the curve degenerates exactly when the
        dual subdivision stops being a full triangulation.
      </p>
    </div>
  );
}
