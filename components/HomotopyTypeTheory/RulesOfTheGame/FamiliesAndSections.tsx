'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 680;
const H = 400;
const N = 6; // base points n = 0..5
const BASE_Y = 340;
const DOT_Y0 = 300;
const DY = 40;
const colX = (n: number) => 70 + n * 108;
const dotY = (k: number) => DOT_Y0 - k * DY;

type View = 'family' | 'total' | 'section';

const VIEWS: { id: View; label: string }[] = [
  { id: 'family', label: 'The family Fin(n+1)' },
  { id: 'total', label: 'Total space Σ' },
  { id: 'section', label: 'Sections Π' },
];

const TOTAL_POINTS = (N * (N + 1)) / 2; // 21
const SECTION_COUNT = Array.from({ length: N }, (_, n) => n + 1).reduce((a, b) => a * b, 1); // 720

/**
 * A type family drawn as fibers over a base: Fin(n+1) sitting over each
 * natural number n. Toggle between the family, its total space Σ, and
 * dependent functions Π — sections picking one point in every fiber.
 */
export function FamiliesAndSections({ className = '' }: { className?: string }) {
  const [view, setView] = useState<View>('family');
  // userSection[n] = chosen element of Fin(n+1), i.e. 0..n
  const [userSection, setUserSection] = useState<number[]>(() => Array(N).fill(0));

  const isFmax = userSection.every((k, n) => k === n);

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (view !== 'section') return;
    if (e.type === 'pointermove' && (e.buttons & 1) === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) * W) / rect.width;
    const py = ((e.clientY - rect.top) * H) / rect.height;
    let col = -1;
    for (let n = 0; n < N; n++) {
      if (Math.abs(px - colX(n)) < 46) col = n;
    }
    if (col < 0 || py > BASE_Y - 8) return;
    const row = Math.max(0, Math.min(col, Math.round((DOT_Y0 - py) / DY)));
    setUserSection((s) => (s[col] === row ? s : s.map((v, i) => (i === col ? row : v))));
  };

  // staircase outline around all dots, for the total-space view
  const blobPath = (() => {
    const pad = 26;
    const pts: string[] = [`M ${colX(0) - pad} ${DOT_Y0 + pad}`];
    for (let n = 0; n < N; n++) {
      const top = dotY(n) - pad;
      pts.push(`L ${colX(n) - pad} ${top}`);
      pts.push(`L ${(n < N - 1 ? colX(n + 1) : colX(n) + pad + pad) - pad} ${top}`);
    }
    pts.push(`L ${colX(N - 1) + pad} ${DOT_Y0 + pad}`);
    pts.push('Z');
    return pts.join(' ');
  })();

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <ToggleButton
            pressed={view === v.id}
            onPressedChange={() => setView(v.id)}
            size="default"
            key={v.id}
          >
            {v.label}
          </ToggleButton>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-gray-950 p-2 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[560px] select-none"
          style={{ touchAction: view === 'section' ? 'none' : 'auto', cursor: view === 'section' ? 'pointer' : 'default' }}
          onPointerDown={handlePointer}
          onPointerMove={handlePointer}
        >
          {/* total-space blob */}
          {view === 'total' && (
            <path
              d={blobPath}
              fill="#8b5cf6"
              fillOpacity={0.14}
              stroke="#8b5cf6"
              strokeOpacity={0.5}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          )}

          {/* base line */}
          <line x1={30} y1={BASE_Y} x2={W - 30} y2={BASE_Y} stroke="#374151" strokeWidth={2} />
          <text x={W - 30} y={BASE_Y + 18} textAnchor="end" fontSize={11} fill="#6b7280" className="font-mono">
            base: n = 0 … 5
          </text>

          {/* section polylines */}
          {view === 'section' && (
            <>
              <polyline
                points={Array.from({ length: N }, (_, n) => `${colX(n)},${dotY(n)}`).join(' ')}
                fill="none"
                stroke="#a78bfa"
                strokeWidth={2.5}
                strokeDasharray="1 6"
                strokeLinecap="round"
              />
              <polyline
                points={userSection.map((k, n) => `${colX(n)},${dotY(k)}`).join(' ')}
                fill="none"
                stroke="#22d3ee"
                strokeWidth={2.5}
                strokeLinecap="round"
                opacity={0.85}
              />
              <text x={colX(N - 1) + 32} y={dotY(N - 1) + 4} fontSize={11} fill="#a78bfa" className="font-mono">
                fmax
              </text>
              <text
                x={colX(N - 1) + 32}
                y={dotY(userSection[N - 1]) + (userSection[N - 1] === N - 1 ? 18 : 4)}
                fontSize={11}
                fill="#22d3ee"
                className="font-mono"
              >
                yours
              </text>
            </>
          )}

          {/* fibers */}
          {Array.from({ length: N }, (_, n) => {
            const x = colX(n);
            return (
              <g key={n}>
                {/* stalk */}
                <line
                  x1={x}
                  y1={BASE_Y}
                  x2={x}
                  y2={dotY(n)}
                  stroke={view === 'total' ? '#4c1d95' : '#312e81'}
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
                {/* base point */}
                <circle cx={x} cy={BASE_Y} r={5} fill="#6b7280" />
                <text x={x} y={BASE_Y + 20} textAnchor="middle" fontSize={12} fill="#9ca3af" className="font-mono">
                  {n}
                </text>
                {/* fiber label */}
                <text
                  x={x}
                  y={dotY(n) - 34}
                  textAnchor="middle"
                  fontSize={11}
                  fill={view === 'total' ? '#6b7280' : '#8b5cf6'}
                  className="font-mono"
                >
                  {view === 'total' ? `{n = ${n}}` : `Fin(${n + 1})`}
                </text>
                {/* fiber dots */}
                {Array.from({ length: n + 1 }, (_, k) => {
                  const isMax = k === n;
                  const isChosen = view === 'section' && userSection[n] === k;
                  const fill =
                    view === 'section'
                      ? isChosen
                        ? '#22d3ee'
                        : isMax
                          ? '#a78bfa'
                          : '#4b5563'
                      : view === 'total'
                        ? '#a78bfa'
                        : '#8b5cf6';
                  return (
                    <g key={k}>
                      <circle
                        cx={x}
                        cy={dotY(k)}
                        r={isChosen ? 10 : 7}
                        fill={fill}
                        stroke={isChosen ? '#67e8f9' : 'none'}
                        strokeWidth={2}
                      />
                      {view === 'total' && (
                        <text
                          x={x + 13}
                          y={dotY(k) + 4}
                          fontSize={9}
                          fill="#6b7280"
                          className="font-mono"
                        >
                          ({n},{k})
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* explanation panel per view */}
      <div className="rounded-md border border-violet-200 dark:border-violet-900 bg-violet-50/60 dark:bg-violet-950/30 px-4 py-3 text-sm text-foreground/80">
        {view === 'family' && (
          <>
            <div className="font-mono text-module mb-1">
              Fin : ℕ → 𝒰
            </div>
            A <strong>type family</strong>: one type sitting over each element of the base. Over n
            lives Fin(n + 1), the finite type with exactly n + 1 elements — so the fibers grow as
            you move right. A family of types indexed by a type is the type-theoretic picture that
            later becomes &ldquo;fibration&rdquo;.
          </>
        )}
        {view === 'total' && (
          <>
            <div className="font-mono text-module mb-1">
              Σ(n : ℕ≤5) Fin(n + 1) &nbsp;—&nbsp; {TOTAL_POINTS} points
            </div>
            The <strong>total space</strong>: forget the columns and pool every dot into a single
            type of dependent pairs (n, k). A Σ-type is the constructive &ldquo;there
            exists&rdquo; — each element carries a witness n <em>and</em> the data k living over
            it. Here it has 1 + 2 + 3 + 4 + 5 + 6 = {TOTAL_POINTS} elements.
          </>
        )}
        {view === 'section' && (
          <>
            <div className="font-mono text-module mb-1">
              fmax : Π(n : ℕ≤5) Fin(n + 1), &nbsp; fmax(n) = top of each fiber
            </div>
            A <strong>dependent function</strong> picks one point in <em>every</em> fiber — a{' '}
            <strong>section</strong> of the family. Its output type changes with its input, which
            no ordinary function A → B can do. Drag or click in the picture to draw your own
            section:
            <div className="font-mono text-xs mt-2 text-cyan-700 dark:text-cyan-300">
              yours : Π(n : ℕ≤5) Fin(n + 1), &nbsp; values ({userSection.join(', ')})
              {isFmax && ' — you drew fmax!'}
            </div>
            <div className="text-xs mt-1 text-muted-foreground">
              Every way of threading one dot per column is one element of the Π-type: 1 · 2 · 3 ·
              4 · 5 · 6 = {SECTION_COUNT} sections in all.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
