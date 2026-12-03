'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { GOOD, TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { clearingVector } from '@/lib/economics/bubbles-and-panics/contagion';
import { FAILED, HEALTHY } from '../shared/colors';

/**
 * Who pays whom when a bank can't pay. Seven banks owe each other money
 * (arrows run from debtor to creditor, thicker for bigger debts) and each
 * also owes its depositors 30. Pick a bank and wipe out part of its outside
 * assets. It pays its creditors what it can, pro rata, so they receive
 * less, and if that eats through their equity they pay less too. The
 * clearing vector, the set of payments consistent with everyone else's,
 * is solved exactly; flowing dashes show the money moving, slowing where
 * payments fall short, and each failed bank is labelled with the wave of
 * defaults it belongs to.
 */

const HEIGHT = 420;
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const DEPOSITS = 30;
/** Illustrative interbank debts [debtor, creditor, amount]; every bank owes as much as it is owed. */
const DEBTS: [number, number, number][] = [
  [0, 1, 30], [0, 2, 20],
  [1, 2, 25], [1, 3, 20], [1, 4, 15],
  [2, 3, 30], [2, 4, 10], [2, 5, 15],
  [3, 4, 25], [3, 0, 10], [3, 6, 15],
  [4, 5, 30], [4, 0, 20],
  [5, 6, 20], [5, 0, 10], [5, 1, 15],
  [6, 1, 15], [6, 2, 10], [6, 0, 10],
];
const EQUITY = [8, 4, 6, 3, 5, 4, 6];
const OUTSIDE = EQUITY.map((q) => q + DEPOSITS);
const OWES = (() => {
  // banks 0–6 plus their depositors as an eighth creditor who owes nothing
  const m = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
  for (const [i, j, v] of DEBTS) m[i][j] = v;
  for (let i = 0; i < 7; i++) m[i][7] = DEPOSITS;
  return m;
})();
const BANK_OPTIONS = NAMES.map((n, i) => ({ value: i, label: n }));

