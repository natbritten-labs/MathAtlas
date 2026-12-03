'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { averageWalk, bestResponse, marketShares, optimalPositions } from '@/lib/economics/economic-geography/hotelling';
import { seededRandom } from '@/lib/economics/economic-geography/zipf';
import { SMALL_FONT, TINY_FONT, VENDOR, ease, withAlpha } from '../shared/map';
import { drawBeach, drawCart } from './beach';

/**
 * Hotelling's beach: a kilometre of sand, sunbathers spread evenly along it,
 * two ice-cream vendors charging the same price. Everyone walks to the
 * nearer cart. Each vendor in turn moves to the spot that wins it the most
 * customers, which is always just beside its rival on the longer side, so
 * the carts leapfrog toward the middle and end up back to back. Below the
 * beach, the walk each sunbather faces is drawn as a profile; the rose area
 * is the extra walking compared with carts at the quarter marks.
 */

const BEACH_HEIGHT = 230;
const WALK_HEIGHT = 150;
const BATHERS = 120;
/** seconds per move */
const MOVE = 0.22;
const BEACH_M = 1000;

export function BeachVendors() {
  const [pos, setPos] = useState<[number, number]>([0.12, 0.83]);
  const [shown, setShown] = useState<[number, number]>([0.12, 0.83]);
  const [running, setRunning] = useState(false);
  const [settled, setSettled] = useState(false);
  const turn = useRef(0);
  const idle = useRef(0);
  const clock = useRef(0);
  const time = useRef(0);
  const layoutRef = useRef<{ x0: number; x1: number } | null>(null);
  const drag = useRef<number | null>(null);

  const bathers = useRef(
    (() => {
      const rand = seededRandom(1929);
      return Array.from({ length: BATHERS }, (_, i) => [(i + 0.5) / BATHERS, rand(), rand()] as const);
    })()
  ).current;

  const animating = running || shown[0] !== pos[0] || shown[1] !== pos[1];

  useAnimationFrame((dt) => {
    time.current += dt;
    setShown((s) => [ease(s[0], pos[0], dt, 0.08), ease(s[1], pos[1], dt, 0.08)]);
    if (!running) return;
    clock.current += dt;
    if (clock.current < MOVE) return;
    clock.current = 0;
    const i = turn.current;
    turn.current = 1 - i;
    const next = bestResponse(pos, i, 100);
    if (Math.abs(next - pos[i]) < 1e-9) {
      idle.current++;
      if (idle.current >= 2) {
        setRunning(false);
        setSettled(true);
      }
      return;
    }
    idle.current = 0;
    setPos(i === 0 ? [next, pos[1]] : [pos[0], next]);
  }, animating);

  const shares = marketShares(shown);
  const walk = averageWalk(pos) * BEACH_M;
  const best = averageWalk(optimalPositions(2)) * BEACH_M;

  const { canvasRef: beachRef } = useCanvas(
    (ctx, width, height) => {
      const layout = drawBeach(ctx, width, height, time.current);
      layoutRef.current = layout;
      const X = (u: number) => layout.x0 + u * (layout.x1 - layout.x0);
      // sunbathers on towels, coloured by the cart they walk to
      const sorted = shown.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0]);
      bathers.forEach(([u, a, b], idx) => {
        const d0 = Math.abs(u - shown[0]);
        const d1 = Math.abs(u - shown[1]);
        // sunbathers split evenly between carts on the same spot
        const k = d0 < d1 ? 0 : d1 < d0 ? 1 : idx % 2;
        const x = X(u) + (a - 0.5) * 4;
        const y = layout.sand0 + 16 + b * (layout.sand1 - layout.sand0 - 52);
        ctx.fillStyle = withAlpha(VENDOR[k], 0.85);
        ctx.fillRect(x - 2.5, y - 5, 5, 10);
        ctx.fillStyle = 'rgba(254, 243, 199, 0.9)';
        ctx.beginPath();
        ctx.arc(x, y - 6.5, 1.8, 0, 2 * Math.PI);
        ctx.fill();
        // a faint footpath for some of them
        if (idx % 5 === 0) {
          ctx.strokeStyle = withAlpha(VENDOR[k], 0.22);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, y + 5);
          ctx.lineTo(X(shown[k]), layout.sand1 - 26);
          ctx.stroke();
        }
      });
      // ghost markers for the efficient spots
      for (const q of optimalPositions(2)) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(X(q), layout.sand0 + 4);
        ctx.lineTo(X(q), layout.sand1 - 4);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawScreenText(ctx, 'best for sunbathers', X(0.25), layout.sand1 - 2, { color: ECON.muted, align: 'center', baseline: 'bottom', font: TINY_FONT });
      drawScreenText(ctx, 'best for sunbathers', X(0.75), layout.sand1 - 2, { color: ECON.muted, align: 'center', baseline: 'bottom', font: TINY_FONT });
      // carts, nudged apart when they share a spot
      sorted.forEach(([p, i], rank) => {
        const together = Math.abs(shown[0] - shown[1]) < 0.012;
        drawCart(ctx, X(p) + (together ? (rank ? 9 : -9) : 0), layout.sand1 - 26, VENDOR[i], `${Math.round(shares[i] * 100)}%`);
      });
    },
    [shown, bathers]
  );

  const { canvasRef: walkRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const layout = layoutRef.current ?? { x0: 16, x1: width - 16 };
      const X = (u: number) => layout.x0 + u * (layout.x1 - layout.x0);
      const base = height - 22;
      const Y = (d: number) => base - (d / 0.55) * (base - 26);
      const walkNow = (u: number) => Math.min(Math.abs(u - shown[0]), Math.abs(u - shown[1]));
      const walkBest = (u: number) => Math.min(Math.abs(u - 0.25), Math.abs(u - 0.75));
      // extra walking compared with the efficient spots
      ctx.fillStyle = ECON.deadweightLoss;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(walkBest(0)));
      for (let k = 0; k <= 300; k++) ctx.lineTo(X(k / 300), Y(Math.max(walkNow(k / 300), walkBest(k / 300))));
      for (let k = 300; k >= 0; k--) ctx.lineTo(X(k / 300), Y(walkBest(k / 300)));
      ctx.fill();
      // the walk each sunbather faces now, coloured by vendor
      for (let k = 0; k < 300; k++) {
        const u = (k + 0.5) / 300;
        const owner = Math.abs(u - shown[0]) <= Math.abs(u - shown[1]) ? 0 : 1;
        ctx.fillStyle = withAlpha(VENDOR[owner], 0.28);
        const x = X(k / 300);
        ctx.fillRect(x, Y(walkNow(u)), X((k + 1) / 300) - x + 0.5, base - Y(walkNow(u)));
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let k = 0; k <= 300; k++) (k ? ctx.lineTo : ctx.moveTo).call(ctx, X(k / 300), Y(walkBest(k / 300)));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.beginPath();
      ctx.moveTo(X(0), base);
      ctx.lineTo(X(1), base);
      ctx.stroke();
      drawScreenText(ctx, 'how far each sunbather walks', 10, 6, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'dashed: with carts at the quarter marks · rose: extra walking', width - 10, 6, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, '0 m', X(0), base + 4, { color: ECON.muted, align: 'left', font: TINY_FONT });
      drawScreenText(ctx, `${BEACH_M} m`, X(1), base + 4, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [shown]
  );

  const pointerX = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const l = layoutRef.current;
    if (!l) return 0.5;
    return clamp((e.clientX - r.left - l.x0) / (l.x1 - l.x0), 0, 1);
  };
  const place = (next: [number, number]) => {
    setRunning(false);
    setSettled(false);
    setPos(next);
  };

  const together = Math.abs(pos[0] - pos[1]) < 0.015 && Math.abs(pos[0] - 0.5) < 0.02;

  return (
    <DemoFrame>
      <canvas
        ref={beachRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: BEACH_HEIGHT }}
        role="img"
        aria-label={`A beach with two ice-cream carts at ${Math.round(pos[0] * BEACH_M)} m and ${Math.round(pos[1] * BEACH_M)} m. Sunbathers are coloured by the cart they walk to.`}
        onPointerDown={(e) => {
          const u = pointerX(e);
          drag.current = Math.abs(u - pos[0]) <= Math.abs(u - pos[1]) ? 0 : 1;
          e.currentTarget.setPointerCapture(e.pointerId);
          place(drag.current === 0 ? [u, pos[1]] : [pos[0], u]);
        }}
        onPointerMove={(e) => {
          if (drag.current === null) return;
          const u = pointerX(e);
          place(drag.current === 0 ? [u, pos[1]] : [pos[0], u]);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <canvas ref={walkRef} className="block w-full border-t" style={{ height: WALK_HEIGHT }} role="img" aria-label={`Walking distance along the beach; the average walk is ${Math.round(walk)} m against ${Math.round(best)} m with the carts at the quarter marks.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${Math.round(marketShares(pos)[0] * 100)}%`} label="blue cart’s customers" tone="blue" />
          <DemoStat value={`${Math.round(marketShares(pos)[1] * 100)}%`} label="red cart’s customers" tone="rose" />
          <DemoStat value={`${Math.round(walk)} m`} label="average walk to a cart" />
          <DemoStat value={`${Math.round(best)} m`} label="average walk, carts at the quarter marks" tone="teal" />
        </div>
        <DemoCallout>
          {together || settled ? (
            <>
              The carts have ended up back to back in the middle, each with half the beach. Neither can gain by moving: a step
              either way hands customers to the other. But the average walk is {Math.round(walk)} m, twice the{' '}
              {Math.round(best)} m it would be with a cart at each quarter mark, where each vendor would still have half the
              beach. Competition has made the beach worse for sunbathers without helping the vendors at all.
            </>
          ) : running ? (
            <>Each move, one vendor steps to the spot that wins it the most customers: just beside its rival, on the side with more beach. Watch them leapfrog toward the middle.</>
          ) : (
            <>Drag the carts, or let the vendors compete. Every sunbather walks to the nearer cart, so a vendor’s customers are everyone on its side of the halfway point between the carts.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Blue cart (m along the beach)" value={Math.round(pos[0] * BEACH_M)} min={0} max={BEACH_M} step={10} tone="blue" onValueChange={(v) => place([v / BEACH_M, pos[1]])} />
          <LabeledSlider label="Red cart (m along the beach)" value={Math.round(pos[1] * BEACH_M)} min={0} max={BEACH_M} step={10} tone="rose" onValueChange={(v) => place([pos[0], v / BEACH_M])} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (settled) {
                place([0.12, 0.83]);
                return;
              }
              idle.current = 0;
              clock.current = MOVE;
              setRunning((r) => !r);
            }}
          >
            {running ? 'Pause' : settled ? 'Start again' : 'Let the vendors compete'}
          </ActionButton>
          <ActionButton onClick={() => place([0.25, 0.75])}>Put them at the quarter marks</ActionButton>
          <ActionButton onClick={() => place([0.05, 0.2])}>Both at one end</ActionButton>
        </div>
        <DemoNote>
          Equal prices, so only distance matters. Each move is a best response on a 10 m grid. From the quarter marks, the
          blue vendor gains by edging right: it keeps everyone to its left and wins some of the middle. That temptation is
          what unravels the efficient layout.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
