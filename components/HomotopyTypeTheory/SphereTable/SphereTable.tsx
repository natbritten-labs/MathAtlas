'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

/**
 * The table of homotopy groups πₖ(Sⁿ) as an interactive SVG heatmap.
 * Rows k = 1..8 (probe dimension, bottom to top), columns n = 1..6 (target
 * sphere). Toggleable overlays pick out the structure: the silent triangle
 * below the diagonal, the ℤ diagonal, the Hopf cell π₃(S²), and the
 * Freudenthal stable range k ≤ 2n − 2 (click a stable cell to watch it
 * slide to its frozen partner one step up the diagonal).
 */

type GroupId = '0' | 'Z' | 'Z2' | 'Z12' | 'Z24' | 'ZxZ12' | 'Z2xZ2';

const GROUP_STYLE: Record<GroupId, { label: string; fill: string; text: string }> = {
  '0': { label: '0', fill: '#181c2e', text: '#5b6478' },
  Z: { label: 'ℤ', fill: '#7c3aed', text: '#f5f3ff' },
  Z2: { label: 'ℤ₂', fill: '#0e7490', text: '#cffafe' },
  Z12: { label: 'ℤ₁₂', fill: '#b45309', text: '#fef3c7' },
  Z24: { label: 'ℤ₂₄', fill: '#be123c', text: '#ffe4e6' },
  ZxZ12: { label: 'ℤ×ℤ₁₂', fill: 'url(#sphere-table-pat-zxz12)', text: '#fdf4ff' },
  Z2xZ2: { label: 'ℤ₂×ℤ₂', fill: 'url(#sphere-table-pat-z2z2)', text: '#cffafe' },
};

/** TABLE[n - 1][k - 1] = πₖ(Sⁿ) for n = 1..6, k = 1..8 */
const TABLE: GroupId[][] = [
  ['Z', '0', '0', '0', '0', '0', '0', '0'],
  ['0', 'Z', 'Z', 'Z2', 'Z2', 'Z12', 'Z2', 'Z2'],
  ['0', '0', 'Z', 'Z2', 'Z2', 'Z12', 'Z2', 'Z2'],
  ['0', '0', '0', 'Z', 'Z2', 'Z2', 'ZxZ12', 'Z2xZ2'],
  ['0', '0', '0', '0', 'Z', 'Z2', 'Z2', 'Z24'],
  ['0', '0', '0', '0', '0', 'Z', 'Z2', 'Z2'],
];

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const piK = (k: number) => `π${SUB[k]}`;
const sphereN = (n: number) => `S${SUP[n]}`;

const ML = 64; // left margin (row labels)
const MT = 34; // top margin (column headers)
const CW = 78; // cell width
const CH = 46; // cell height
const K_MAX = 8;
const N_MAX = 6;
const WIDTH = ML + N_MAX * CW + 12;
const HEIGHT = MT + K_MAX * CH + 34;

const cellX = (n: number) => ML + (n - 1) * CW;
const cellY = (k: number) => MT + (K_MAX - k) * CH; // k = 1 at the bottom

const isStable = (k: number, n: number) => k <= 2 * n - 2;

type OverlayId = 'triangle' | 'diagonal' | 'hopf' | 'stable';

const OVERLAYS: Array<{ id: OverlayId; label: string }> = [
  { id: 'triangle', label: 'The silent triangle' },
  { id: 'diagonal', label: 'The ℤ diagonal' },
  { id: 'hopf', label: 'The Hopf cell' },
  { id: 'stable', label: 'The stable range' },
];

interface Slide {
  k: number;
  n: number;
  id: number;
}

