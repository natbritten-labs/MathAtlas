'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MathText } from '@/components/shared/MathText';

interface MaxwellEquation {
  id: string;
  name: string;
  integral: string;
  differential: string;
  meaning: string;
  detail: string;
}

const EQUATIONS: MaxwellEquation[] = [
  {
    id: 'gauss-e',
    name: "Gauss's Law (E)",
    integral: '\u222E E \u00B7 dA = Q_enc / \u03B5\u2080',
    differential: '\u2207 \u00B7 E = \u03C1 / \u03B5\u2080',
    meaning: 'Electric field lines begin and end on charges.',
    detail: 'Positive charges are sources, negative charges are sinks of the electric field.',
  },
  {
    id: 'gauss-b',
    name: "Gauss's Law (B)",
    integral: '\u222E B \u00B7 dA = 0',
    differential: '\u2207 \u00B7 B = 0',
    meaning: 'No magnetic monopoles — field lines form closed loops.',
    detail: 'Every magnetic field line that exits a surface must also enter it somewhere.',
  },
  {
    id: 'faraday',
    name: "Faraday's Law",
    integral: '\u222E E \u00B7 dl = -d\u03A6_B/dt',
    differential: '\u2207 \u00D7 E = -\u2202B/\u2202t',
    meaning: 'A changing magnetic field creates a circulating electric field.',
    detail: 'Time-varying magnetic flux induces an EMF in any closed loop.',
  },
  {
    id: 'ampere-maxwell',
    name: 'Ampere-Maxwell Law',
    integral: '\u222E B \u00B7 dl = \u03BC\u2080(I + \u03B5\u2080 d\u03A6_E/dt)',
    differential: '\u2207 \u00D7 B = \u03BC\u2080J + \u03BC\u2080\u03B5\u2080 \u2202E/\u2202t',
    meaning: 'Currents and changing E fields create circulating B fields.',
    detail: 'Maxwell added the displacement current term to complete the symmetry.',
  },
];

function GaussEVisual({ time }: { time: number }) {
  const lines = 8;
  const cx = 100;
  const cy = 60;
  const r = 12 + 2 * Math.sin(time * 2);
  return (
    <svg viewBox="0 0 200 120" className="w-full h-28">
      {/* Charge */}
      <circle cx={cx} cy={cy} r={r} fill="#a78bfa" opacity={0.6} />
      <text x={cx} y={cy + 4} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">+</text>
      {/* Field lines radiating out */}
      {Array.from({ length: lines }).map((_, i) => {
        const angle = (i / lines) * Math.PI * 2;
        const len = 35 + 5 * Math.sin(time * 3 + i);
        const x2 = cx + len * Math.cos(angle);
        const y2 = cy + len * Math.sin(angle);
        return (
          <line
            key={i}
            x1={cx + 14 * Math.cos(angle)}
            y1={cy + 14 * Math.sin(angle)}
            x2={x2}
            y2={y2}
            stroke="#a78bfa"
            strokeWidth="1.5"
            markerEnd="url(#arrowPurple)"
          />
        );
      })}
      <defs>
        <marker id="arrowPurple" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#a78bfa" />
        </marker>
      </defs>
    </svg>
  );
}

function GaussBVisual({ time }: { time: number }) {
  const cx = 100;
  const cy = 60;
  return (
    <svg viewBox="0 0 200 120" className="w-full h-28">
      {/* Closed loops */}
      {[30, 45].map((r, i) => {
        const offset = time * 0.5 + i * 0.3;
        return (
          <ellipse
            key={i}
            cx={cx}
            cy={cy}
            rx={r + 3 * Math.sin(offset)}
            ry={r * 0.6}
            fill="none"
            stroke="#a78bfa"
            strokeWidth="1.5"
            opacity={0.6 + 0.2 * Math.sin(offset)}
          />
        );
      })}
      {/* N and S labels */}
      <rect x={cx - 20} y={cy - 8} width={18} height={16} rx={2} fill="#ef4444" opacity={0.7} />
      <text x={cx - 11} y={cy + 4} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">N</text>
      <rect x={cx + 2} y={cy - 8} width={18} height={16} rx={2} fill="#3b82f6" opacity={0.7} />
      <text x={cx + 11} y={cy + 4} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">S</text>
      <text x={cx} y={cy + 40} textAnchor="middle" fill="#94a3b8" fontSize="9">closed loops only</text>
    </svg>
  );
}

