'use client';

import React, { useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Mode Mass Spectrum
// ---------------------------------------------------------------------------
// The bosonic closed-string spectrum as a ladder: mass squared grows linearly
// with the excitation level N (M² = 4(N−1)/α′). Climb the ladder with the
// slider — the N=0 tachyon sits below zero, the N=1 rung is the massless
// graviton, and everything above is a tower of massive states on a straight
// Regge trajectory.
// ---------------------------------------------------------------------------

interface Level {
  N: number;
  massSq: number; // in units of 4/alpha'
  name: string;
  detail: string;
  tone: 'tachyon' | 'graviton' | 'massive';
}

const LEVELS: Level[] = [
  {
    N: 0,
    massSq: -1,
    name: 'Tachyon',
    detail:
      'The unexcited bosonic string has NEGATIVE mass squared — a sign the vacuum is unstable. Supersymmetry will remove this state later in the module.',
    tone: 'tachyon',
  },
  {
    N: 1,
    massSq: 0,
    name: 'Massless states — the graviton',
    detail:
      'The first excited level is exactly massless and contains a spin-2 state: the graviton. Every closed-string theory contains this rung — gravity is not optional.',
    tone: 'graviton',
  },
  {
    N: 2,
    massSq: 1,
    name: 'First massive level',
    detail:
      'Mass squared jumps to 4/α′ — around the Planck mass squared. These states are far too heavy to produce in any collider.',
    tone: 'massive',
  },
  {
    N: 3,
    massSq: 2,
    name: 'Second massive level',
    detail:
      'The tower continues: mass squared grows linearly with level N, and the maximum spin grows with it — a straight Regge trajectory.',
    tone: 'massive',
  },
  {
    N: 4,
    massSq: 3,
    name: 'Third massive level',
    detail:
      'Each rung packs in more oscillator quanta. The number of distinct states at each level grows exponentially.',
    tone: 'massive',
  },
  {
    N: 5,
    massSq: 4,
    name: 'Fourth massive level',
    detail:
      'An infinite tower awaits above. This exponential growth of states is ultimately behind string theory’s ability to count black hole entropy.',
    tone: 'massive',
  },
];

const W = 640;
const H = 380;
const PAD = { top: 28, right: 210, bottom: 44, left: 76 };

export function ModeMassSpectrum() {
  const [selected, setSelected] = useState(1);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const massMin = -1.6;
  const massMax = 4.6;
  const yOf = (mSq: number) =>
    PAD.top + plotH - ((mSq - massMin) / (massMax - massMin)) * plotH;

  const level = LEVELS[selected];

  const rungColor = (l: Level, lit: boolean): string => {
    if (!lit) return '#374151';
    if (l.tone === 'tachyon') return '#ef4444';
    if (l.tone === 'graviton') return '#818cf8';
    return '#9ca3af';
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a] flex justify-center">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-2xl"
          role="img"
          aria-label="String mass spectrum ladder"
        >
          {/* Axes */}
          <line
            x1={PAD.left}
            y1={PAD.top}
            x2={PAD.left}
            y2={PAD.top + plotH}
            stroke="#374151"
            strokeWidth="1"
          />
          {/* Zero-mass line */}
          <line
            x1={PAD.left}
            y1={yOf(0)}
            x2={W - PAD.right + 40}
            y2={yOf(0)}
            stroke="#1e1e3a"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text x={W - PAD.right + 44} y={yOf(0) + 4} fill="#6b7280" fontSize="10">
            M² = 0
          </text>

          {/* Y axis label */}
          <text
            x={20}
            y={PAD.top + plotH / 2}
            fill="#9ca3af"
            fontSize="11"
            transform={`rotate(-90, 20, ${PAD.top + plotH / 2})`}
            textAnchor="middle"
          >
            mass² (units of 4/α′)
          </text>

          {/* Regge trajectory line */}
          <line
            x1={PAD.left + plotW * 0.1}
            y1={yOf(LEVELS[0].massSq)}
            x2={PAD.left + plotW * 0.1 + plotW * 0.8}
            y2={yOf(LEVELS[LEVELS.length - 1].massSq)}
            stroke="#4f46e5"
            strokeWidth="1"
            strokeDasharray="3 5"
            opacity="0.5"
          />
          <text
            x={PAD.left + plotW * 0.62}
            y={yOf(2.6)}
            fill="#6366f1"
            fontSize="10"
            opacity="0.8"
          >
            Regge trajectory: M² ∝ N
          </text>

          {/* Rungs */}
          {LEVELS.map((l, i) => {
            const lit = i <= selected;
            const isSelected = i === selected;
            const x = PAD.left + plotW * 0.1 + (plotW * 0.8 * i) / (LEVELS.length - 1);
            const y = yOf(l.massSq);
            const halfLen = 34;
            return (
              <g
                key={l.N}
                onClick={() => setSelected(i)}
                style={{ cursor: 'pointer' }}
              >
                {/* Glow for the graviton rung */}
                {l.tone === 'graviton' && lit && (
                  <line
                    x1={x - halfLen - 6}
                    y1={y}
                    x2={x + halfLen + 6}
                    y2={y}
                    stroke="#818cf8"
                    strokeWidth="12"
                    strokeLinecap="round"
                    opacity="0.25"
                  >
                    <animate
                      attributeName="opacity"
                      values="0.15;0.4;0.15"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </line>
                )}
                <line
                  x1={x - halfLen}
                  y1={y}
                  x2={x + halfLen}
                  y2={y}
                  stroke={rungColor(l, lit)}
                  strokeWidth={isSelected ? 6 : 4}
                  strokeLinecap="round"
                />
                {/* Selection ring */}
                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r={10}
                    fill="none"
                    stroke={rungColor(l, true)}
                    strokeWidth="1.5"
                    opacity="0.7"
                  />
                )}
                <text
                  x={x}
                  y={y + 22}
                  fill={lit ? '#9ca3af' : '#4b5563'}
                  fontSize="11"
                  textAnchor="middle"
                  fontFamily="monospace"
                >
                  N={l.N}
                </text>
              </g>
            );
          })}

          {/* X axis caption */}
          <text
            x={PAD.left + plotW / 2}
            y={H - 10}
            fill="#9ca3af"
            fontSize="11"
            textAnchor="middle"
          >
            excitation level N (click a rung)
          </text>

          {/* Info panel */}
          <foreignObject x={W - PAD.right + 6} y={PAD.top} width={PAD.right - 16} height={plotH}>
            <div
              style={{
                color: '#d1d5db',
                fontSize: 11,
                lineHeight: 1.45,
                fontFamily: 'sans-serif',
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 13,
                  marginBottom: 6,
                  color:
                    level.tone === 'tachyon'
                      ? '#f87171'
                      : level.tone === 'graviton'
                        ? '#a5b4fc'
                        : '#e5e7eb',
                }}
              >
                {level.name}
              </div>
              <div style={{ fontFamily: 'monospace', color: '#818cf8', marginBottom: 6 }}>
                M² = {level.massSq < 0 ? '−' : ''}
                {Math.abs(level.massSq)} × 4/α′
              </div>
              <div>{level.detail}</div>
            </div>
          </foreignObject>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Climb the ladder: level N = {level.N}
          </label>
          <RangeInput
            min={0}
            max={LEVELS.length - 1}
            step={1}
            value={selected}
            onChange={(e) => setSelected(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <p className="text-xs text-gray-500">
          Each harmonic you add to the string costs a quantum of energy, and for a
          relativistic string energy <em>is</em> mass: M² grows linearly with the level N.
          The spectrum of the bosonic closed string starts one rung <em>below</em> zero (the
          tachyon — a problem), passes through the massless graviton rung at N = 1 (a
          triumph), and continues upward as an infinite tower of Planck-mass states.
        </p>
      </div>
    </div>
  );
}
