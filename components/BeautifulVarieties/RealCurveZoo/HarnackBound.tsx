'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  QUARTIC_FAMILY,
  SEXTIC_FAMILY,
  perturbed,
  countOvals,
  harnackBound,
  sampleImplicitCurve,
  type PerturbationFamily,
} from '@/lib/beautiful-varieties/real-curves';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const SIZE = 460;

/**
 * Harnack's perturbation trick, live. A product of conics is a singular curve
 * — a union — whose nodes sit at the intersection points. Nudging the product
 * by a constant ε resolves every node at once and the union bursts into ovals.
 * The oval count shown is measured by flood-fill, never asserted.
 */
export function HarnackBound({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [degree, setDegree] = useState<4 | 6>(6);
  const [eps, setEps] = useState(-0.3);
  const [playing, setPlaying] = useState(false);

  const family: PerturbationFamily = degree === 4 ? QUARTIC_FAMILY : SEXTIC_FAMILY;
  const bound = harnackBound(degree);

  const ovals = useMemo(
    () => (Math.abs(eps) < 1e-4 ? 0 : countOvals(perturbed(family, eps), family.extent, 320)),
    [family, eps]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, SIZE, SIZE);

    const ext = family.extent;
    const px = (x: number) => ((x + ext) / (2 * ext)) * SIZE;
    const py = (y: number) => SIZE - ((y + ext) / (2 * ext)) * SIZE;

    // the unperturbed factors, faint — the singular curve we started from
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    for (const factor of family.factors) {
      const segs = sampleImplicitCurve(factor, -ext, ext, -ext, ext, 200);
      ctx.beginPath();
      for (const [a, b] of segs) {
        ctx.moveTo(px(a.x), py(a.y));
        ctx.lineTo(px(b.x), py(b.y));
      }
      ctx.stroke();
    }

    // the perturbed curve
    const f = perturbed(family, eps);
    const segs = sampleImplicitCurve(f, -ext, ext, -ext, ext, 340);
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of segs) {
      ctx.moveTo(px(a.x), py(a.y));
      ctx.lineTo(px(b.x), py(b.y));
    }
    ctx.stroke();
  }, [family, eps]);

  // Sweep ε back and forth through zero
  useEffect(() => {
    if (!playing) return;
    let dir = 1;
    const timer = window.setInterval(() => {
      setEps((e) => {
        let next = e + dir * 0.02;
        if (next >= 0.8) {
          next = 0.8;
          dir = -1;
        } else if (next <= -0.8) {
          next = -0.8;
          dir = 1;
        }
        return Number(next.toFixed(3));
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [playing]);

  const atMax = ovals === bound;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-3 items-center">
        {([4, 6] as const).map((d) => (
          <ToggleButton
            pressed={degree === d}
            onPressedChange={() => {
              setDegree(d);
              setEps(-0.3);
            }}
            size="default"
            key={d}
          >
            Degree {d}
          </ToggleButton>
        ))}
        <ActionButton onClick={() => setPlaying((p) => !p)} size="default">
          {playing ? 'Pause' : 'Sweep ε'}
        </ActionButton>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto shrink-0">
          <canvas ref={canvasRef} width={SIZE} height={SIZE} className="rounded" />
          <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
            grey: the singular union &nbsp;·&nbsp; magenta: the perturbed curve
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="text-3xl font-bold text-module">
                {ovals}
              </div>
              <div className="text-xs text-muted-foreground">ovals (measured)</div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="text-3xl font-bold text-foreground">{bound}</div>
              <div className="text-xs text-muted-foreground">
                Harnack&rsquo;s bound for degree {degree}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              perturbation ε = {eps.toFixed(3)}
            </label>
            <RangeInput
              min={-0.8}
              max={0.8}
              step={0.005}
              value={eps}
              onChange={(e) => {
                setPlaying(false);
                setEps(Number(e.target.value));
              }}
              className="w-full"
            />
            <div className="flex justify-between text-[11px] text-muted-foreground mt-0.5">
              <span>ε &lt; 0</span>
              <span>singular</span>
              <span>ε &gt; 0</span>
            </div>
          </div>

          <div
            className={`rounded-md p-4 border ${
              Math.abs(eps) < 0.02
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900'
                : 'bg-muted/50 border-border'
            }`}
          >
            <div className="text-sm font-semibold text-module mb-1">
              {Math.abs(eps) < 0.02
                ? 'ε = 0: the singular union'
                : eps < 0
                  ? 'Nodes opened one way'
                  : 'Nodes opened the other way'}
            </div>
            <p className="text-sm text-foreground/80">
              {Math.abs(eps) < 0.02 ? (
                <>
                  At ε = 0 the curve is just the product of the conics — {family.description} Each
                  crossing point is a node, so the curve is singular and Harnack&rsquo;s bound does
                  not apply.
                </>
              ) : (
                <>
                  Every node has resolved into a small arc, and the sign of ε decides which of the
                  two ways each one opens. That single choice is the difference between{' '}
                  {degree === 4 ? '4 ovals and 2' : '9 ovals and 5'} — same curve, same degree,
                  wildly different topology.
                </>
              )}
            </p>
          </div>

          {degree === 6 && !atMax && Math.abs(eps) > 0.02 && (
            <div className="bg-muted/50 rounded-md p-3 text-xs text-foreground/80">
              This construction tops out at <strong>9 ovals</strong>, short of Harnack&rsquo;s 11.
              That is a genuine limit of perturbing by a <em>constant</em> ε: reaching the maximum
              needs Harnack&rsquo;s finer method, where the perturbing term is itself a polynomial
              chosen to open the nodes independently. The number above is measured from the
              picture, so it never flatters the construction.
            </div>
          )}
          {degree === 4 && atMax && (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-md p-3 text-xs text-foreground/80">
              <strong className="text-emerald-700 dark:text-emerald-300">
                Maximal — this is an M-curve.
              </strong>{' '}
              Four ovals is exactly Harnack&rsquo;s bound for a quartic, so this curve has as many
              components as any degree-4 curve possibly can.
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        <strong>Harnack&rsquo;s theorem (1876):</strong> a smooth real curve of degree d has at most
        (d&minus;1)(d&minus;2)/2 + 1 connected components, and the bound is always attained. Curves
        that reach it are called <strong>M-curves</strong>. The bound is the easy half of the story
        — the hard half, which is still open, is how those ovals are allowed to be arranged.
      </p>
    </div>
  );
}
