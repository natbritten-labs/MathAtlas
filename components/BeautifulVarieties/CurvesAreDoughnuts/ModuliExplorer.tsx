'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  complex,
  jInvariant,
  latticeInvariants,
  reduceToFundamentalDomain,
} from '@/lib/beautiful-varieties/weierstrass';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const PANEL_W = 420;
const PANEL_H = 340;
const X_RANGE = 1.6; // Re τ ∈ [−1.6, 1.6]
const Y_MAX = 2.6;

const SPECIAL = [
  { label: 'τ = i (square)', re: 0, im: 1, note: 'j = 1728 — the square lattice, with an extra 4-fold symmetry.' },
  {
    label: 'τ = e^{iπ/3} (hexagonal)',
    re: 0.5,
    im: Math.sqrt(3) / 2,
    note: 'j = 0 — the hexagonal lattice, the most symmetric of all, with 6-fold symmetry.',
  },
  { label: 'τ = 2i', re: 0, im: 2, note: 'j = 287496 = 66³ — a long thin lattice.' },
];

/**
 * The shape space of elliptic curves: the upper half-plane, modulo SL₂(Z).
 * Drag τ around and watch the doughnut change proportions while the
 * j-invariant reports which curve you are actually on — two different-looking
 * τ with the same j are the same curve.
 */
