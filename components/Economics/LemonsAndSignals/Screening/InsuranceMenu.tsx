'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawLabel, drawPoint, pointerPos, useAnimationFrame, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  chooseContract,
  coverage,
  endowment,
  fairFullInsurance,
  pooledProbability,
  profit,
  separatingMenu,
  type Contract,
} from '@/lib/economics/lemons-and-signals/screening';
import { useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_TYPE, MONEY } from '../shared/colors';
import { MARKET, drawIndifference, drawPlane, kd } from './plane';

/**
 * Design an insurance menu. Drag contracts A and B around the insurance
 * plane; twenty customers, half high-risk and half low-risk, each pick
 * whichever option (or no insurance) they like best, and walk there. Each
 * contract’s profit depends on who buys it.
 */

const HEIGHT = 460;
const PER_TYPE = 10;
const m = MARKET;
const RS = separatingMenu(m);

export function InsuranceMenu() {
  const [menu, setMenu] = useState<[Contract, Contract]>([
    { c1: 80, c2: 62 },
    { c1: 92, c2: 50 },
  ]);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<number | null>(null);
  const dotsRef = useRef<[number, number][]>(Array.from({ length: 2 * PER_TYPE }, () => [m.wealth, m.wealth - m.loss]));
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const choiceHigh = chooseContract(m, m.pHigh, menu);
  const choiceLow = chooseContract(m, m.pLow, menu);
  const at = (i: number) => (i < 0 ? endowment(m) : menu[i]);
  const profits = menu.map((k, i) => {
    let total = 0;
    if (choiceHigh === i) total += PER_TYPE * profit(m, m.pHigh, k);
    if (choiceLow === i) total += PER_TYPE * profit(m, m.pLow, k);
    return total;
  });
  const total = profits[0] + profits[1];
  const targets = Array.from({ length: 2 * PER_TYPE }, (_, i) => {
    const k = at(i < PER_TYPE ? choiceHigh : choiceLow);
    // customers cluster in a little ring around their contract
    const a = (i * 2.399963) % (Math.PI * 2);
    const r = 0.9 + 1.4 * Math.sqrt((i % PER_TYPE) / PER_TYPE);
    return [k.c1 + r * Math.cos(a), k.c2 + r * Math.sin(a)] as [number, number];
  });
  const moving = dotsRef.current.some(([x, y], i) => Math.hypot(x - targets[i][0], y - targets[i][1]) > 0.05);

  useAnimationFrame((dt) => {
    let still = true;
    dotsRef.current = dotsRef.current.map(([x, y], i) => {
      const f = Math.min(1, dt * (2.5 + (i % 4) * 0.5));
      const nx = x + (targets[i][0] - x) * f;
      const ny = y + (targets[i][1] - y) * f;
      if (Math.hypot(nx - targets[i][0], ny - targets[i][1]) > 0.05) still = false;
      return [nx, ny];
    });
    redraw();
    if (still) setVersion((v) => v + 1);
  }, moving && visible);

  function place(i: number, px: number, py: number) {
    const v = viewRef.current;
    if (!v) return;
    const c1 = Math.min(m.wealth, Math.max(v.xMin + 1, v.wx(px)));
    const c2 = Math.min(v.yMax - 1, Math.max(m.wealth - m.loss, v.wy(py)));
    setMenu((old) => {
      const next: [Contract, Contract] = [...old];
      next[i] = { c1, c2 };
      return next;
    });
  }

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const view = drawPlane(ctx, m, { x: 0, y: 0, w: width, h: height });
      viewRef.current = view;
      drawIndifference(ctx, view, m.pHigh, at(choiceHigh), 'rgba(251, 113, 133, 0.7)');
      drawIndifference(ctx, view, m.pLow, at(choiceLow), 'rgba(34, 211, 238, 0.7)');
      dotsRef.current.forEach(([x, y], i) => drawPoint(ctx, view, x, y, { color: i < PER_TYPE ? BAD_TYPE : GOOD_TYPE, r: 3.2, ring: false }));
      menu.forEach((k, i) => {
        drawPoint(ctx, view, k.c1, k.c2, { color: MONEY, r: 9 });
        drawLabel(ctx, view, 'AB'[i], k.c1, k.c2, { color: '#0a0a1a', dx: 0, dy: 0, align: 'center', baseline: 'middle', font: 'bold 11px ui-sans-serif, system-ui, sans-serif' });
        const buyers = (choiceHigh === i ? 'high-risk' : '') + (choiceHigh === i && choiceLow === i ? ' + ' : '') + (choiceLow === i ? 'low-risk' : '');
        drawLabel(ctx, view, buyers ? `${buyers}: ${profits[i] >= 0 ? '+' : '−'}${kd(Math.abs(profits[i]))}` : 'no buyers', k.c1, k.c2, {
          color: !buyers ? ECON.muted : profits[i] >= -0.05 ? ECON.glut : ECON.shortage,
          dx: 13,
          dy: -8,
          font: '11px ui-sans-serif, system-ui, sans-serif',
        });
      });
    },
    [menu]
  );

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const v = viewRef.current;
    if (!v) return;
    const [px, py] = pointerPos(e);
    let best = -1;
    let bestD = 28;
    menu.forEach((k, i) => {
      const d = Math.hypot(v.sx(k.c1) - px, v.sy(k.c2) - py);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    if (best < 0) return;
    dragRef.current = best;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onKey(e: React.KeyboardEvent, i: number) {
    const d = e.shiftKey ? 5 : 1;
    const k = menu[i];
    const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
    const mv = moves[e.key];
    if (!mv) return;
    e.preventDefault();
    const next: [Contract, Contract] = [...menu];
    next[i] = { c1: Math.min(m.wealth, k.c1 + mv[0]), c2: Math.max(m.wealth - m.loss, k.c2 + mv[1]) };
    setMenu(next);
  }

  const name = (i: number) => (i < 0 ? 'no insurance' : `contract ${'AB'[i]}`);
  const pooled = fairFullInsurance(m, pooledProbability(m));

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full touch-none cursor-grab"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Insurance plane. High-risk customers choose ${name(choiceHigh)}, low-risk choose ${name(choiceLow)}. Insurer’s total profit ${kd(total)} per twenty customers.`}
          onPointerDown={onPointerDown}
          onPointerMove={(e) => dragRef.current !== null && place(dragRef.current, ...pointerPos(e))}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={name(choiceHigh)} label="high-risk customers choose" tone="rose" />
          <DemoStat value={name(choiceLow)} label="low-risk customers choose" tone="cyan" />
          <DemoStat value={`${total >= 0 ? '' : '−'}${kd(Math.abs(total))}`} label="insurer’s profit, 20 customers" alarming={total < -0.05} />
        </div>
        <DemoCallout>
          {choiceHigh === choiceLow && choiceHigh >= 0 ? (
            <>
              Everyone buys {name(choiceHigh)}. With the risks pooled, the price has to cover the average customer, and the safe
              customers subsidise the risky ones.
            </>
          ) : choiceLow < 0 && choiceHigh >= 0 ? (
            <>
              The low-risk customers walk away: at these terms insurance is a bad deal for them. Only the high-risk buy, so{' '}
              {name(choiceHigh)} has to be priced for them alone. This is adverse selection.
            </>
          ) : choiceHigh >= 0 && choiceLow >= 0 ? (
            <>
              The customers have sorted themselves: high-risk into {name(choiceHigh)}, low-risk into {name(choiceLow)}. The menu
              learned what the insurer couldn’t see. Check whether both contracts break even.
            </>
          ) : (
            <>Drag the gold contracts A and B. Coral curves are what high-risk customers find just as good as their current choice; cyan for low-risk.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setMenu([RS.high, RS.low])}>
            Rothschild–Stiglitz menu
          </ActionButton>
          <ActionButton onClick={() => setMenu([pooled, endowment(m)])}>One price for everyone</ActionButton>
          <ActionButton
            onClick={() =>
              setMenu([
                { c1: 80, c2: 62 },
                { c1: 92, c2: 50 },
              ])
            }
          >
            Reset
          </ActionButton>
          <span className="sr-only">Use the buttons below to move each contract with the arrow keys.</span>
          {[0, 1].map((i) => (
            <button
              key={i}
              type="button"
              onKeyDown={(e) => onKey(e, i)}
              className="rounded-md border px-2 text-xs text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              aria-label={`Contract ${'AB'[i]}: ${kd(m.wealth - menu[i].c1)} premium, ${kd(coverage(m, menu[i]))} payout. Use arrow keys to move.`}
            >
              move {'AB'[i]} with arrow keys
            </button>
          ))}
        </div>
        <DemoNote>
          Each customer has $100k and faces a $75k accident: high-risk (coral) with probability 50%, low-risk (cyan) 15%. A
          contract sits at the wealth it leaves you with in each case: further left means a bigger premium, higher up a bigger
          payout. The dashed lines are break-even contracts for each type; the 45° line is full insurance.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
