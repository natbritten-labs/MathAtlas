'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, pointerPos, ramp, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { TINY, panel, refLine, series, yTicks, type Box } from '@/components/EmergentEconomies/shared/sim';
import { CLASSIC_CONFIG, STAGES, STERMAN_POLICY, runBeerGame, stepDemand, totalCost } from '@/lib/cycles-and-chaos/beer-game';
import { FUCHSIA, STAGE_COLORS } from '../shared/colors';
import { useHoldTouch } from '@/hooks/useTouchDrag';

/**
 * Where does the bullwhip come from? Two numbers in the ordering rule: how
 * hard players chase their inventory gap (αS) and how much of the supply
 * line they remember (β). The map colours the chain's total cost over the
 * whole (αS, β) square; drag the point and the four stages' net inventories
 * on the right show the oscillation growing or dying away. Sterman's
 * estimate from real players is marked.
 */

const WEEKS = 40;
const GRID = 36;
const A_MAX = 1;
const demand = stepDemand(WEEKS);

function chain(alphaS: number, beta: number) {
  return runBeerGame({ ...CLASSIC_CONFIG, policy: { ...STERMAN_POLICY, alphaS, beta } }, demand);
}

export function SupplyLineBlindness() {
  const [alphaS, setAlphaS] = useState(STERMAN_POLICY.alphaS);
  const [beta, setBeta] = useState(STERMAN_POLICY.beta);
  const dragging = useRef(false);
  const mapBox = useRef<Box>({ x: 0, y: 0, w: 1, h: 1 });

  // log cost over the square, cheap to compute: 1296 games of 40 weeks
  const costs = useMemo(() => {
    const out = new Float64Array(GRID * GRID);
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++) out[j * GRID + i] = Math.log10(totalCost(chain(((i + 0.5) / GRID) * A_MAX, (j + 0.5) / GRID)));
    return out;
  }, []);
  const [cMin, cMax] = useMemo(() => [Math.min(...costs), Math.max(...costs)], [costs]);
  const game = useMemo(() => chain(alphaS, beta), [alphaS, beta]);
  const cost = totalCost(game);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 620;
      const side = narrow ? Math.min(width - 20, 300) : Math.min(height - 20, width * 0.42);
      const mBox: Box = { x: 10, y: 10, w: side, h: side };
      const sBox: Box = narrow ? { x: 10, y: side + 20, w: width - 20, h: height - side - 30 } : { x: side + 24, y: 10, w: width - side - 34, h: height - 20 };
      // cost map
      const b = panel(ctx, mBox, 'Chain cost (log scale)', { padLeft: 34, padBottom: 26 });
      mapBox.current = b;
      const cw = b.w / GRID;
      const ch = b.h / GRID;
      for (let i = 0; i < GRID; i++)
        for (let j = 0; j < GRID; j++) {
          const [r, g, bl] = ramp((costs[j * GRID + i] - cMin) / (cMax - cMin));
          ctx.fillStyle = `rgb(${r}, ${g}, ${bl})`;
          ctx.fillRect(b.x + i * cw, b.y + b.h - (j + 1) * ch, cw + 0.6, ch + 0.6);
        }
      drawScreenText(ctx, 'chase the stock gap, αS →', b.x + b.w, b.y + b.h + 12, { color: ECON.muted, align: 'right', font: TINY });
      drawScreenText(ctx, '0', b.x, b.y + b.h + 2, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, '1', b.x + b.w, b.y + b.h + 2, { color: ECON.muted, align: 'center', font: TINY });
      ctx.save();
      ctx.translate(b.x - 20, b.y + b.h / 2);
      ctx.rotate(-Math.PI / 2);
      drawScreenText(ctx, 'remember the supply line, β →', 0, 0, { color: ECON.muted, align: 'center', baseline: 'middle', font: TINY });
      ctx.restore();
      const sx = (a: number) => b.x + (a / A_MAX) * b.w;
      const sy = (be: number) => b.y + b.h - be * b.h;
      // Sterman's estimate
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx(STERMAN_POLICY.alphaS), sy(STERMAN_POLICY.beta), 6, 0, Math.PI * 2);
      ctx.stroke();
      drawScreenText(ctx, 'real players', sx(STERMAN_POLICY.alphaS) + 9, sy(STERMAN_POLICY.beta) + 2, { color: '#f8fafc', baseline: 'middle', font: TINY });
      // the reader's point
      ctx.save();
      ctx.shadowColor = FUCHSIA;
      ctx.shadowBlur = 12;
      ctx.fillStyle = FUCHSIA;
      ctx.beginPath();
      ctx.arc(sx(alphaS), sy(beta), 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
      // net inventories
      const p = panel(ctx, sBox, 'Net inventory (stock minus backlog) at each stage', { padLeft: 34, padBottom: 16 });
      const all = game.inventoryHistory.flatMap((inv, k) => inv.map((v, t) => v - game.backlogHistory[k][t]));
      const lo = Math.min(-20, ...all);
      const hi = Math.max(30, ...all);
      const step = hi - lo > 150 ? 50 : 20;
      const ticks: number[] = [];
      for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
      yTicks(ctx, p, ticks, lo, hi, (v) => String(v));
      refLine(ctx, p, 0, lo, hi, 'rgba(244, 63, 94, 0.6)', 'stock-out');
      for (let k = 3; k >= 0; k--) {
        const net = game.inventoryHistory[k].map((v, t) => v - game.backlogHistory[k][t]);
        series(ctx, p, net, lo, hi, { color: STAGE_COLORS[k], width: k === 3 ? 2.25 : 1.6 });
      }
      STAGES.forEach((s, k) => drawScreenText(ctx, s, p.x + 6 + k * Math.min(90, p.w / 4), p.y + 2, { color: STAGE_COLORS[k], font: TINY }));
      drawScreenText(ctx, `${WEEKS} weeks`, p.x + p.w, p.y + p.h + 3, { color: ECON.muted, align: 'right', font: TINY });
    },
    [alphaS, beta, game, costs]
  );

  useHoldTouch(canvasRef, () => dragging.current);

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const b = mapBox.current;
    setAlphaS(Math.round(clamp(((px - b.x) / b.w) * A_MAX, 0.02, A_MAX) * 100) / 100);
    setBeta(Math.round(clamp(1 - (py - b.y) / b.h, 0, 1) * 100) / 100);
  };
  const inMap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const b = mapBox.current;
    return px >= b.x - 10 && px <= b.x + b.w + 10 && py >= b.y - 10 && py <= b.y + b.h + 10;
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block h-[600px] w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[620px]:h-[340px]"
        role="img"
        aria-label={`Ordering rule with αS ${alphaS.toFixed(2)} and β ${beta.toFixed(2)}; total chain cost $${Math.round(cost)}. Arrow keys move the point.`}
        onPointerDown={(e) => {
          if (!inMap(e)) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && setFromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={(e) => {
          const da = e.key === 'ArrowLeft' ? -0.02 : e.key === 'ArrowRight' ? 0.02 : 0;
          const db = e.key === 'ArrowDown' ? -0.02 : e.key === 'ArrowUp' ? 0.02 : 0;
          if (!da && !db) return;
          e.preventDefault();
          setAlphaS((a) => Math.round(clamp(a + da, 0.02, A_MAX) * 100) / 100);
          setBeta((b) => Math.round(clamp(b + db, 0, 1) * 100) / 100);
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={alphaS.toFixed(2)} label="αS: share of the stock gap ordered each week" />
          <DemoStat value={beta.toFixed(2)} label="β: share of the supply line remembered" />
          <DemoStat value={`$${Math.round(cost)}`} label={`chain cost over ${WEEKS} weeks`} tone="amber" alarming={cost > 3000} />
        </div>
        <DemoCallout>
          {beta >= 0.8
            ? 'Players who remember the beer already on its way order just enough. The step in demand passes up the chain with barely a ripple.'
            : alphaS < 0.1
              ? 'Very patient players hardly chase their stock gap at all, so even forgetting the supply line does little harm. But their stock takes a long time to recover.'
              : 'The bright region is where players react strongly to their stock gap and forget their supply line. They keep ordering while the beer they need is already on its way, then drown in it.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="αS: chase the stock gap" value={alphaS} min={0.02} max={A_MAX} step={0.01} displayValue={alphaS.toFixed(2)} onValueChange={setAlphaS} />
          <LabeledSlider label="β: remember the supply line" value={beta} min={0} max={1} step={0.01} displayValue={beta.toFixed(2)} onValueChange={setBeta} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setAlphaS(STERMAN_POLICY.alphaS);
              setBeta(STERMAN_POLICY.beta);
            }}
          >
            Real players (Sterman 1989)
          </ActionButton>
          <ActionButton onClick={() => setBeta(1)}>Remember the whole supply line</ActionButton>
        </div>
        <DemoNote>
          Each square of the map is a whole {WEEKS}-week game with four computer players, demand stepping from 4 to 8 cases in
          week 5. Brighter means costlier, on a log scale. Drag the point, or focus the map and use the arrow keys.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