export function ModuliExplorer({ className = '' }: { className?: string }) {
  const [tau, setTau] = useState({ re: 0.18, im: 1.25 });
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const reduced = useMemo(
    () => reduceToFundamentalDomain(complex(tau.re, tau.im)),
    [tau]
  );
  const j = useMemo(() => jInvariant(complex(tau.re, tau.im)), [tau]);
  const { g2, g3 } = useMemo(
    () => latticeInvariants(complex(tau.re, tau.im), 16),
    [tau]
  );

  const sx = (re: number) => PANEL_W / 2 + (re / X_RANGE) * (PANEL_W / 2);
  const sy = (im: number) => PANEL_H - (im / Y_MAX) * PANEL_H;

  const handlePointer = (e: React.PointerEvent) => {
    if (!dragging || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const re = ((e.clientX - rect.left - PANEL_W / 2) / (PANEL_W / 2)) * X_RANGE;
    const im = ((PANEL_H - (e.clientY - rect.top)) / PANEL_H) * Y_MAX;
    setTau({ re: Math.max(-X_RANGE, Math.min(X_RANGE, re)), im: Math.max(0.16, Math.min(Y_MAX, im)) });
  };

  // The standard fundamental domain: |Re τ| ≤ 1/2, |τ| ≥ 1
  const domainPath = useMemo(() => {
    const pts: string[] = [`${sx(-0.5)},${sy(Y_MAX)}`];
    for (let a = 120; a >= 60; a -= 2) {
      const rad = (a * Math.PI) / 180;
      pts.push(`${sx(Math.cos(rad))},${sy(Math.sin(rad))}`);
    }
    pts.push(`${sx(0.5)},${sy(Y_MAX)}`);
    return `M ${pts.join(' L ')} Z`;
  }, []);

  // Doughnut proportions from the reduced τ
  const tubeRatio = Math.min(0.42, 0.16 + 0.2 / Math.max(reduced.im, 0.5));
  const rx = 62;
  const ry = Math.max(14, 62 / Math.max(reduced.im, 0.55));

  const jDisplay =
    Math.abs(j.re) > 1e7 ? j.re.toExponential(4) : j.re.toFixed(Math.abs(j.re) > 100 ? 1 : 4);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {SPECIAL.map((s) => (
          <ActionButton onClick={() => setTau({ re: s.re, im: s.im })} size="default" key={s.label}>
            <MathText>{s.label}</MathText>
          </ActionButton>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Upper half-plane */}
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto">
          <svg
            ref={svgRef}
            width={PANEL_W}
            height={PANEL_H}
            onPointerMove={handlePointer}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
            onPointerDown={(e) => {
              setDragging(true);
              handlePointer(e);
            }}
            style={{ touchAction: 'none', cursor: 'crosshair' }}
          >
            {/* real axis */}
            <line x1={0} y1={sy(0)} x2={PANEL_W} y2={sy(0)} stroke="#374151" strokeWidth={1.5} />
            {/* unit circle */}
            <path
              d={`M ${sx(-1)},${sy(0)} A ${sx(1) - sx(0)},${sy(0) - sy(1)} 0 0 1 ${sx(1)},${sy(0)}`}
              fill="none"
              stroke="#1f2937"
              strokeWidth={1}
            />
            {/* vertical walls */}
            {[-0.5, 0.5].map((v) => (
              <line
                key={v}
                x1={sx(v)}
                y1={0}
                x2={sx(v)}
                y2={sy(0)}
                stroke="#1f2937"
                strokeWidth={1}
              />
            ))}

            {/* the fundamental domain */}
            <path d={domainPath} fill="#d946ef" fillOpacity={0.14} stroke="#c026d3" strokeWidth={1.6} />

            {/* special points */}
            {SPECIAL.map((s) => (
              <circle key={s.label} cx={sx(s.re)} cy={sy(s.im)} r={4} fill="#fef08a" />
            ))}

            {/* τ and its reduced representative */}
            {(Math.abs(reduced.re - tau.re) > 1e-6 || Math.abs(reduced.im - tau.im) > 1e-6) && (
              <>
                <line
                  x1={sx(tau.re)}
                  y1={sy(tau.im)}
                  x2={sx(reduced.re)}
                  y2={sy(reduced.im)}
                  stroke="#67e8f9"
                  strokeWidth={1.4}
                  strokeDasharray="4 4"
                />
                <circle cx={sx(reduced.re)} cy={sy(reduced.im)} r={6} fill="#67e8f9" opacity={0.85} />
              </>
            )}
            <circle
              cx={sx(tau.re)}
              cy={sy(tau.im)}
              r={8}
              fill="#f0abfc"
              stroke="#ffffff"
              strokeWidth={2}
              style={{ cursor: 'grab' }}
            />

            <text x={8} y={PANEL_H - 8} fontSize={11} fill="#6b7280" className="font-mono">
              upper half-plane — drag τ
            </text>
          </svg>
        </div>

        {/* Readouts */}
        <div className="flex-1 space-y-3">
          {/* the doughnut */}
          <div className="rounded-lg border border-border bg-gray-950 p-3 flex items-center justify-center h-[164px]">
            <svg width={200} height={140} viewBox="0 0 200 140">
              <defs>
                <radialGradient id="dough" cx="40%" cy="35%">
                  <stop offset="0%" stopColor="#f5d0fe" />
                  <stop offset="60%" stopColor="#c026d3" />
                  <stop offset="100%" stopColor="#701a75" />
                </radialGradient>
              </defs>
              <ellipse cx={100} cy={70} rx={rx} ry={ry} fill="url(#dough)" opacity={0.95} />
              <ellipse
                cx={100}
                cy={70}
                rx={rx * tubeRatio}
                ry={Math.max(4, ry * tubeRatio)}
                fill="#0a0a1a"
              />
              <ellipse
                cx={100}
                cy={70}
                rx={rx}
                ry={ry}
                fill="none"
                stroke="#f0abfc"
                strokeWidth={1.4}
                opacity={0.7}
              />
            </svg>
          </div>

          <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
            <div className="text-xs uppercase tracking-wide text-module mb-1">
              j-invariant — the curve&rsquo;s fingerprint
            </div>
            <div className="font-mono text-lg text-module">
              j = <MathText>{jDisplay}</MathText>
            </div>
            <div className="text-xs text-muted-foreground mt-1 font-mono">
              reduced τ = {reduced.re.toFixed(4)} + {reduced.im.toFixed(4)}i
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-md p-3">
              <div className="text-xs text-muted-foreground">g₂</div>
              <div className="font-mono text-sm text-foreground">
                {g2.re.toFixed(3)}
                <MathText>{Math.abs(g2.im) > 1e-6 ? ` + ${g2.im.toFixed(3)}i` : ''}</MathText>
              </div>
            </div>
            <div className="bg-muted/50 rounded-md p-3">
              <div className="text-xs text-muted-foreground">g₃</div>
              <div className="font-mono text-sm text-foreground">
                {g3.re.toFixed(3)}
                <MathText>{Math.abs(g3.im) > 1e-6 ? ` + ${g3.im.toFixed(3)}i` : ''}</MathText>
              </div>
            </div>
          </div>

          <div className="bg-muted/50 rounded-md p-3 text-xs text-foreground/80">
            Drag τ outside the shaded region and a{' '}
            <span className="text-cyan-400 font-medium">cyan</span> marker appears at the
            equivalent τ inside it. The two lattices look completely different, but they are the
            same lattice — and the j-invariant does not budge.
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Every complex elliptic curve is C/&Lambda; for some lattice, and rescaling lets us take
        &Lambda; = Z + Z&tau; with &tau; in the upper half-plane. But different &tau; can give the
        same lattice: &tau; and &tau; + 1 obviously do, and so do &tau; and &minus;1/&tau;. Those
        two moves generate the group SL&#8322;(Z), and the shaded region is one exact copy of the
        quotient — the <strong>moduli space</strong> of elliptic curves. The j-invariant is the
        coordinate on it: <strong>same j, same curve</strong>, no matter how different the
        parallelograms look.
      </p>
    </div>
  );
}
