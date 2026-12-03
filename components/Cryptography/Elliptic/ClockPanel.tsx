'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ecAdd, ecAllPoints, ecEqual, ecOrder, type ECPoint, type FieldCurve } from '@/lib/crypto/ec';
import { hasseInterval } from '@/lib/crypto/ecdsa';
import { INK, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { FIG, curveModP, drawGridFrame, drawInfinityNote, drawPoints, fieldGrid, markPoint, nearestPoint, type DemoCurve } from './shared';

/**
 * The clock: P, 2P, 3P, … jump around the grid with no visible pattern, and come back to O after
 * ord(P) steps, then repeat. The reader steps or plays, and taps a dot to start from another point.
 */

const show = (P: ECPoint) => (P === null ? 'O' : `(${P.x}, ${P.y})`);
/** How many earlier multiples stay drawn as a fading trail. */
const TRAIL = 30;

/** A point of large order among the first few points: the default starting point (a generator when the group is cyclic). */
export function bigOrderPoint(E: FieldCurve, points: readonly ECPoint[]): { P: ECPoint; order: number } {
  let best: { P: ECPoint; order: number } = { P: points[1] ?? null, order: 1 };
  const limit = 2 * Number(E.p) + 2;
  for (let i = 1; i < Math.min(points.length, 24); i++) {
    const order = ecOrder(E, points[i], limit);
    if (order > best.order) best = { P: points[i], order };
    if (order === points.length) break;
  }
  return best;
}

export function ClockPanel({ c, primes, pIndex, onPIndex }: { c: DemoCurve; primes: number[]; pIndex: number; onPIndex: (i: number) => void }) {
  const p = primes[pIndex];
  const E = useMemo(() => curveModP(c, p), [c, p]);
  const points = useMemo(() => ecAllPoints(E), [E]);
  const finite = useMemo(() => points.slice(1), [points]);
  const fallback = useMemo(() => bigOrderPoint(E, points), [E, points]);
  const key = `${c.id}:${p}`;
  const [chosen, setChosen] = useState<{ key: string; P: ECPoint }>({ key: '', P: null });
  const P = chosen.key === key ? chosen.P : fallback.P;
  const order = useMemo(() => (chosen.key === key ? ecOrder(E, P, 2 * p + 2) : fallback.order), [chosen.key, key, E, P, p, fallback.order]);

  // k and the trail of multiples, reset whenever P changes.
  const [walk, setWalk] = useState<{ key: string; k: number; trail: ECPoint[] }>({ key: '', k: 1, trail: [] });
  const walkKey = `${key}:${show(P)}`;
  const k = walk.key === walkKey ? walk.k : 1;
  const trail = walk.key === walkKey ? walk.trail : [P];
  const kP = trail[trail.length - 1] ?? null;
  const [running, setRunning] = useState(false);
  const acc = useRef(0);

  const advance = () =>
    setWalk((w) => {
      const cur = w.key === walkKey ? w : { key: walkKey, k: 1, trail: [P] };
      const last = cur.trail[cur.trail.length - 1] ?? null;
      const next = ecAdd(E, last, P);
      return { key: walkKey, k: cur.k + 1, trail: [...cur.trail, next].slice(-TRAIL) };
    });
  useAnimationLoop((dt) => {
    acc.current += dt;
    if (acc.current >= 0.18) {
      acc.current = 0;
      advance();
    }
  }, running);

  const gridRef = useRef<ReturnType<typeof fieldGrid> | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const g = fieldGrid(width, height, p);
      gridRef.current = g;
      drawGridFrame(ctx, g);
      drawPoints(ctx, g, finite, FIG.curve);
      // Trail: segments between successive multiples, fading with age; a jump through O breaks it.
      ctx.save();
      ctx.lineWidth = 1.4;
      for (let i = 1; i < trail.length; i++) {
        const A = trail[i - 1];
        const B = trail[i];
        if (A === null || B === null) continue;
        const [x0, y0] = g.toScreen(Number(A.x), Number(A.y));
        const [x1, y1] = g.toScreen(Number(B.x), Number(B.y));
        ctx.globalAlpha = 0.12 + 0.75 * (i / trail.length);
        ctx.strokeStyle = INK.public;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
      markPoint(ctx, g, P, FIG.P, 'P');
      if (kP === null) drawInfinityNote(ctx, g, `${k}·P = O: back to the start`, INK.public);
      else if (!ecEqual(kP, P)) markPoint(ctx, g, kP, INK.public, `${k}P`);
    },
    [p, finite, trail, P, kP, k],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gridRef.current;
    if (!g) return;
    const [x, y] = pointerPos(e);
    const hit = nearestPoint(g, finite, x, y, e.pointerType === 'mouse' ? 14 : 24);
    if (hit === undefined) return;
    setChosen({ key, P: hit });
    setRunning(false);
  };

  const [lo, hi] = hasseInterval(p);
  const cycles = order > 0 ? Math.floor((k - 1) / order) : 0;

  return (
    <>
      <canvas
        ref={ref}
        onPointerDown={onPointerDown}
        className="h-[400px] w-full"
        aria-label={`The points of ${c.equation} modulo ${p}, with the multiples of P jumping around the grid. Tap a dot to start from another point.`}
      />
      <DemoControls>
        <LabeledSlider
          label="Prime p"
          value={pIndex}
          displayValue={p}
          min={0}
          max={primes.length - 1}
          onValueChange={(i) => {
            setRunning(false);
            onPIndex(i);
          }}
        />
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={advance}
          onReset={() => {
            setRunning(false);
            setWalk({ key: walkKey, k: 1, trail: [P] });
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="#E(𝔽_p), with O" value={points.length} />
          <DemoStat label="Hasse range" value={`${lo} to ${hi}`} />
          <DemoStat label="ord(P)" value={order || '—'} />
          <DemoStat label="k" value={k} />
          <DemoStat label="k·P" value={show(kP)} tone="emerald" />
        </div>
        <DemoCallout>
          {kP === null
            ? `${k}·P = O. P has order ${order}: the multiples have run once round the clock and start again with ${k + 1}·P = P.`
            : cycles > 0
              ? `Round ${cycles + 1}: k·P repeats with period ${order}, so ${k}·P = ${((k - 1) % order) + 1}·P.`
              : `Each step adds P once more. The jumps look random, yet the multiples return to O after exactly ord(P) = ${order} steps.`}
        </DemoCallout>
        <DemoNote>
          ord(P) always divides the number of points (Lagrange’s theorem); when it equals it, P generates the whole group. Tap a dot to start
          from another point. The trail joins the last {TRAIL} multiples, older ones fainter.
        </DemoNote>
        <Legend>
          <Key colour={FIG.curveLine}>points of the curve</Key>
          <Key colour={FIG.P}>P</Key>
          <Key colour={INK.public}>k·P and its trail</Key>
        </Legend>
      </DemoControls>
    </>
  );
}
