'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import {
  CLASSIC_CONFIG,
  STAGES,
  STAGE_COUNT,
  bullwhipRatios,
  createBeerGame,
  placeOrders,
  receiveAndShip,
  stepDemand,
  suggestedOrder,
  type BeerGame,
} from '@/lib/economics/cycles-and-chaos/beer-game';
import { BACKLOG, BEER, CUSTOMER, ORDER, STAGE_COLORS, withAlpha } from '../shared/colors';
import { drawOrderRidges } from './ridges';

/**
 * The beer game board. The reader takes one of the four stages and orders
 * each week; the computer plays the other three with Sterman's rule of
 * thumb. Crates of beer roll down the chain toward the customer and order
 * slips travel up it, both taking two weeks per link. Below the board the
 * orders of every stage pile up as a ridgeline, so by the end of the game
 * the reader can see the swell their own decisions helped to make.
 */

const WEEKS = 36;
type Player = 0 | 1 | 2 | 3;
const PLAYERS = STAGES.map((label, k) => ({ value: k as Player, label }));

export function BeerBoard() {
  const [player, setPlayer] = useState<Player>(1);
  const [game, setGame] = useState<BeerGame>(() => fresh());
  const [order, setOrder] = useState(4);
  const [, setVersion] = useState(0);
  /** 0…1 while beer and orders slide one slot along after a week */
  const phaseRef = useRef(1);
  const [moving, setMoving] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const over = game.week >= WEEKS;

  function fresh() {
    const g = createBeerGame(CLASSIC_CONFIG, stepDemand(WEEKS));
    receiveAndShip(g);
    return g;
  }

  function commit(own: number) {
    if (over) return;
    const overrides: (number | undefined)[] = [];
    overrides[player] = own;
    placeOrders(game, overrides);
    if (game.week < WEEKS) receiveAndShip(game);
    phaseRef.current = 0;
    setMoving(true);
    setVersion((v) => v + 1);
  }

  function autoFinish() {
    while (game.week < WEEKS) {
      placeOrders(game);
      if (game.week < WEEKS) receiveAndShip(game);
    }
    phaseRef.current = 1;
    setVersion((v) => v + 1);
    redraw();
  }

  useAnimationFrame((dt) => {
    phaseRef.current = Math.min(1, phaseRef.current + dt * 1.6);
    if (phaseRef.current >= 1) setMoving(false);
    redraw();
  }, moving && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 560;
      const boardH = narrow ? 420 : 250;
      drawBoard(ctx, width, boardH, game, player, phaseRef.current, narrow);
      drawOrderRidges(ctx, { x: 10, y: boardH, w: width - 20, h: height - boardH - 10 }, game, {
        slots: WEEKS,
        title: over ? 'Orders placed each week: the whole game' : 'Orders placed each week so far',
      });
    },
    [game, player]
  );

  const you = game.stages[player];
  const ratios = bullwhipRatios(game);
  const hint = over ? 4 : suggestedOrder(game, player);

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[680px] w-full min-[560px]:h-[540px]"
          role="img"
          aria-label={`The beer game, week ${game.week + (over ? 0 : 1)} of ${WEEKS}. You are the ${STAGES[player]}, with ${you.inventory} cases in stock and ${you.backlog} backlogged. ${STAGES.map((s, k) => `${s} ordered ${game.orders[k][game.week - 1] ?? 4}`).join(', ')}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={over ? `${WEEKS} of ${WEEKS}` : `${game.week + 1} of ${WEEKS}`} label="week" />
          <DemoStat value={you.incoming} label={`new order reaching you (${STAGES[player]})`} />
          <DemoStat value={you.inventory} label="cases in your warehouse" tone="amber" />
          <DemoStat value={you.backlog} label="cases you owe (backlog)" alarming={you.backlog > 0} />
        </div>
        {!over ? (
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Cases to order from upstream this week</span>
              <span className="flex items-center gap-2">
                <ActionButton onClick={() => setOrder((o) => Math.max(0, o - 1))} aria-label="One case fewer">
                  −
                </ActionButton>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={order}
                  onChange={(e) => setOrder(Math.max(0, Math.min(99, Math.round(Number(e.target.value) || 0))))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commit(order);
                  }}
                  className="w-16 rounded-md border bg-background px-2 py-1 text-center font-mono tabular-nums"
                  aria-label="Cases to order"
                />
                <ActionButton onClick={() => setOrder((o) => Math.min(99, o + 1))} aria-label="One case more">
                  +
                </ActionButton>
              </span>
            </label>
            <ActionButton primary onClick={() => commit(order)}>
              Place order and end the week
            </ActionButton>
            <ActionButton onClick={autoFinish} title="The computer plays your stage for the remaining weeks">
              Let the computer finish
            </ActionButton>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              primary
              onClick={() => {
                setGame(fresh());
                setOrder(4);
              }}
            >
              Play again
            </ActionButton>
          </div>
        )}
        <DemoCallout>
          {game.week === 0 ? (
            <>
              Everything is calm: customers buy 4 cases a week and every pipe carries 4. Your order takes two weeks to reach the
              stage above you, and the beer takes two more weeks to arrive. Try to keep your stock near 12 without running out.
            </>
          ) : over ? (
            <>
              Customer demand rose once, from 4 to 8 cases in week 5, and never changed again. Yet the factory’s orders swung
              {` ${Math.round(ratios[3])}`} times as widely as the customers’. Nobody was foolish: every player was reacting
              sensibly to what they could see, while beer they had already ordered was still on its way.
            </>
          ) : you.backlog > 0 ? (
            <>
              You owe {you.backlog} cases and each one costs $1 a week. Remember the {you.supplyLine} cases already ordered and
              not yet arrived before you order more.
            </>
          ) : (
            <>
              You have {you.supplyLine} cases on the way. The computer in your seat would order {hint} this week; you decide.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Your stage</span>
          <OptionGroup
            aria-label="Which stage you play"
            options={PLAYERS}
            value={player}
            onValueChange={(p) => {
              setPlayer(p);
              setGame(fresh());
              setOrder(4);
            }}
          />
        </div>
        <DemoNote>
          A demonstration, not a scored game. Holding a case costs $0.50 a week and owing one costs $1.00, as in the classroom
          version. The other three stages follow the ordering rule Sterman estimated from MIT players: expected demand, plus
          about a quarter of the gap between desired and actual stock, plus a third as much attention to the supply line.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

type Pt = [number, number];

/** The customer, four stations and the brewery, with the two lanes of each link between them. */
function drawBoard(ctx: CanvasRenderingContext2D, width: number, height: number, game: BeerGame, player: number, phase: number, narrow: boolean) {
  const nodes: Pt[] = [];
  const count = STAGE_COUNT + 2;
  for (let i = 0; i < count; i++) {
    if (narrow) nodes.push([width / 2, height - 30 - (i * (height - 60)) / (count - 1)]);
    else nodes.push([30 + (i * (width - 60)) / (count - 1), height / 2 + 6]);
  }
  const cardW = narrow ? Math.min(220, width - 120) : Math.min(132, (width - 60) / (count - 1) - 18);
  const cardH = narrow ? 50 : 104;
  // links between node i (downstream) and node i + 1 (upstream)
  for (let i = 0; i < count - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const gapA = i === 0 ? 18 : (narrow ? cardH : cardW) / 2 + 4;
    const gapB = i === count - 2 ? 18 : (narrow ? cardH : cardW) / 2 + 4;
    const from: Pt = [a[0] + ux * gapA, a[1] + uy * gapA];
    const to: Pt = [b[0] - ux * gapB, b[1] - uy * gapB];
    const off = narrow ? 34 : 22;
    const lane = (side: number, t: number): Pt => [from[0] + (to[0] - from[0]) * t + nx * off * side, from[1] + (to[1] - from[1]) * t + ny * off * side];
    // lanes
    for (const side of [1, -1]) {
      const p = lane(side, 0);
      const q = lane(side, 1);
      ctx.strokeStyle = side > 0 ? withAlpha(BEER, 0.22) : 'rgba(248, 250, 252, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash(side > 0 ? [] : [3, 4]);
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
      ctx.setLineDash([]);
      // arrowhead in the direction of travel: beer goes downstream, orders upstream
      const head = side > 0 ? p : q;
      const dir = side > 0 ? -1 : 1;
      ctx.fillStyle = side > 0 ? withAlpha(BEER, 0.5) : 'rgba(248, 250, 252, 0.4)';
      ctx.beginPath();
      ctx.moveTo(head[0] + ux * dir * 2, head[1] + uy * dir * 2);
      ctx.lineTo(head[0] - ux * dir * 7 + nx * 4, head[1] - uy * dir * 7 + ny * 4);
      ctx.lineTo(head[0] - ux * dir * 7 - nx * 4, head[1] - uy * dir * 7 - ny * 4);
      ctx.fill();
    }
    if (i === 0) {
      // the customer link: this week's purchase, beer handed straight over
      const c = game.stages[0];
      envelope(ctx, lane(-1, 0.5), player === 0 || game.week >= 36 ? String(c.incoming) : '?');
      continue;
    }
    // stage s = i − 1 is downstream; its inbound shipments ride the beer lane, front nearest to it
    const s = i - 1;
    const slide = 1 - phase;
    const inbound = game.stages[s].inbound;
    const L = inbound.length;
    inbound.forEach((q, j) => {
      const t = (j + 1 + slide) / (L + 1);
      if (t <= 1) crate(ctx, lane(1, t), q);
    });
    const orders = s === STAGE_COUNT - 1 ? game.breweryOrders : game.stages[s + 1].incomingOrders;
    const M = orders.length;
    orders.forEach((q, j) => {
      const t = 1 - (j + 1 + slide) / (M + 1);
      if (t >= 0) envelope(ctx, lane(-1, t), String(q));
    });
  }
  // the customer and the brewery
  person(ctx, nodes[0], CUSTOMER);
  drawScreenText(ctx, 'Customers', nodes[0][0], nodes[0][1] + 16, { color: ECON.muted, align: 'center', font: TINY });
  brewery(ctx, nodes[count - 1]);
  drawScreenText(ctx, 'Brewery', nodes[count - 1][0], nodes[count - 1][1] + (narrow ? -26 : 16), { color: ECON.muted, align: 'center', font: TINY });
  // stations
  for (let k = 0; k < STAGE_COUNT; k++) {
    const [cx, cy] = nodes[k + 1];
    const s = game.stages[k];
    const mine = k === player;
    const x = cx - cardW / 2;
    const y = cy - cardH / 2;
    ctx.save();
    if (mine) {
      ctx.shadowColor = STAGE_COLORS[k];
      ctx.shadowBlur = 16;
    }
    ctx.fillStyle = mine ? withAlpha(STAGE_COLORS[k], 0.14) : 'rgba(148, 163, 184, 0.06)';
    ctx.strokeStyle = mine ? STAGE_COLORS[k] : withAlpha(STAGE_COLORS[k], 0.45);
    ctx.lineWidth = mine ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    const last = game.orders[k][game.week - 1];
    if (narrow) {
      drawScreenText(ctx, `${STAGES[k]}${mine ? ' (you)' : ''}`, x + 10, y + 7, { color: STAGE_COLORS[k], font: FONT });
      drawScreenText(ctx, `stock ${s.inventory}`, x + 10, y + 26, { color: BEER, font: FONT });
      if (s.backlog) drawScreenText(ctx, `owes ${s.backlog}`, x + 74, y + 26, { color: BACKLOG, font: FONT });
      drawScreenText(ctx, last !== undefined ? `ordered ${last}` : '', x + cardW - 10, y + 26, { color: ORDER, align: 'right', font: FONT });
      stockBar(ctx, x + 10, y + cardH - 6, cardW - 20, s.inventory, s.backlog);
    } else {
      drawScreenText(ctx, STAGES[k], cx, y + 7, { color: STAGE_COLORS[k], align: 'center', font: FONT });
      if (mine) drawScreenText(ctx, 'you', cx, y - 16, { color: STAGE_COLORS[k], align: 'center', font: 'bold 11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, String(s.inventory), cx, y + 24, { color: BEER, align: 'center', font: 'bold 22px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'in stock', cx, y + 50, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, s.backlog ? `owes ${s.backlog}` : 'no backlog', cx, y + 64, { color: s.backlog ? BACKLOG : ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, last !== undefined ? `last order ${last}` : 'no orders yet', cx, y + 78, { color: ORDER, align: 'center', font: TINY });
      stockBar(ctx, x + 10, y + cardH - 8, cardW - 20, s.inventory, s.backlog);
    }
  }
  if (!narrow) {
    drawScreenText(ctx, '← beer, 2 weeks per link', 12, 10, { color: BEER, font: TINY });
    drawScreenText(ctx, 'orders, 2 weeks per link →', width - 12, 10, { color: ORDER, align: 'right', font: TINY });
  } else {
    drawScreenText(ctx, '↓ beer   ↑ orders, 2 weeks per link', 12, 8, { color: ECON.muted, font: TINY });
  }
}

/** Stock (gold) and backlog (rose) as a thin gauge, scaled to 40 cases. */
function stockBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, stock: number, owed: number) {
  ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.fillRect(x, y, w, 3);
  const mid = x + w * 0.3;
  ctx.fillStyle = BEER;
  ctx.fillRect(mid, y, Math.min(w * 0.7, (stock / 40) * w * 0.7), 3);
  ctx.fillStyle = BACKLOG;
  const back = Math.min(w * 0.3, (owed / 40) * w * 0.3 * 2.33);
  ctx.fillRect(mid - back, y, back, 3);
}

function crate(ctx: CanvasRenderingContext2D, [x, y]: Pt, cases: number) {
  const w = 22 + Math.min(14, Math.max(0, cases - 4));
  ctx.fillStyle = withAlpha(BEER, 0.9);
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 8, w, 16, 3);
  ctx.fill();
  drawScreenText(ctx, String(cases), x, y, { color: '#1c1203', align: 'center', baseline: 'middle', font: 'bold 10px ui-sans-serif, system-ui, sans-serif' });
}

function envelope(ctx: CanvasRenderingContext2D, [x, y]: Pt, label: string) {
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.beginPath();
  ctx.roundRect(x - 11, y - 8, 22, 16, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 7);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 10, y - 7);
  ctx.stroke();
  drawScreenText(ctx, label, x, y + 2, { color: '#0f172a', align: 'center', baseline: 'middle', font: 'bold 9px ui-sans-serif, system-ui, sans-serif' });
}

function person(ctx: CanvasRenderingContext2D, [x, y]: Pt, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 4.5, y - 2, 9, 12, 3);
  ctx.fill();
}

function brewery(ctx: CanvasRenderingContext2D, [x, y]: Pt) {
  ctx.fillStyle = withAlpha(BEER, 0.25);
  ctx.strokeStyle = withAlpha(BEER, 0.8);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 10, 20, 20, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(x + 3, y - 18, 5, 8);
}
