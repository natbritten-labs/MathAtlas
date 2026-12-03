'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ecAllPoints, ecEqual, type ECPoint } from '@/lib/crypto/ec';
import { hasseInterval, lineThrough } from '@/lib/crypto/ecdsa';
import { INK, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { FIG, curveModP, drawGridFrame, drawInfinityNote, drawPoints, fieldGrid, markPoint, nearestPoint, type DemoCurve } from './shared';

/**
 * The same equation over 𝔽ₚ: every solution of y² ≡ x³ + ax + b (mod p) as a dot in the p × p grid.
 * The reader taps two points; the "line" through them is y ≡ λx + ν (mod p), drawn as its p lattice
 * points and as the faint straight pieces it makes when it wraps around the grid. It meets the curve
 * in exactly one more point R*, and P + Q is R* reflected across y = p/2 (y ↦ p − y).
 */

type Pick = 'P' | 'Q';

const show = (P: ECPoint) => (P === null ? 'O' : `(${P.x}, ${P.y})`);

export function AddModPPanel({ c, primes, pIndex, onPIndex }: { c: DemoCurve; primes: number[]; pIndex: number; onPIndex: (i: number) => void }) {
  const p = primes[pIndex];
  const E = useMemo(() => curveModP(c, p), [c, p]);
  const points = useMemo(() => ecAllPoints(E), [E]);
  const finite = useMemo(() => points.slice(1), [points]);
  // Picks are kept per (curve, p), so changing p starts from sensible defaults.
  const [picked, setPicked] = useState<{ key: string; P: ECPoint; Q: ECPoint }>({ key: '', P: null, Q: null });
  const [which, setWhich] = useState<Pick>('P');
  const key = `${c.id}:${p}`;
  const defaults = useMemo(() => ({ P: finite[Math.floor(finite.length * 0.2)] ?? null, Q: finite[Math.floor(finite.length * 0.62)] ?? null }), [finite]);
  const P = picked.key === key ? picked.P : defaults.P;
  const Q = picked.key === key ? picked.Q : defaults.Q;
  const L = useMemo(() => lineThrough(E, P, Q), [E, P, Q]);
  const [lo, hi] = hasseInterval(p);

  const gridRef = React.useRef<ReturnType<typeof fieldGrid> | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const g = fieldGrid(width, height, p);
      gridRef.current = g;
      drawGridFrame(ctx, g);
      // The line, wrapped: draw it with the slope taken nearest zero so it wraps as few times as possible.
      if (L.lambda !== null && L.nu !== null) {
        const lam = Number(L.lambda) > p / 2 ? Number(L.lambda) - p : Number(L.lambda);
        const nu = Number(L.nu);
        ctx.save();
        ctx.beginPath();
        ctx.rect(g.left, g.top, g.side, g.side);
        ctx.clip();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        // y = lam·x + nu − j·p for every j that puts some of the segment inside the grid.
        const yAt0 = nu;
        const yAtP = lam * p + nu;
        const jMin = Math.floor(Math.min(yAt0, yAtP) / p) - 1;
        const jMax = Math.ceil(Math.max(yAt0, yAtP) / p) + 1;
        for (let j = jMin; j <= jMax; j++) {
          const [x0, y0] = g.toScreen(-0.5, yAt0 - lam * 0.5 - j * p);
          const [x1, y1] = g.toScreen(p - 0.5, yAt0 + lam * (p - 0.5) - j * p);
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.stroke();
        ctx.restore();
        const linePts: ECPoint[] = [];
        for (let x = 0; x < p; x++) linePts.push({ x: BigInt(x), y: BigInt((((lam * x + nu) % p) + p) % p) });
        drawPoints(ctx, g, linePts, 'rgba(148, 163, 184, 0.75)', 0.6);
      } else if (L.kind === 'vertical' && P !== null) {
        const [x] = g.toScreen(Number(P.x), 0);
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
        ctx.beginPath();
        ctx.moveTo(x, g.top);
        ctx.lineTo(x, g.top + g.side);
        ctx.stroke();
        ctx.restore();
      }
      drawPoints(ctx, g, finite, FIG.curve);
      // Reflection from R* to P + Q.
      if (L.third && L.sum && !ecEqual(L.third, L.sum)) {
        const [x0, y0] = g.toScreen(Number(L.third.x), Number(L.third.y));
        const [, y1] = g.toScreen(Number(L.sum.x), Number(L.sum.y));
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = FIG.sum;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y1);
        ctx.stroke();
        ctx.restore();
      }
      if (L.third) markPoint(ctx, g, L.third, FIG.third, 'R*', true);
      if (L.sum) markPoint(ctx, g, L.sum, FIG.sum, 'P + Q');
      const same = ecEqual(P, Q);
      markPoint(ctx, g, P, FIG.P, same ? 'P = Q' : 'P');
      if (!same) markPoint(ctx, g, Q, FIG.Q, 'Q');
      if (L.kind === 'vertical') drawInfinityNote(ctx, g, 'P + Q = O, the point at infinity', FIG.sum);
    },
    [p, P, Q, L, finite],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gridRef.current;
    if (!g) return;
    const [x, y] = pointerPos(e);
    const hit = nearestPoint(g, finite, x, y, e.pointerType === 'mouse' ? 14 : 24);
    if (hit === undefined) return;
    const next = which === 'P' ? { key, P: hit, Q } : { key, P, Q: hit };
    setPicked(next);
    setWhich(which === 'P' ? 'Q' : 'P');
  };

  const callout =
    L.kind === 'vertical'
      ? 'Q is the reflection of P (same x, y and p − y), so the line is vertical and P + Q = O. Every point has such a partner: its negative.'
      : L.kind === 'tangent'
        ? `P = Q: the tangent has slope λ = (3x² + a)/(2y) mod p = ${L.lambda}. Division here means multiplying by an inverse modulo p.`
        : `The slope is λ = (y_Q − y_P)/(x_Q − x_P) mod p = ${L.lambda}. The line’s lattice points wrap around the grid, and exactly one more of them lies on the curve: R*.`;

  return (
    <>
      <canvas
        ref={ref}
        onPointerDown={onPointerDown}
        className="h-[400px] w-full"
        aria-label={`The points of ${c.equation} modulo ${p} as dots in a ${p} by ${p} grid, with P, Q, the wrapped line through them, R* and P + Q. Tap a dot to choose P or Q.`}
      />
      <DemoControls>
        <LabeledSlider label="Prime p" value={pIndex} displayValue={p} min={0} max={primes.length - 1} onValueChange={onPIndex} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Next tap sets</span>
          <OptionGroup<Pick>
            aria-label="Which point the next tap sets"
            options={[
              { value: 'P', label: 'P' },
              { value: 'Q', label: 'Q' },
            ]}
            value={which}
            onValueChange={setWhich}
          />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="P" value={show(P)} />
          <DemoStat label="Q" value={show(Q)} />
          <DemoStat label="P + Q" value={show(L.sum)} />
          <DemoStat label={`#E(𝔽_p): points, with O`} value={points.length} />
        </div>
        <DemoNote>
          Hasse’s theorem says the count lies between p + 1 − 2√p and p + 1 + 2√p, here {lo} to {hi}. Tap a dot to move P or Q. The dashed
          line across the middle is y = p/2: the points come in mirror pairs (x, y) and (x, p − y), and reflecting means swapping them.
        </DemoNote>
        <Legend>
          <Key colour={FIG.curveLine}>points of the curve</Key>
          <Key colour={FIG.P}>P</Key>
          <Key colour={FIG.Q}>Q</Key>
          <Key colour={FIG.line}>the line modulo p, R*</Key>
          <Key colour={INK.accent}>P + Q</Key>
        </Legend>
      </DemoControls>
    </>
  );
}
