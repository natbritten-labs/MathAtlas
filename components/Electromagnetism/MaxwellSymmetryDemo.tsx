'use client';

import React, { useState, useEffect, useRef } from 'react';

const SVG_W = 700;
const SVG_H = 400;
const WAVE_POINTS = 120;
const WAVE_AMP = 40;
const WAVE_LEN = 280;

function sinePoints(
  x0: number,
  y0: number,
  length: number,
  amp: number,
  phase: number,
  vertical: boolean
): string {
  const pts: string[] = [];
  for (let i = 0; i <= WAVE_POINTS; i++) {
    const frac = i / WAVE_POINTS;
    const val = amp * Math.sin(frac * Math.PI * 4 + phase);
    if (vertical) {
      pts.push(`${x0 + frac * length},${y0 + val}`);
    } else {
      pts.push(`${x0 + frac * length},${y0 + val}`);
    }
  }
  return pts.join(' ');
}

export function MaxwellSymmetryDemo() {
  const [time, setTime] = useState(0);
  const animRef = useRef(0);

  useEffect(() => {
    const tick = () => {
      setTime((prev) => prev + 0.04);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  const phase = time * 2;

  // Wave coordinates
  const waveX = 60;
  const bWaveY = 140;
  const eWaveY = 280;

  const bPoints = sinePoints(waveX, bWaveY, WAVE_LEN, WAVE_AMP, phase, false);
  const ePoints = sinePoints(waveX, eWaveY, WAVE_LEN, WAVE_AMP, phase - Math.PI / 2, false);

  // Right panel: combined EM wave
  const emX = 400;
  const emY = 210;
  const emLen = 260;
  const emBPoints = sinePoints(emX, emY, emLen, 35, phase, false);
  const emEPoints: string[] = [];
  for (let i = 0; i <= WAVE_POINTS; i++) {
    const frac = i / WAVE_POINTS;
    emEPoints.push(`${emX + frac * emLen},${emY}`);
  }

  // For the perpendicular E-field representation, draw vertical bars.
  // In a free-space plane wave E and B oscillate in phase, so E uses the
  // same phase as the B curve.
  const perpBars: Array<{ x: number; h: number }> = [];
  for (let i = 0; i <= 20; i++) {
    const frac = i / 20;
    const val = 30 * Math.sin(frac * Math.PI * 4 + phase);
    perpBars.push({ x: emX + frac * emLen, h: val });
  }

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="w-full"
        style={{ maxWidth: SVG_W, background: '#0a0a1a' }}
      >
        {/* Title */}
        <text x={SVG_W / 2} y={24} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="bold">
          Maxwell&apos;s Symmetry — Mutual Induction of E and B
        </text>

        {/* Left panel: Changing B creates E */}
        <rect x={10} y={40} width={340} height={160} rx={6} fill="rgba(30,20,60,0.5)" stroke="#7c3aed" strokeWidth="0.5" />
        <text x={180} y={62} textAnchor="middle" fill="#a78bfa" fontSize="11" fontWeight="bold">
          Changing B creates E (Faraday)
        </text>

        {/* B wave */}
        <polyline
          points={bPoints}
          fill="none"
          stroke="#60a5fa"
          strokeWidth="2"
        />
        <text x={waveX - 10} y={bWaveY + 4} textAnchor="end" fill="#60a5fa" fontSize="12" fontWeight="bold">B</text>

        {/* Arrow from B to E */}
        <line x1={180} y1={bWaveY + WAVE_AMP + 12} x2={180} y2={eWaveY - WAVE_AMP - 22} stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4,3" />
        <polygon points={`180,${eWaveY - WAVE_AMP - 16} 176,${eWaveY - WAVE_AMP - 26} 184,${eWaveY - WAVE_AMP - 26}`} fill="#fbbf24" />
        <text x={195} y={(bWaveY + eWaveY) / 2} fill="#fbbf24" fontSize="9">
          {'\u2202B/\u2202t'}
        </text>

        {/* Left panel: Changing E creates B */}
        <rect x={10} y={210} width={340} height={160} rx={6} fill="rgba(30,20,60,0.5)" stroke="#7c3aed" strokeWidth="0.5" />
        <text x={180} y={232} textAnchor="middle" fill="#f472b6" fontSize="11" fontWeight="bold">
          Changing E creates B (Ampere-Maxwell)
        </text>

        {/* E wave */}
        <polyline
          points={ePoints}
          fill="none"
          stroke="#f472b6"
          strokeWidth="2"
        />
        <text x={waveX - 10} y={eWaveY + 4} textAnchor="end" fill="#f472b6" fontSize="12" fontWeight="bold">E</text>

        {/* Feedback arrow from E back to B */}
        <path
          d={`M 330,${eWaveY} Q 360,${(bWaveY + eWaveY) / 2} 330,${bWaveY}`}
          fill="none"
          stroke="#22d3ee"
          strokeWidth="1.5"
          strokeDasharray="4,3"
        />
        <polygon points={`330,${bWaveY} 326,${bWaveY + 10} 334,${bWaveY + 10}`} fill="#22d3ee" />
        <text x={355} y={(bWaveY + eWaveY) / 2 + 4} fill="#22d3ee" fontSize="9" textAnchor="start">
          {'\u2202E/\u2202t'}
        </text>

        {/* Right panel: EM wave */}
        <rect x={380} y={40} width={305} height={330} rx={6} fill="rgba(30,20,60,0.3)" stroke="#7c3aed" strokeWidth="0.5" />
        <text x={532} y={62} textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="bold">
          Electromagnetic Wave
        </text>

        {/* Propagation axis */}
        <line x1={emX} y1={emY} x2={emX + emLen + 20} y2={emY} stroke="#475569" strokeWidth="1" />
        <polygon points={`${emX + emLen + 20},${emY} ${emX + emLen + 12},${emY - 4} ${emX + emLen + 12},${emY + 4}`} fill="#475569" />
        <text x={emX + emLen + 28} y={emY + 4} fill="#94a3b8" fontSize="10">x</text>

        {/* B wave (in plane) */}
        <polyline
          points={emBPoints}
          fill="none"
          stroke="#60a5fa"
          strokeWidth="2"
          opacity="0.8"
        />
        <text x={emX + emLen + 10} y={emY - 36} fill="#60a5fa" fontSize="10">B</text>

        {/* E field perpendicular (vertical bars) */}
        {perpBars.map((bar, i) => (
          <line
            key={i}
            x1={bar.x}
            y1={emY}
            x2={bar.x}
            y2={emY - bar.h}
            stroke="#f472b6"
            strokeWidth="1.5"
            opacity="0.7"
          />
        ))}
        <text x={emX + emLen + 10} y={emY + 40} fill="#f472b6" fontSize="10">E</text>

        {/* Speed label */}
        <text x={532} y={emY + 80} textAnchor="middle" fill="#a78bfa" fontSize="12" fontWeight="bold">
          {'c = 1/\u221A(\u03BC\u2080\u03B5\u2080)'}
        </text>
        <text x={532} y={emY + 96} textAnchor="middle" fill="#94a3b8" fontSize="10">
          = 3 x 10⁸ m/s
        </text>

        {/* Bottom description */}
        <text x={532} y={emY + 120} textAnchor="middle" fill="#c4b5fd" fontSize="10">
          E and B oscillate perpendicular to each other
        </text>
        <text x={532} y={emY + 136} textAnchor="middle" fill="#c4b5fd" fontSize="10">
          and to the direction of propagation
        </text>

        {/* Left panel label */}
        <text x={180} y={384} textAnchor="middle" fill="#94a3b8" fontSize="9">
          This mutual induction propagates as a wave at speed c
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          Faraday&apos;s law and the Ampere-Maxwell law form a feedback loop: a changing B field
          produces an E field, and a changing E field produces a B field. This self-sustaining
          oscillation propagates through space as an electromagnetic wave at speed c = 1/&radic;(&mu;₀&epsilon;₀).
        </p>
      </div>
    </div>
  );
}
