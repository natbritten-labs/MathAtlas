'use client';

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import {
  complex,
  weierstrassP,
  weierstrassPPrime,
  rectangularCurveData,
  wrapToFundamentalParallelogram,
} from '@/lib/beautiful-varieties/weierstrass';
import { RangeInput } from '@/components/shared/DemoControls';

const PANEL = 340;
const PAD = 30;
const LATTICE_N = 18; // lattice-sum truncation (cheap: ~1400 terms)

/**
 * The Weierstrass map in two panels. Left: the fundamental parallelogram of
 * C/Λ for a rectangular lattice Z + Z·it. Right: the real cubic
 * y² = 4x³ − g₂x − g₃. Drag a point on the left and watch its image move on
 * the right.
 */
export function WeierstrassMap({ className = '' }: { className?: string }) {
  const curveRef = useRef<HTMLCanvasElement>(null);
  const [t, setT] = useState(1.2);
  const [z1, setZ1] = useState({ u: 0.5, v: 0.22 });
  const [z2, setZ2] = useState({ u: 0.18, v: 0.62 });
  const [showSecond, setShowSecond] = useState(false);
  const [dragging, setDragging] = useState<1 | 2 | null>(null);

  const { g2, g3, roots } = useMemo(() => rectangularCurveData(t, LATTICE_N), [t]);

  // Map a lattice coordinate (u, v) to the curve
  const imageOf = useCallback(
    (u: number, v: number) => {
      const tau = complex(0, t);
      const z = wrapToFundamentalParallelogram(complex(u, v * t), tau);
      // Avoid the pole at the lattice origin
      if (Math.hypot(z.re, z.im) < 1e-3) return null;
      const p = weierstrassP(z, tau, LATTICE_N);
      const pp = weierstrassPPrime(z, tau, LATTICE_N);
      return { x: p.re, y: pp.re, xIm: p.im, yIm: pp.im };
    },
    [t]
  );

  const img1 = useMemo(() => imageOf(z1.u, z1.v), [z1, imageOf]);
  const img2 = useMemo(() => imageOf(z2.u, z2.v), [z2, imageOf]);

  // Curve-plane viewport, sized from the branch points
  const xSpan = useMemo(() => {
    const e3 = roots[2];
    const e1 = roots[0];
    const span = Math.max(Math.abs(e1), Math.abs(e3)) * 2.4 + 2;
    return span;
  }, [roots]);

  const cx = useCallback((x: number) => PANEL / 2 + (x / xSpan) * (PANEL / 2 - PAD), [xSpan]);
  const cy = useCallback(
    (y: number) => PANEL / 2 - (y / (xSpan * 2.2)) * (PANEL / 2 - PAD),
    [xSpan]
  );

  // Draw the real cubic y² = 4x³ − g₂x − g₃
  useEffect(() => {
    const canvas = curveRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, PANEL, PANEL);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, PANEL, PANEL);

    // axes
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy(0));
    ctx.lineTo(PANEL, cy(0));
    ctx.moveTo(cx(0), 0);
    ctx.lineTo(cx(0), PANEL);
    ctx.stroke();

    const f = (x: number) => 4 * x * x * x - g2 * x - g3;

    // Two real branches: the oval (between e3 and e2) and the unbounded arc (x ≥ e1)
    const [e1, e2, e3] = roots;
    const drawBranch = (from: number, to: number) => {
      ctx.beginPath();
      let started = false;
      const N = 500;
      for (let i = 0; i <= N; i++) {
        const x = from + ((to - from) * i) / N;
        const val = f(x);
        if (val < 0) continue;
        const y = Math.sqrt(val);
        const px = cx(x);
        const py = cy(y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else ctx.lineTo(px, py);
      }
      // mirror back along the negative branch
      for (let i = N; i >= 0; i--) {
        const x = from + ((to - from) * i) / N;
        const val = f(x);
        if (val < 0) continue;
        ctx.lineTo(cx(x), cy(-Math.sqrt(val)));
      }
      ctx.closePath();
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    };

    drawBranch(e3, e2); // the oval
    drawBranch(e1, e1 + xSpan * 1.4); // the unbounded branch

    // branch points
    for (const e of roots) {
      ctx.beginPath();
      ctx.arc(cx(e), cy(0), 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
    }

    // the images of the dragged points
    const plot = (
      im: { x: number; y: number } | null,
      color: string,
      label: string
    ) => {
      if (!im || !Number.isFinite(im.x) || !Number.isFinite(im.y)) return;
      const px = cx(im.x);
      const py = cy(im.y);
      if (px < -50 || px > PANEL + 50 || py < -50 || py > PANEL + 50) return;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '11px monospace';
      ctx.fillText(label, px + 9, py - 7);
    };

    plot(img1, '#f0abfc', 'z₁');
    if (showSecond) plot(img2, '#67e8f9', 'z₂');
  }, [g2, g3, roots, img1, img2, showSecond, cx, cy, xSpan]);

  // Lattice panel interaction
  const latticeRef = useRef<SVGSVGElement>(null);
  const handlePointer = (e: React.PointerEvent) => {
    if (!dragging || !latticeRef.current) return;
    const rect = latticeRef.current.getBoundingClientRect();
    const u = (e.clientX - rect.left - PAD) / (PANEL - 2 * PAD);
    const v = 1 - (e.clientY - rect.top - PAD) / (PANEL - 2 * PAD);
    const clamped = { u: Math.min(0.999, Math.max(0.001, u)), v: Math.min(0.999, Math.max(0.001, v)) };
    if (dragging === 1) setZ1(clamped);
    else setZ2(clamped);
  };

  const lx = (u: number) => PAD + u * (PANEL - 2 * PAD);
  const ly = (v: number) => PANEL - PAD - v * (PANEL - 2 * PAD);

  const onRealCycle = (v: number) => v < 0.02 || v > 0.98 || Math.abs(v - 0.5) < 0.02;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Lattice shape τ = {t.toFixed(2)}i (rectangular)
          </label>
          <RangeInput
            min={0.6}
            max={2.2}
            step={0.02}
            value={t}
            onChange={(e) => setT(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showSecond}
            onChange={(e) => setShowSecond(e.target.checked)}
            className="rounded border-gray-300 text-fuchsia-600 focus:ring-fuchsia-500"
          />
          Show a second point z₂
        </label>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 justify-center">
        {/* Lattice panel */}
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto">
          <svg
            ref={latticeRef}
            width={PANEL}
            height={PANEL}
            onPointerMove={handlePointer}
            onPointerUp={() => setDragging(null)}
            onPointerLeave={() => setDragging(null)}
            style={{ touchAction: 'none' }}
          >
            {/* the parallelogram */}
            <rect
              x={lx(0)}
              y={ly(1)}
              width={lx(1) - lx(0)}
              height={ly(0) - ly(1)}
              fill="#d946ef"
              fillOpacity={0.08}
              stroke="#c026d3"
              strokeWidth={2}
            />
            {/* the two real cycles: v = 0 and v = 1/2 */}
            <line x1={lx(0)} y1={ly(0)} x2={lx(1)} y2={ly(0)} stroke="#fef08a" strokeWidth={2.5} />
            <line
              x1={lx(0)}
              y1={ly(0.5)}
              x2={lx(1)}
              y2={ly(0.5)}
              stroke="#fef08a"
              strokeWidth={2.5}
              strokeDasharray="5 4"
            />
            {/* half-period markers */}
            {[
              [0.5, 0],
              [0, 0.5],
              [0.5, 0.5],
            ].map(([u, v]) => (
              <circle key={`${u}-${v}`} cx={lx(u)} cy={ly(v)} r={4} fill="#fef08a" />
            ))}
            <circle cx={lx(0)} cy={ly(0)} r={5} fill="#ffffff" />
            <text x={lx(0) + 8} y={ly(0) - 8} fontSize={11} fill="#9ca3af" className="font-mono">
              0
            </text>

            {/* draggable points */}
            <circle
              cx={lx(z1.u)}
              cy={ly(z1.v)}
              r={8}
              fill="#f0abfc"
              stroke="#ffffff"
              strokeWidth={2}
              onPointerDown={() => setDragging(1)}
              style={{ cursor: 'grab' }}
            />
            {showSecond && (
              <circle
                cx={lx(z2.u)}
                cy={ly(z2.v)}
                r={8}
                fill="#67e8f9"
                stroke="#ffffff"
                strokeWidth={2}
                onPointerDown={() => setDragging(2)}
                style={{ cursor: 'grab' }}
              />
            )}
          </svg>
          <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
            the torus C/Λ — drag the point
          </div>
        </div>

        {/* Curve panel */}
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto">
          <canvas ref={curveRef} width={PANEL} height={PANEL} />
          <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
            the cubic y² = 4x³ − g₂x − g₃
          </div>
        </div>
      </div>

      <div className="bg-muted/50 rounded-md p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">g₂</div>
            <div className="font-mono text-sm text-module">
              {g2.toFixed(3)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">g₃</div>
            <div className="font-mono text-sm text-module">
              {g3.toFixed(3)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">℘(z₁)</div>
            <div className="font-mono text-sm text-foreground">
              {img1 ? img1.x.toFixed(3) : '∞'}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">℘′(z₁)</div>
            <div className="font-mono text-sm text-foreground">
              {img1 ? img1.y.toFixed(3) : '∞'}
            </div>
          </div>
        </div>
        <p className="text-sm text-foreground/80">
          {onRealCycle(z1.v) ? (
            <>
              <strong className="text-yellow-600 dark:text-yellow-400">
                You are on a real cycle.
              </strong>{' '}
              The two yellow lines — the bottom edge and the horizontal half-way line — are exactly
              the points where ℘ and ℘′ are both real, so their images trace the two real branches
              of the cubic: the unbounded arc and the closed oval.
            </>
          ) : (
            <>
              Off the yellow lines, ℘(z) and ℘′(z) are genuinely complex, and the marker shows only
              their real parts — the true image has left the page. Drag onto a yellow line to land
              back on the real curve.
            </>
          )}
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        The map z &#8614; (℘(z), ℘&prime;(z)) sends the torus onto the cubic, and it is a perfect
        one-to-one correspondence once the single point z = 0 is sent to the point at infinity.
        Because ℘ satisfies the differential equation (℘&prime;)&sup2; = 4℘&sup3; &minus;
        g&#8322;℘ &minus; g&#8323;, every point of the torus lands exactly on the curve — the
        equation of the cubic is not imposed, it is a theorem about the lattice.
      </p>
    </div>
  );
}
