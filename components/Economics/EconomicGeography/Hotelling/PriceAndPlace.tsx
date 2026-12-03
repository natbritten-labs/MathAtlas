'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { deliveredPrice, priceEquilibrium } from '@/lib/economics/economic-geography/hotelling';
import { SMALL_FONT, TINY_FONT, VENDOR, num, withAlpha } from '../shared/map';
import { drawCart } from './beach';

/**
 * Let the vendors set prices too. Walking now costs in proportion to the
 * square of the distance (d'Aspremont, Gabszewicz and Thisse, 1979), and for
 * any two spots the vendors settle on the Nash equilibrium prices. Each
 * parabola is what a sunbather pays at one cart, price plus walk; the lower
 * envelope is what they actually pay. Close together, the carts are near
 * substitutes and a price war drives prices down; far apart, each has its
 * own captive customers. Let them relocate and they flee to opposite ends.
 */

const HEIGHT = 380;
/** walking cost: $ per (beach length)² */
const T = 4;
const P_MAX = 8.5;
const SPEED = 0.35;

/** ∫ₐᵇ t(x − c)² dx */
function walkCost(a: number, b: number, c: number) {
  return (T * ((b - c) ** 3 - (a - c) ** 3)) / 3;
}

export function PriceAndPlace() {
  const [pos, setPos] = useState<[number, number]>([0.42, 0.58]);
  const [moving, setMoving] = useState(false);
  const layoutRef = useRef<{ x0: number; x1: number } | null>(null);
  const drag = useRef<number | null>(null);

  const eq = priceEquilibrium(pos[0], pos[1], T);
  const prices = [eq.p1, eq.p2];
  const lo = Math.min(pos[0], pos[1]);
  const hi = Math.max(pos[0], pos[1]);
  const boundary = pos[0] <= pos[1] ? eq.share1 : eq.share2;
  const walking = pos[0] === pos[1] ? walkCost(0, 1, pos[0]) : walkCost(0, boundary, lo) + walkCost(boundary, 1, hi);
  const ideal = walkCost(0, 0.5, 0.25) + walkCost(0.5, 1, 0.75);

  useAnimationFrame((dt) => {
    // each vendor edges in whichever direction raises its own equilibrium profit
    const h = 1e-3;
    const grad = (i: number) => {
      const shift = (d: number) => {
        const p: [number, number] = [...pos];
        p[i] = clamp(p[i] + d, 0, 1);
        const e = priceEquilibrium(p[0], p[1], T);
        return i === 0 ? e.profit1 : e.profit2;
      };
      return (shift(h) - shift(-h)) / (2 * h);
    };
    // standing together, profits are zero and a step either way helps: break the tie outward
    const together = Math.abs(pos[0] - pos[1]) < 1e-3;
    const dir = (i: number) => (together ? (pos[i] === Math.min(...pos) && (i === 0 || pos[0] !== pos[1]) ? -1 : 1) : Math.sign(grad(i)));
    const next: [number, number] = [0, 1].map((i) => clamp(pos[i] + dir(i) * SPEED * dt, 0, 1)) as [number, number];
    if (Math.abs(next[0] - pos[0]) < 1e-6 && Math.abs(next[1] - pos[1]) < 1e-6) setMoving(false);
    setPos(next);
  }, moving);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const x0 = 46;
      const x1 = width - 18;
      layoutRef.current = { x0, x1 };
      const base = height - 62;
      const X = (u: number) => x0 + u * (x1 - x0);
      const Y = (p: number) => base - (p / P_MAX) * (base - 16);
      // gridlines for dollars
      for (let p = 2; p <= P_MAX; p += 2) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.beginPath();
        ctx.moveTo(x0, Y(p));
        ctx.lineTo(x1, Y(p));
        ctx.stroke();
        drawScreenText(ctx, `$${p}`, x0 - 6, Y(p), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
      }
      // what each sunbather pays: the lower envelope, filled by vendor
      const N = 240;
      for (let k = 0; k < N; k++) {
        const u = (k + 0.5) / N;
        const c = [0, 1].map((i) => deliveredPrice(prices[i], pos[i], u, T));
        const who = c[0] < c[1] || (c[0] === c[1] && k % 2 === 0) ? 0 : 1;
        ctx.fillStyle = withAlpha(VENDOR[who], 0.2);
        ctx.fillRect(X(k / N), Y(Math.min(P_MAX, c[who])), X((k + 1) / N) - X(k / N) + 0.5, base - Y(Math.min(P_MAX, c[who])));
        // the price part of it, darker
        ctx.fillStyle = withAlpha(VENDOR[who], 0.38);
        ctx.fillRect(X(k / N), Y(prices[who]), X((k + 1) / N) - X(k / N) + 0.5, base - Y(prices[who]));
      }
      // both full parabolas, thin
      [0, 1].forEach((i) => {
        ctx.strokeStyle = withAlpha(VENDOR[i], 0.8);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k <= N; k++) {
          const u = k / N;
          const y = Y(Math.min(P_MAX * 1.05, deliveredPrice(prices[i], pos[i], u, T)));
          if (k) ctx.lineTo(X(u), y);
          else ctx.moveTo(X(u), y);
        }
        ctx.stroke();
      });
      // the price war line: marginal cost
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.beginPath();
      ctx.moveTo(x0, base);
      ctx.lineTo(x1, base);
      ctx.stroke();
      drawScreenText(ctx, 'cost of a cone ($0 here: prices are markups)', x1, base + 2, { color: ECON.muted, align: 'right', font: TINY_FONT });
      // the beach and carts
      ctx.fillStyle = 'rgba(253, 230, 138, 0.14)';
      ctx.fillRect(x0, base + 16, x1 - x0, 44);
      for (const q of [0.25, 0.75]) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.3)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(X(q), base + 16);
        ctx.lineTo(X(q), base + 60);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      [0, 1].forEach((i) => {
        const together = Math.abs(pos[0] - pos[1]) < 0.02;
        drawCart(ctx, X(pos[i]) + (together ? (i ? 9 : -9) : 0), base + 38, VENDOR[i], `$${prices[i].toFixed(2)}`);
      });
      drawScreenText(ctx, 'price + walk paid by a sunbather at each spot', x0 + 4, 4, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'darker: the price · lighter: the walk', width - 12, 4, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [pos, prices[0], prices[1]]
  );

  const pointerU = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const l = layoutRef.current;
    if (!l) return 0.5;
    return clamp((e.clientX - r.left - l.x0) / (l.x1 - l.x0), 0, 1);
  };
  const place = (i: number, u: number) => {
    setMoving(false);
    setPos((p) => (i === 0 ? [u, p[1]] : [p[0], u]));
  };

  const apart = hi - lo;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Two carts at ${Math.round(pos[0] * 1000)} m and ${Math.round(pos[1] * 1000)} m charging $${eq.p1.toFixed(2)} and $${eq.p2.toFixed(2)}; parabolas show price plus walking cost along the beach.`}
        onPointerDown={(e) => {
          const u = pointerU(e);
          drag.current = Math.abs(u - pos[0]) <= Math.abs(u - pos[1]) ? 0 : 1;
          e.currentTarget.setPointerCapture(e.pointerId);
          place(drag.current, u);
        }}
        onPointerMove={(e) => drag.current !== null && place(drag.current, pointerU(e))}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`$${eq.profit1.toFixed(2)}`} label="blue’s profit per sunbather" tone="blue" />
          <DemoStat value={`$${eq.profit2.toFixed(2)}`} label="red’s profit per sunbather" tone="rose" />
          <DemoStat value={`$${walking.toFixed(2)}`} label="average cost of the walk" />
          <DemoStat value={`$${ideal.toFixed(2)}`} label="walk with carts at the quarter marks" tone="teal" />
        </div>
        <DemoCallout>
          {apart < 0.03 ? (
            <>Side by side, the carts sell the same thing in the same place, so each undercuts the other until prices hit cost and nobody earns anything. This is the Bertrand price war, and it is why neither vendor wants to stand here.</>
          ) : moving ? (
            <>Each vendor is edging away from the other. Moving away loses a few customers in the middle but softens the price war by more.</>
          ) : lo <= 0.001 && hi >= 0.999 ? (
            <>
              Maximum differentiation: one cart at each end, each charging ${eq.p1.toFixed(2)} and earning ${eq.profit1.toFixed(2)} per
              sunbather. The opposite of the fixed-price outcome, and again not what sunbathers would choose: the walk averages $
              {walking.toFixed(2)}, against ${ideal.toFixed(2)} with carts at the quarter marks.
            </>
          ) : (
            <>
              {apart < 0.5 ? 'The carts are close, so customers can easily switch and the prices stay low. ' : 'The carts are far apart, so each has customers who would rather pay more than walk further. '}
              Drag a cart and watch both prices respond. Then let the vendors choose where to stand.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Blue cart (m along the beach)" value={Math.round(pos[0] * 1000)} min={0} max={1000} step={10} tone="blue" onValueChange={(v) => place(0, v / 1000)} />
          <LabeledSlider label="Red cart (m along the beach)" value={Math.round(pos[1] * 1000)} min={0} max={1000} step={10} tone="rose" onValueChange={(v) => place(1, v / 1000)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setMoving((m) => !m)}>
            {moving ? 'Pause' : 'Let them choose where to stand'}
          </ActionButton>
          <ActionButton onClick={() => { setMoving(false); setPos([0.47, 0.53]); }}>Start in the middle</ActionButton>
          <ActionButton onClick={() => { setMoving(false); setPos([0.25, 0.75]); }}>Quarter marks</ActionButton>
        </div>
        <DemoNote>
          Walking costs ${T} × (distance as a share of the beach)², so a walk the length of the beach costs ${T}. For any spots,
          the prices shown are the Nash equilibrium: each is the best reply to the other. Then each vendor moves in whichever
          direction raises its own equilibrium profit, which is always away from its rival. Profits per sunbather are markups
          over the cost of a cone; {num(apart * 1000, 0)} m apart now.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
