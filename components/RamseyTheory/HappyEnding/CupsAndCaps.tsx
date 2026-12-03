'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Cups and caps — the engine inside the Erdős–Szekeres proof
// ---------------------------------------------------------------------------
// Sort the points left to right. A cup is a subsequence whose slopes increase,
// a cap one whose slopes decrease. The longest of each is a two-index dynamic
// program, recomputed on every pointer move, and the number f(a,b) it is being
// compared against is the same binomial coefficient that produced the 1935
// upper bound on ES(n).
// ---------------------------------------------------------------------------

const W = 660;
const H = 380;
const PAD = { l: 34, r: 34, t: 30, b: 34 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;
const HIT_RADIUS = 17;
const MAX_POINTS = 12;

interface Pt {
  /** Unit coordinates, y measured upward so that "cup" means what it says. */
  x: number;
  y: number;
}

const sx = (p: Pt) => PAD.l + p.x * PLOT_W;
const sy = (p: Pt) => PAD.t + (1 - p.y) * PLOT_H;

/**
 * Six points with no 4-cup and no 4-cap: a 3-point cap low on the left, a
 * 3-point cup high on the right, positioned so that every slope from the left
 * group to the right group beats every slope inside either group. This is the
 * extremal configuration for f(4,4) = 7.
 */
const EXTREMAL_SIX: Pt[] = [
  { x: 0.03, y: 0.05 },
  { x: 0.124, y: 0.134 },
  { x: 0.218, y: 0.161 },
  { x: 0.782, y: 0.839 },
  { x: 0.876, y: 0.867 },
  { x: 0.97, y: 0.95 },
];

const ARC_SEVEN: Pt[] = [
  { x: 0.05, y: 0.14 },
  { x: 0.2, y: 0.52 },
  { x: 0.34, y: 0.76 },
  { x: 0.5, y: 0.88 },
  { x: 0.66, y: 0.79 },
  { x: 0.81, y: 0.55 },
  { x: 0.95, y: 0.16 },
];

function scatter(count: number, seed: number): Pt[] {
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => ({
    x: 0.04 + (i / (count - 1)) * 0.92 + (random() - 0.5) * 0.03,
    y: 0.08 + random() * 0.84,
  }));
}

/** Twice the signed area of (a, b, c); positive means the slopes increase. */
function cross(a: Pt, b: Pt, c: Pt): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

interface Chains {
  /** Indices into the x-sorted array. */
  cup: number[];
  cap: number[];
  sorted: Pt[];
  order: number[];
}

/** Longest cup and longest cap, with the chains themselves reconstructed. */
function longestChains(points: Pt[]): Chains {
  const order = points.map((_, i) => i).sort((a, b) => points[a].x - points[b].x);
  const sorted = order.map((i) => points[i]);
  const n = sorted.length;
  if (n < 2) {
    const trivial = Array.from({ length: n }, (_, i) => i);
    return { cup: trivial, cap: trivial, sorted, order };
  }

  const make = () =>
    Array.from({ length: n }, () => ({
      len: new Array<number>(n).fill(2),
      prev: new Array<number>(n).fill(-1),
    }));
  const cupTable = make();
  const capTable = make();

  let bestCup = { len: 2, i: 0, j: 1 };
  let bestCap = { len: 2, i: 0, j: 1 };

  for (let j = 1; j < n; j++) {
    for (let i = 0; i < j; i++) {
      for (let k = 0; k < i; k++) {
        const turn = cross(sorted[k], sorted[i], sorted[j]);
        if (turn > 0 && cupTable[k].len[i] + 1 > cupTable[i].len[j]) {
          cupTable[i].len[j] = cupTable[k].len[i] + 1;
          cupTable[i].prev[j] = k;
        }
        if (turn < 0 && capTable[k].len[i] + 1 > capTable[i].len[j]) {
          capTable[i].len[j] = capTable[k].len[i] + 1;
          capTable[i].prev[j] = k;
        }
      }
      if (cupTable[i].len[j] > bestCup.len) bestCup = { len: cupTable[i].len[j], i, j };
      if (capTable[i].len[j] > bestCap.len) bestCap = { len: capTable[i].len[j], i, j };
    }
  }

  const walk = (
    table: Array<{ len: number[]; prev: number[] }>,
    start: { i: number; j: number },
  ) => {
    const chain = [start.j, start.i];
    let i = start.i;
    let j = start.j;
    while (table[i].prev[j] >= 0) {
      const k = table[i].prev[j];
      chain.push(k);
      j = i;
      i = k;
    }
    return chain.reverse();
  };

  return {
    cup: walk(cupTable, bestCup),
    cap: walk(capTable, bestCap),
    sorted,
    order,
  };
}