export function SphereTable({ className = '' }: { className?: string }) {
  const [overlays, setOverlays] = useState<Record<OverlayId, boolean>>({
    triangle: false,
    diagonal: false,
    hopf: true,
    stable: false,
  });
  const [hovered, setHovered] = useState<{ k: number; n: number } | null>(null);
  const [slide, setSlide] = useState<Slide | null>(null);
  const [slideMoved, setSlideMoved] = useState(false);
  const slideTimer = useRef<number | null>(null);

  const toggle = (id: OverlayId) => setOverlays((o) => ({ ...o, [id]: !o[id] }));

  // Freudenthal slide: mount the ghost at its source cell, then translate it
  // one step up-right to its frozen partner on the next diagonal.
  useEffect(() => {
    if (!slide) return;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setSlideMoved(true)));
    slideTimer.current = window.setTimeout(() => {
      setSlide(null);
      setSlideMoved(false);
    }, 2100);
    return () => {
      cancelAnimationFrame(raf);
      if (slideTimer.current !== null) window.clearTimeout(slideTimer.current);
    };
  }, [slide]);

  const handleCellClick = (k: number, n: number) => {
    if (!overlays.stable || !isStable(k, n)) return;
    if (k + 1 > K_MAX || n + 1 > N_MAX) return; // partner is off the drawn table
    setSlideMoved(false);
    setSlide({ k, n, id: Date.now() });
  };

  const hoveredGroup = hovered ? TABLE[hovered.n - 1][hovered.k - 1] : null;

  const hoverNote = (() => {
    if (!hovered || !hoveredGroup) return null;
    const { k, n } = hovered;
    const name = GROUP_STYLE[hoveredGroup].label;
    let extra = '';
    if (k < n) {
      extra =
        ' — below the diagonal: a low-dimensional probe cannot catch a higher sphere, so the group is trivial.';
    } else if (k === n) {
      extra = ' — on the diagonal: maps are classified by their degree, always a copy of ℤ.';
    } else if (k === 3 && n === 2) {
      extra = ' — the Hopf cell: the first nonzero group above the diagonal.';
    } else if (isStable(k, n)) {
      extra = ' — inside the stable range: frozen along its diagonal by Freudenthal.';
    }
    return `${piK(k)}(${sphereN(n)}) = ${name}${extra}`;
  })();

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Overlay toggles */}
      <div className="flex flex-wrap gap-2">
        {OVERLAYS.map((o) => (
          <button
            key={o.id}
            onClick={() => toggle(o.id)}
            aria-pressed={overlays[o.id]}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              overlays[o.id]
                ? 'bg-violet-600 border-violet-500 text-white'
                : 'bg-transparent border-border text-foreground/80 hover:border-violet-400'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border overflow-hidden bg-[#0a0a1a] p-3">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto"
          role="img"
          aria-label="Table of homotopy groups of spheres"
        >
          <defs>
            <pattern
              id="sphere-table-pat-zxz12"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="10" height="10" fill="#7c3aed" />
              <rect width="5" height="10" fill="#b45309" />
            </pattern>
            <pattern
              id="sphere-table-pat-z2z2"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="10" height="10" fill="#0e7490" />
              <rect width="5" height="10" fill="#155e75" />
            </pattern>
          </defs>

          {/* Column headers */}
          {Array.from({ length: N_MAX }, (_, i) => i + 1).map((n) => (
            <text
              key={`col-${n}`}
              x={cellX(n) + CW / 2}
              y={MT - 12}
              textAnchor="middle"
              fontSize="14"
              fill="#a5b4fc"
              fontFamily="monospace"
            >
              {sphereN(n)}
            </text>
          ))}

          {/* Row labels */}
          {Array.from({ length: K_MAX }, (_, i) => i + 1).map((k) => (
            <text
              key={`row-${k}`}
              x={ML - 12}
              y={cellY(k) + CH / 2 + 5}
              textAnchor="end"
              fontSize="14"
              fill="#a5b4fc"
              fontFamily="monospace"
            >
              {piK(k)}
            </text>
          ))}

          {/* Cells */}
          {Array.from({ length: K_MAX }, (_, i) => i + 1).map((k) =>
            Array.from({ length: N_MAX }, (_, j) => j + 1).map((n) => {
              const g = TABLE[n - 1][k - 1];
              const style = GROUP_STYLE[g];
              const x = cellX(n);
              const y = cellY(k);
              const inTriangle = k < n;
              const onDiagonal = k === n;
              const stable = isStable(k, n);
              const clickable = overlays.stable && stable && k + 1 <= K_MAX && n + 1 <= N_MAX;
              return (
                <g
                  key={`cell-${k}-${n}`}
                  onMouseEnter={() => setHovered({ k, n })}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => handleCellClick(k, n)}
                  style={{ cursor: clickable ? 'pointer' : 'default' }}
                >
                  <title>
                    {inTriangle
                      ? `${piK(k)}(${sphereN(n)}) = 0 — suspension keeps raising connectedness, so a ${k}-dimensional loop in ${sphereN(n)} always contracts`
                      : `${piK(k)}(${sphereN(n)}) = ${style.label}`}
                  </title>
                  <rect
                    x={x + 2}
                    y={y + 2}
                    width={CW - 4}
                    height={CH - 4}
                    rx={6}
                    fill={style.fill}
                    stroke={hovered?.k === k && hovered?.n === n ? '#e9d5ff' : '#0a0a1a'}
                    strokeWidth={hovered?.k === k && hovered?.n === n ? 2 : 1}
                  />
                  {/* Silent-triangle veil */}
                  {overlays.triangle && inTriangle && (
                    <rect
                      x={x + 2}
                      y={y + 2}
                      width={CW - 4}
                      height={CH - 4}
                      rx={6}
                      fill="rgba(139, 92, 246, 0.14)"
                      stroke="#4c1d95"
                      strokeDasharray="4 3"
                      strokeWidth={1}
                    />
                  )}
                  {/* Stable-range shading */}
                  {overlays.stable && stable && (
                    <rect
                      x={x + 2}
                      y={y + 2}
                      width={CW - 4}
                      height={CH - 4}
                      rx={6}
                      fill="rgba(226, 232, 240, 0.14)"
                      stroke="#94a3b8"
                      strokeDasharray="3 3"
                      strokeWidth={1}
                    />
                  )}
                  {/* ℤ-diagonal ring */}
                  {overlays.diagonal && onDiagonal && (
                    <rect
                      x={x + 3.5}
                      y={y + 3.5}
                      width={CW - 7}
                      height={CH - 7}
                      rx={5}
                      fill="none"
                      stroke="#c4b5fd"
                      strokeWidth={2.5}
                    />
                  )}
                  <text
                    x={x + CW / 2}
                    y={y + CH / 2 + 5}
                    textAnchor="middle"
                    fontSize="14"
                    fill={style.text}
                    fontFamily="monospace"
                    style={{ pointerEvents: 'none' }}
                  >
                    {style.label}
                  </text>
                </g>
              );
            })
          )}

          {/* Hopf cell highlight: π₃(S²) */}
          {overlays.hopf && (
            <g style={{ pointerEvents: 'none' }}>
              <rect
                x={cellX(2) + 1}
                y={cellY(3) + 1}
                width={CW - 2}
                height={CH - 2}
                rx={7}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2.5}
              />
              <text
                x={cellX(2) + CW / 2}
                y={cellY(3) - 4}
                textAnchor="middle"
                fontSize="10"
                fill="#fbbf24"
                fontFamily="monospace"
              >
                Hopf
              </text>
            </g>
          )}

          {/* Freudenthal slide ghost */}
          {slide && (
            <g key={slide.id} style={{ pointerEvents: 'none' }}>
              <g
                style={{
                  transition: 'transform 900ms ease-in-out',
                  transform: slideMoved ? `translate(${CW}px, ${-CH}px)` : 'translate(0px, 0px)',
                }}
              >
                <rect
                  x={cellX(slide.n) + 2}
                  y={cellY(slide.k) + 2}
                  width={CW - 4}
                  height={CH - 4}
                  rx={6}
                  fill="rgba(196, 181, 253, 0.30)"
                  stroke="#c4b5fd"
                  strokeWidth={2}
                />
                <text
                  x={cellX(slide.n) + CW / 2}
                  y={cellY(slide.k) + CH / 2 + 5}
                  textAnchor="middle"
                  fontSize="13"
                  fill="#ede9fe"
                  fontFamily="monospace"
                >
                  {GROUP_STYLE[TABLE[slide.n - 1][slide.k - 1]].label}
                </text>
              </g>
              <text
                x={cellX(slide.n + 1) + CW / 2}
                y={cellY(slide.k + 1) - 6}
                textAnchor="middle"
                fontSize="10"
                fill="#c4b5fd"
                fontFamily="monospace"
                style={{
                  transition: 'opacity 400ms ease 900ms',
                  opacity: slideMoved ? 1 : 0,
                }}
              >
                Freudenthal: same group
              </text>
            </g>
          )}

          {/* Axis notes */}
          <text x={ML} y={HEIGHT - 10} fontSize="11" fill="#64748b">
            n → target sphere · k ↑ probe dimension
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm border border-gray-500" style={{ background: '#181c2e' }} />
          trivial
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ background: '#7c3aed' }} />
          ℤ
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ background: '#0e7490' }} />
          ℤ₂
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ background: '#b45309' }} />
          ℤ₁₂
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ background: '#be123c' }} />
          ℤ₂₄
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-3 h-3 rounded-sm"
            style={{
              background:
                'repeating-linear-gradient(45deg, #7c3aed, #7c3aed 3px, #b45309 3px, #b45309 6px)',
            }}
          />
          product groups
        </span>
      </div>

      {/* Hover status */}
      <div className="min-h-[1.5rem] text-sm font-mono text-module">
        {hoverNote ?? 'Hover a cell to read its group.'}
      </div>

      {/* Overlay explanations */}
      {overlays.triangle && (
        <p className="text-sm text-muted-foreground">
          <strong className="text-module">The silent triangle.</strong>{' '}
          Every cell with k &lt; n is zero: a low-dimensional probe cannot catch a higher sphere.
          Each suspension raises connectedness by one, so Sⁿ has no interesting structure below
          dimension n — any k-dimensional loop slides off and contracts.
        </p>
      )}
      {overlays.diagonal && (
        <p className="text-sm text-muted-foreground">
          <strong className="text-module">The ℤ diagonal.</strong> When
          the probe matches the sphere, maps are counted by degree — how many times the probe
          wraps around the target — and every πₙ(Sⁿ) is a copy of the integers.
        </p>
      )}
      {overlays.hopf && (
        <p className="text-sm text-muted-foreground">
          <strong className="text-amber-600 dark:text-amber-400">The Hopf cell.</strong> π₃(S²) =
          ℤ is the first surprise above the diagonal: the 2-sphere holds infinitely many essential
          3-dimensional loops, generated by the Hopf map. See also the{' '}
          <Link
            href="/hopf-fibration"
            className="underline text-module hover:text-violet-800 dark:hover:text-violet-300"
          >
            Hopf Fibration module
          </Link>{' '}
          for that map in full.
        </p>
      )}
      {overlays.stable && (
        <p className="text-sm text-muted-foreground">
          <strong className="text-module">The stable range.</strong>{' '}
          Freudenthal&rsquo;s suspension theorem: once k ≤ 2n − 2, suspending changes nothing —
          πₖ(Sⁿ) ≅ πₖ₊₁(Sⁿ⁺¹). Click a shaded cell to watch it slide to its frozen partner. One
          computation per northeast diagonal eventually suffices.
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        This corner of the table is settled. Far enough off it — high probes into high spheres —
        the entries are unknown to mathematics: not unpublished, not merely hard, but open. The
        table has blank cells no human being can fill.
      </p>
    </div>
  );
}