export function WhoPaysWhom() {
  const [shocked, setShocked] = useState(0);
  const [loss, setLoss] = useState(0.5);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const timeRef = useRef(0);
  const ptsRef = useRef<[number, number][]>([]);

  const result = useMemo(() => {
    const outside = [...OUTSIDE, 0];
    outside[shocked] *= 1 - loss;
    const { pay, total, defaultRound } = clearingVector(OWES, outside);
    const received = Array.from({ length: 8 }, (_, i) => pay.reduce((s, p, j) => s + (total[j] ? (OWES[j][i] / total[j]) * p : 0), 0));
    const equity = received.map((r, i) => outside[i] + r - pay[i]);
    return { pay, total, defaultRound, equity, depositorsPaid: received[7] };
  }, [shocked, loss]);

  useAnimationFrame((dt) => {
    timeRef.current += dt;
    redraw();
  }, visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2 - 6;
      const R = Math.min(width * 0.38, height * 0.36);
      const pts = NAMES.map((_, i) => {
        const a = -Math.PI / 2 + (i / NAMES.length) * Math.PI * 2;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as [number, number];
      });
      ptsRef.current = pts;
      const { pay, total, defaultRound, equity } = result;
      const node = 24;
      const t = timeRef.current;
      // debts as curved arrows from debtor to creditor
      for (const [i, j, v] of DEBTS) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[j];
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        // bend each arrow to the right of its direction so opposite debts don't overlap
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        const qx = mx + (-dy / len) * len * 0.12;
        const qy = my + (dx / len) * len * 0.12;
        const frac = pay[i] / total[i];
        const short = frac < 1 - 1e-9;
        ctx.lineWidth = 1 + v * 0.13;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(qx, qy, x1, y1);
        ctx.stroke();
        ctx.strokeStyle = short ? `rgba(251, 113, 133, ${0.35 + 0.6 * frac})` : 'rgba(52, 211, 153, 0.75)';
        ctx.setLineDash([6, 10]);
        ctx.lineDashOffset = -t * 40 * frac;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(qx, qy, x1, y1);
        ctx.stroke();
        ctx.setLineDash([]);
        // arrowhead just outside the creditor
        const ax = x1 - qx;
        const ay = y1 - qy;
        const al = Math.hypot(ax, ay);
        const hx = x1 - (ax / al) * (node + 3);
        const hy = y1 - (ay / al) * (node + 3);
        const ux = ax / al;
        const uy = ay / al;
        ctx.fillStyle = short ? 'rgba(251, 113, 133, 0.9)' : 'rgba(52, 211, 153, 0.85)';
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx - ux * 8 - uy * 4, hy - uy * 8 + ux * 4);
        ctx.lineTo(hx - ux * 8 + uy * 4, hy - uy * 8 - ux * 4);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < NAMES.length; i++) {
        const [x, y] = pts[i];
        const failed = defaultRound[i] >= 0;
        const frac = pay[i] / total[i];
        const color = failed ? FAILED : HEALTHY;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = failed ? 18 : 10;
        ctx.fillStyle = '#0f1029';
        ctx.beginPath();
        ctx.arc(x, y, node, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // ring: share of its debts the bank pays
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.beginPath();
        ctx.arc(x, y, node - 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = failed ? FAILED : GOOD;
        ctx.beginPath();
        ctx.arc(x, y, node - 3, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
        if (i === shocked) {
          ctx.strokeStyle = ECON.price;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(x, y, node + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        drawScreenText(ctx, NAMES[i], x, y, { color: ECON.text, align: 'center', baseline: 'middle', font: 'bold 14px ui-sans-serif, system-ui, sans-serif' });
        const below = y > cy;
        const ly = below ? y + node + 8 : y - node - 8;
        const base = below ? 'top' : 'bottom';
        const label = failed ? `pays ${Math.round(frac * 100)}% · wave ${defaultRound[i] + 1}` : `equity ${equity[i].toFixed(1)}`;
        drawScreenText(ctx, label, x, ly, { color: failed ? '#fda4af' : ECON.muted, align: 'center', baseline: base, font: TINY });
      }
      drawScreenText(ctx, 'arrows run from debtor to creditor; each bank also owes its depositors 30', width / 2, height - 16, { color: ECON.muted, align: 'center', font: TINY });
    },
    [result, shocked]
  );

  const failed = result.defaultRound.slice(0, 7).filter((r) => r >= 0).length;
  const waves = Math.max(0, ...result.defaultRound.slice(0, 7)) + 1;
  const shortfall = result.total.slice(0, 7).reduce((s, tot, i) => s + tot - result.pay[i], 0);
  const depositorLoss = 7 * DEPOSITS - result.depositorsPaid;
  const others = result.defaultRound.slice(0, 7).filter((r, i) => r >= 0 && i !== shocked).length;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-pointer touch-manipulation"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Bank ${NAMES[shocked]} loses ${Math.round(loss * 100)}% of its outside assets. ${failed} banks cannot pay in full: ${NAMES.filter((_, i) => result.defaultRound[i] >= 0).join(', ') || 'none'}.`}
          onPointerDown={(e) => {
            const [px, py] = pointerPos(e);
            const i = ptsRef.current.findIndex(([x, y]) => (x - px) ** 2 + (y - py) ** 2 < 30 * 30);
            if (i >= 0) setShocked(i);
          }}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={failed} label="banks that can’t pay in full" alarming={failed > 0} />
          <DemoStat value={failed ? waves : 0} label="waves of default" tone="amber" />
          <DemoStat value={shortfall.toFixed(1)} label="unpaid debts" tone="rose" />
          <DemoStat value={depositorLoss.toFixed(1)} label={`depositors lose (of ${7 * DEPOSITS})`} tone="cyan" />
        </div>
        <DemoCallout>
          {failed === 0 ? (
            <>
              {NAMES[shocked]}’s equity absorbs the loss and every debt is paid: all the arrows flow green. Push the loss higher,
              or pick a bank with a thinner cushion.
            </>
          ) : others === 0 ? (
            <>
              {NAMES[shocked]} can no longer pay in full, so it pays every creditor the same fraction. Its creditors take a hit
              but their equity covers it. Increase the loss and watch for a second wave.
            </>
          ) : (
            <>
              The loss spread: {NAMES[shocked]}’s shortfall pushed {others} other {others === 1 ? 'bank' : 'banks'} into default,
              in {waves} waves. None of them made a bad investment; they were owed money by a bank that did. Every payment
              here is consistent with every other, which is what makes this a clearing vector.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Bank hit by the loss</span>
          <OptionGroup options={BANK_OPTIONS} value={shocked} onValueChange={setShocked} aria-label="Bank hit by the loss" />
        </div>
        <LabeledSlider label={`Share of ${NAMES[shocked]}’s outside assets lost`} value={loss} displayValue={`${Math.round(loss * 100)}%`} min={0} max={1} step={0.05} tone="rose" onValueChange={setLoss} />
        <DemoNote>
          Illustrative balance sheets: each bank owes its depositors 30, owes and is owed equal amounts by other banks, and has
          equity between 3 and 8. Creditors, depositors included, are paid pro rata. Waves are the rounds of Eisenberg and
          Noe’s fictitious default algorithm: wave 2 defaults only because wave 1 did.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