function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const j = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= j; i++) result = (result * (n - j + i)) / i;
  return Math.round(result);
}

/** f(a,b) — the fewest points that force an a-cup or a b-cap. */
const forcePoint = (a: number, b: number) => binomial(a + b - 4, a - 2) + 1;

const TABLE_RANGE = [2, 3, 4, 5, 6];

function chainPath(chain: number[], sorted: Pt[]): string {
  return chain.map((i, k) => `${k === 0 ? 'M' : 'L'}${sx(sorted[i])},${sy(sorted[i])}`).join(' ');
}

export function CupsAndCaps() {
  const [points, setPoints] = useState<Pt[]>(EXTREMAL_SIX);
  const [dragging, setDragging] = useState<number | null>(null);
  const [seed, setSeed] = useState(3);
  const [show, setShow] = useState<'both' | 'cup' | 'cap'>('both');
  const svgRef = useRef<SVGSVGElement>(null);

  const chains = useMemo(() => longestChains(points), [points]);
  const cupLength = chains.cup.length;
  const capLength = chains.cap.length;

  const a = cupLength + 1;
  const b = capLength + 1;
  const capacity = forcePoint(a, b) - 1;

  const toUnit = useCallback((clientX: number, clientY: number): Pt | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    const py = ((clientY - rect.top) / rect.height) * H;
    return {
      x: Math.min(1, Math.max(0, (px - PAD.l) / PLOT_W)),
      y: Math.min(1, Math.max(0, 1 - (py - PAD.t) / PLOT_H)),
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const unit = toUnit(e.clientX, e.clientY);
    if (!unit) return;
    let hit = -1;
    let best = HIT_RADIUS;
    for (let i = 0; i < points.length; i++) {
      const d = Math.hypot(sx(points[i]) - sx(unit), sy(points[i]) - sy(unit));
      if (d < best) {
        best = d;
        hit = i;
      }
    }
    if (hit >= 0) {
      svgRef.current?.setPointerCapture(e.pointerId);
      setDragging(hit);
    } else if (points.length < MAX_POINTS) {
      setPoints((prev) => [...prev, unit]);
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragging === null) return;
    const unit = toUnit(e.clientX, e.clientY);
    if (!unit) return;
    setPoints((prev) => prev.map((p, i) => (i === dragging ? unit : p)));
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    svgRef.current?.releasePointerCapture(e.pointerId);
    setDragging(null);
  };

  const cupSet = new Set(chains.cup);
  const capSet = new Set(chains.cap);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Cups and caps
        </span>
        <span className="font-mono text-sm text-module">
          longest cup {cupLength} · longest cap {capLength}
        </span>
      </div>

      <div className="w-full bg-[#12070c]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full touch-none select-none cursor-crosshair"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="img"
          aria-label={`Point set with longest cup of ${cupLength} points and longest cap of ${capLength} points`}
        >
          {/* the chains */}
          {(show === 'both' || show === 'cap') && (
            <path
              d={chainPath(chains.cap, chains.sorted)}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.9}
            />
          )}
          {(show === 'both' || show === 'cup') && (
            <path
              d={chainPath(chains.cup, chains.sorted)}
              fill="none"
              stroke="#fb7185"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.9}
            />
          )}

          {/* the points, ringed by whichever chains use them */}
          {chains.sorted.map((p, i) => {
            const inCup = cupSet.has(i) && show !== 'cap';
            const inCap = capSet.has(i) && show !== 'cup';
            return (
              <g key={chains.order[i]}>
                {inCap && (
                  <circle cx={sx(p)} cy={sy(p)} r={10} fill="none" stroke="#38bdf8" strokeWidth={1.5} />
                )}
                <circle
                  cx={sx(p)}
                  cy={sy(p)}
                  r={inCup ? 6.5 : 5.5}
                  fill={inCup ? '#fda4af' : inCap ? '#7dd3fc' : '#64748b'}
                />
              </g>
            );
          })}

          <text x={PAD.l} y={18} fontSize="10" fill="#fda4af">
            cup — slopes increasing
          </text>
          <text x={PAD.l + 168} y={18} fontSize="10" fill="#7dd3fc">
            cap — slopes decreasing
          </text>
          <text x={W - PAD.r} y={H - 10} textAnchor="end" fontSize="10" fill="#8b7580">
            drag a point, or click empty space to drop another
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPoints(EXTREMAL_SIX)}>
            Extremal six
          </ActionButton>
          <ActionButton onClick={() => setPoints(ARC_SEVEN)}>
            One long cap
          </ActionButton>
          <ActionButton
            onClick={() => {
              const next = seed + 1;
              setSeed(next);
              setPoints(scatter(Math.max(6, points.length), next * 2654435761));
            }}
          >
            Scatter
          </ActionButton>
          <ActionButton
            onClick={() => setPoints((prev) => (prev.length > 3 ? prev.slice(0, -1) : prev))}
            disabled={points.length <= 3}
          >
            Remove last
          </ActionButton>
          <div className="ml-auto flex gap-1.5">
            {(['both', 'cup', 'cap'] as const).map((mode) => (
              <ToggleButton
                pressed={show === mode}
                onPressedChange={() => setShow(mode)}
                key={mode}
              >
                {mode === 'both' ? 'Both' : mode === 'cup' ? 'Cup only' : 'Cap only'}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-xs text-muted-foreground">Points</div>
                <div className="font-mono text-lg font-semibold text-foreground">
                  {points.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Longest cup</div>
                <div className="font-mono text-lg font-semibold text-module">
                  {cupLength}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Longest cap</div>
                <div className="font-mono text-lg font-semibold text-sky-600 dark:text-sky-400">
                  {capLength}
                </div>
              </div>
            </div>
            <p className="text-sm text-foreground/80">
              No {a}-cup and no {b}-cap, so this set can hold at most{' '}
              <strong>{capacity}</strong> points. It holds {points.length}.
              {points.length === capacity && (
                <span className="text-module">
                  {' '}
                  That is extremal — one more point and a longer chain is forced.
                </span>
              )}
            </p>
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">
              f(a, b) = f(a−1, b) + f(a, b−1) − 1
            </div>
            <div className="overflow-x-auto">
              <table className="text-xs font-mono border-collapse">
                <tbody>
                  <tr>
                    <td className="px-2 py-0.5 text-gray-400">a\b</td>
                    {TABLE_RANGE.map((col) => (
                      <td key={col} className="px-2 py-0.5 text-gray-400 text-center">
                        {col}
                      </td>
                    ))}
                  </tr>
                  {TABLE_RANGE.map((row) => (
                    <tr key={row}>
                      <td className="px-2 py-0.5 text-gray-400">{row}</td>
                      {TABLE_RANGE.map((col) => {
                        const highlighted = row === a && col === b;
                        return (
                          <td
                            key={col}
                            className={`px-2 py-0.5 text-center rounded ${
                              highlighted
                                ? 'bg-primary text-primary-foreground'
                                : 'text-foreground/80'
                            }`}
                          >
                            {forcePoint(row, col)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          The recursion is the whole proof. A set with no a-cup and no b-cap has
          at most f(a,b) − 1 = C(a+b−4, a−2) points, because you can split the
          points by whether they end a long cup or a long cap. An n-cup and an
          n-cap are both in convex position, so f(n,n) points force a convex
          n-gon: ES(n) ≤ C(2n−4, n−2) + 1. That is the 1935 bound, and it is the
          same binomial coefficient that Erdős and Szekeres used the same year to
          prove R(k,k) &lt; 4ᵏ.
        </p>
      </div>
    </div>
  );
}