function FaradayVisual({ time }: { time: number }) {
  const cx = 100;
  const cy = 60;
  return (
    <svg viewBox="0 0 200 120" className="w-full h-28">
      {/* Changing B (vertical arrows) */}
      {[-20, 0, 20].map((dx) => {
        const opacity = 0.3 + 0.3 * Math.sin(time * 2);
        return (
          <line
            key={dx}
            x1={cx + dx}
            y1={30}
            x2={cx + dx}
            y2={90}
            stroke="#60a5fa"
            strokeWidth="2"
            opacity={opacity}
            strokeDasharray="4,3"
          />
        );
      })}
      <text x={cx} y={20} textAnchor="middle" fill="#60a5fa" fontSize="9">{'\u2202B/\u2202t'}</text>
      {/* Circulating E (circular arrows) */}
      <ellipse cx={cx} cy={cy} rx={42} ry={28} fill="none" stroke="#f472b6" strokeWidth="1.5"
        strokeDasharray={`${6 + 4 * Math.sin(time * 3)},4`} />
      <text x={cx + 48} y={cy + 4} fill="#f472b6" fontSize="9">E</text>
    </svg>
  );
}

function AmpereMaxwellVisual({ time }: { time: number }) {
  const cx = 100;
  const cy = 60;
  return (
    <svg viewBox="0 0 200 120" className="w-full h-28">
      {/* Current (vertical line) */}
      <line x1={cx} y1={20} x2={cx} y2={100} stroke="#fbbf24" strokeWidth="2.5" />
      <text x={cx + 8} y={24} fill="#fbbf24" fontSize="9">I</text>
      {/* Circulating B */}
      <ellipse cx={cx} cy={cy} rx={38} ry={26} fill="none" stroke="#a78bfa" strokeWidth="1.5"
        strokeDasharray={`${6 + 4 * Math.sin(time * 3)},4`} />
      <text x={cx + 44} y={cy + 4} fill="#a78bfa" fontSize="9">B</text>
      {/* dE/dt arrows */}
      {[-15, 15].map((dx) => (
        <line
          key={dx}
          x1={cx + dx}
          y1={45}
          x2={cx + dx}
          y2={75}
          stroke="#f472b6"
          strokeWidth="1"
          opacity={0.3 + 0.3 * Math.sin(time * 2.5)}
          strokeDasharray="3,2"
        />
      ))}
      <text x={cx - 30} y={105} fill="#f472b6" fontSize="8">{'\u2202E/\u2202t'}</text>
    </svg>
  );
}

const VISUALS: Record<string, React.FC<{ time: number }>> = {
  'gauss-e': GaussEVisual,
  'gauss-b': GaussBVisual,
  'faraday': FaradayVisual,
  'ampere-maxwell': AmpereMaxwellVisual,
};

export function FourEquationsDemo() {
  const [selected, setSelected] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const animRef = useRef(0);

  useEffect(() => {
    const tick = () => {
      setTime((prev) => prev + 0.03);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden p-4">
      <h3 className="text-center text-sm font-bold text-foreground mb-4">
        Maxwell&apos;s Four Equations
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EQUATIONS.map((eq) => {
          const isSelected = selected === eq.id;
          const Visual = VISUALS[eq.id];
          return (
            <button
              key={eq.id}
              onClick={() => setSelected(isSelected ? null : eq.id)}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                isSelected
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border bg-muted/50 hover:border-purple-300'
              }`}
            >
              <div className="font-semibold text-sm text-foreground mb-1">
                <MathText>{eq.name}</MathText>
              </div>
              <div className="font-mono text-xs text-module mb-0.5">
                <MathText>{eq.integral}</MathText>
              </div>
              <div className="font-mono text-xs text-muted-foreground mb-1">
                <MathText>{eq.differential}</MathText>
              </div>
              <div className="text-xs text-foreground/80">
                <MathText>{eq.meaning}</MathText>
              </div>
              {isSelected && (
                <div className="mt-3 border-t border-primary/30 pt-3">
                  {Visual && <Visual time={time} />}
                  <p className="text-xs text-muted-foreground mt-2">
                    <MathText>{eq.detail}</MathText>
                  </p>
                </div>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground mt-4 text-center">
        Click any equation card to see an animated visual interpretation.
      </p>
    </div>
  );
}
