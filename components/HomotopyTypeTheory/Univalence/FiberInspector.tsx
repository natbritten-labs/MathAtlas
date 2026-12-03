'use client';

import React, { useMemo, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 460;
const H = 330;
const AX = 120;
const BX = 340;
const CY = 165;

interface MapPreset {
  id: string;
  label: string;
  blurb: string;
  aCount: number;
  bCount: number;
  /** map[i] = index in B that the i-th point of A lands on */
  map: number[];
}

const PRESETS: MapPreset[] = [
  {
    id: 'equivalence',
    label: 'An equivalence',
    blurb:
      'Every fiber has exactly one point. Nothing missed, nothing doubled — over each point of B sits precisely one point of A, whisker and all.',
    aCount: 4,
    bCount: 4,
    map: [2, 0, 3, 1],
  },
  {
    id: 'not-surjective',
    label: 'Not surjective',
    blurb:
      'One point of B is never hit: its fiber is empty. Each nonempty fiber is a single point, so this map is an embedding — but an embedding is only half of being an equivalence.',
    aCount: 3,
    bCount: 4,
    map: [0, 1, 3],
  },
  {
    id: 'two-to-one',
    label: 'A 2-to-1 covering',
    blurb:
      'Every fiber is inhabited, so the map is surjective — but each fiber holds two separate points. Fibers with two points are not propositions, so this is no embedding.',
    aCount: 6,
    bCount: 3,
    map: [0, 0, 1, 1, 2, 2],
  },
  {
    id: 'mixed',
    label: 'Empty and double',
    blurb:
      'The worst of both worlds: one fiber is empty and another holds two points. Neither surjective nor an embedding — a long way from an equivalence.',
    aCount: 4,
    bCount: 4,
    map: [0, 0, 2, 3],
  },
];

function elemY(i: number, n: number): number {
  const spread = n <= 4 ? 58 : 42;
  return CY + (i - (n - 1) / 2) * spread;
}

function elemX(base: number, i: number): number {
  return base + (i % 2 === 0 ? -12 : 12);
}

/** Soft blob outline around a vertical column of points. */
function blobPath(cx: number): string {
  const rx = 56;
  const top = 42;
  const bot = H - 42;
  return [
    `M ${cx} ${top}`,
    `C ${cx + rx} ${top + 8} ${cx + rx + 8} ${CY - 50} ${cx + rx - 6} ${CY}`,
    `C ${cx + rx + 6} ${CY + 55} ${cx + rx - 10} ${bot - 6} ${cx} ${bot}`,
    `C ${cx - rx + 4} ${bot - 4} ${cx - rx - 8} ${CY + 52} ${cx - rx + 5} ${CY}`,
    `C ${cx - rx - 6} ${CY - 55} ${cx - rx + 10} ${top + 4} ${cx} ${top}`,
    'Z',
  ].join(' ');
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';

/**
 * Hover a point of B to inspect its fiber: the preimage points of A, each
 * dragging a whisker path down to the point it lands on. Fiber-size badges
 * update live, and the global verdicts — surjective, embedding, equivalence —
 * update with the chosen map.
 */
export function FiberInspector({ className = '' }: { className?: string }) {
  const [presetId, setPresetId] = useState('equivalence');
  const [hoveredB, setHoveredB] = useState<number | null>(null);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const { fibers, surjective, embedding } = useMemo(() => {
    const fib: number[][] = Array.from({ length: preset.bCount }, () => []);
    preset.map.forEach((b, a) => fib[b].push(a));
    return {
      fibers: fib,
      surjective: fib.every((f) => f.length >= 1),
      embedding: fib.every((f) => f.length <= 1),
    };
  }, [preset]);

  const equivalence = surjective && embedding;
  const litFiber = hoveredB !== null ? new Set(fibers[hoveredB]) : new Set<number>();

  const verdicts: Array<{ label: string; ok: boolean; detail: string }> = [
    { label: 'Surjective', ok: surjective, detail: 'every fiber inhabited' },
    { label: 'Embedding', ok: embedding, detail: 'every fiber a proposition' },
    { label: 'Equivalence', ok: equivalence, detail: 'every fiber contractible' },
  ];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Preset selector */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={presetId === p.id}
            onPressedChange={() => {
              setPresetId(p.id);
              setHoveredB(null);
            }}
            key={p.id}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Diagram */}
        <div className="rounded-lg border border-border bg-gray-950 p-2 shrink-0 mx-auto w-full max-w-[476px]">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto touch-none">
            <defs>
              <marker
                id="fiber-arrow-dim"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#4c1d95" />
              </marker>
              <marker
                id="fiber-arrow-lit"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#c4b5fd" />
              </marker>
            </defs>

            {/* Blob regions */}
            <path d={blobPath(AX)} fill="#1e1b4b" stroke="#4c1d95" strokeWidth={1.5} opacity={0.7} />
            <path d={blobPath(BX)} fill="#1e1b4b" stroke="#4c1d95" strokeWidth={1.5} opacity={0.7} />
            <text x={AX} y={26} textAnchor="middle" fontSize={14} fill="#a78bfa" fontStyle="italic">
              A
            </text>
            <text x={BX} y={26} textAnchor="middle" fontSize={14} fill="#a78bfa" fontStyle="italic">
              B
            </text>
            <text x={(AX + BX) / 2} y={CY - 128} textAnchor="middle" fontSize={13} fill="#8b5cf6" fontStyle="italic">
              f
            </text>

            {/* Whisker arrows: each a ∈ A drags a path down to f(a) */}
            {preset.map.map((b, a) => {
              const x1 = elemX(AX, a) + 9;
              const y1 = elemY(a, preset.aCount);
              const x2 = elemX(BX, b) - 13;
              const y2 = elemY(b, preset.bCount);
              const lit = hoveredB === b;
              const dim = hoveredB !== null && !lit;
              return (
                <path
                  key={`w-${a}`}
                  d={`M ${x1} ${y1} C ${x1 + 60} ${y1} ${x2 - 60} ${y2} ${x2} ${y2}`}
                  fill="none"
                  stroke={lit ? '#c4b5fd' : '#4c1d95'}
                  strokeWidth={lit ? 2.6 : 1.4}
                  opacity={dim ? 0.18 : 1}
                  markerEnd={lit ? 'url(#fiber-arrow-lit)' : 'url(#fiber-arrow-dim)'}
                />
              );
            })}

            {/* Points of A */}
            {Array.from({ length: preset.aCount }, (_, a) => {
              const x = elemX(AX, a);
              const y = elemY(a, preset.aCount);
              const lit = litFiber.has(a);
              const dim = hoveredB !== null && !lit;
              return (
                <g key={`a-${a}`} opacity={dim ? 0.25 : 1}>
                  {lit && (
                    <circle cx={x} cy={y} r={12} fill="#8b5cf6" opacity={0.3}>
                      <animate attributeName="r" values="10;14;10" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={6.5}
                    fill={lit ? '#ede9fe' : '#8b5cf6'}
                    stroke="#c4b5fd"
                    strokeWidth={1}
                  />
                  <text x={x - 14} y={y + 4} textAnchor="end" fontSize={10} fill={lit ? '#ddd6fe' : '#6d28d9'}>
                    a{SUBS[a + 1]}
                  </text>
                </g>
              );
            })}

            {/* Points of B, with live fiber-size badges */}
            {Array.from({ length: preset.bCount }, (_, b) => {
              const x = elemX(BX, b);
              const y = elemY(b, preset.bCount);
              const size = fibers[b].length;
              const lit = hoveredB === b;
              const dim = hoveredB !== null && !lit;
              const badgeColor = size === 0 ? '#fb7185' : size === 1 ? '#34d399' : '#fbbf24';
              return (
                <g
                  key={`b-${b}`}
                  opacity={dim ? 0.25 : 1}
                  onMouseEnter={() => setHoveredB(b)}
                  onMouseLeave={() => setHoveredB(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {lit && (
                    <circle cx={x} cy={y} r={13} fill="#a78bfa" opacity={0.3}>
                      <animate attributeName="r" values="11;15;11" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={lit ? 8 : 6.5}
                    fill={lit ? '#f5f3ff' : '#a78bfa'}
                    stroke="#ddd6fe"
                    strokeWidth={1}
                  />
                  <text x={x + 14} y={y - 6} fontSize={10} fill={lit ? '#ddd6fe' : '#7c3aed'}>
                    y{SUBS[b + 1]}
                  </text>
                  <rect x={x + 12} y={y} width={20} height={13} rx={6.5} fill={badgeColor} opacity={0.9} />
                  <text x={x + 22} y={y + 10} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#0f0a1e">
                    {size}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Side panel */}
        <div className="flex-1 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {verdicts.map((v) => (
              <div
                key={v.label}
                className={`rounded-md p-3 text-center border ${
                  v.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                }`}
              >
                <div
                  className={`text-lg font-bold ${
                    v.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {v.ok ? 'yes' : 'no'}
                </div>
                <div className="text-xs font-semibold text-foreground/80">{v.label}?</div>
                <div className="text-[10px] text-muted-foreground">{v.detail}</div>
              </div>
            ))}
          </div>

          <div className="bg-muted/50 rounded-md p-4 min-h-[92px]">
            {hoveredB !== null ? (
              <>
                <div className="text-sm font-semibold text-module mb-1">
                  fib<sub>f</sub>(y{SUBS[hoveredB + 1]}) —{' '}
                  {fibers[hoveredB].length === 0
                    ? 'empty'
                    : fibers[hoveredB].length === 1
                      ? 'one point'
                      : `${fibers[hoveredB].length} points`}
                </div>
                <p className="text-xs text-foreground/80">
                  {fibers[hoveredB].length === 0 &&
                    'Nothing in A lands here. An empty fiber is certainly not contractible, so f cannot be an equivalence — and it is not even surjective.'}
                  {fibers[hoveredB].length === 1 &&
                    'Exactly one point of A sits over this point, dragging its whisker — the path recording where it lands. A single point with a contractible wiggle of paths: this fiber is contractible.'}
                  {fibers[hoveredB].length >= 2 &&
                    'Two separate points of A land here. A fiber with two distinguishable points is not a proposition, let alone contractible — f identifies things it should keep apart.'}
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Hover a point y of B to light up its fiber: every point of A that lands on y, each
                with its whisker arrow. The badge beside each y counts its fiber.
              </p>
            )}
          </div>

          <div className="bg-primary/10 border border-violet-200 dark:border-violet-900 rounded-md p-4">
            <div className="text-sm font-semibold text-module mb-1">{preset.label}</div>
            <p className="text-xs text-foreground/80">{preset.blurb}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
