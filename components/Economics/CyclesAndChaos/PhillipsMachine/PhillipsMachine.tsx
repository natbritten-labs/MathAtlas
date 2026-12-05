'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import {
  PHILLIPS_DEFAULTS,
  flows,
  injections,
  multiplier,
  phillipsStep,
  steadyIncome,
  type PhillipsParams,
  type PhillipsState,
} from '@/lib/economics/cycles-and-chaos/phillips-machine';
import { IMPORT_WATER, SAVING_WATER, TAX_WATER, WATER, withAlpha } from '../shared/colors';

/**
 * The Phillips machine in water. Spending pours into the national-income
 * tank at the top; income drains out of its base and is split three ways
 * by valves: taxes to the treasury, saving to the bank, imports abroad.
 * What is left is consumption, pumped back up the left side to be spent
 * again. Investment, government spending and exports are pumped up from
 * their tanks. Turn a valve and the level in the income tank moves to a new
 * height, where the water draining out exactly matches the water pouring
 * in: the multiplier, made visible.
 */

/** the drawing is laid out on a 760 × 530 board and scaled to fit */
const W = 760;
const H = 530;
const Y_MAX = 300;
const TANK = { x: 330, y: 96, w: 100, h: 280 };
const SIDE_TANKS = {
  bank: { x: 150, y: 440, w: 100, h: 56, label: 'Bank: saving', color: SAVING_WATER },
  treasury: { x: 500, y: 440, w: 100, h: 56, label: 'Treasury: taxes', color: TAX_WATER },
  foreign: { x: 640, y: 440, w: 100, h: 56, label: 'Abroad: imports', color: IMPORT_WATER },
};
type Pt = [number, number];

export function PhillipsMachine() {
  const [p, setP] = useState<PhillipsParams>(PHILLIPS_DEFAULTS);
  const stateRef = useRef<PhillipsState>({ income: steadyIncome(PHILLIPS_DEFAULTS), treasury: 0, bank: 0, foreign: 0 });
  const timeRef = useRef(0);
  const [, setVersion] = useState(0);
  const tick = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);

  useAnimationFrame((dt) => {
    timeRef.current += dt;
    // one unit of model time per second
    stateRef.current = phillipsStep(stateRef.current, p, dt);
    tick.current += dt;
    if (tick.current > 0.15) {
      tick.current = 0;
      setVersion((v) => v + 1);
    }
    redraw();
  }, visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const s = Math.min(width / W, height / H);
      ctx.save();
      ctx.translate((width - W * s) / 2, (height - H * s) / 2);
      ctx.scale(s, s);
      const font = (n: number, bold = false) => `${bold ? 'bold ' : ''}${n / Math.min(1, s * 1.15)}px ui-sans-serif, system-ui, sans-serif`;
      const text = (str: string, x: number, y: number, color: string, size = 11, align: CanvasTextAlign = 'center', baseline: CanvasTextBaseline = 'middle', bold = false) => {
        ctx.font = font(size, bold);
        ctx.textAlign = align;
        ctx.textBaseline = baseline;
        ctx.lineWidth = 3 / s;
        ctx.strokeStyle = 'rgba(10, 10, 26, 0.85)';
        ctx.strokeText(str, x, y);
        ctx.fillStyle = color;
        ctx.fillText(str, x, y);
      };
      const st = stateRef.current;
      const f = flows(st.income, p);
      const t = timeRef.current;
      const cx = TANK.x + TANK.w / 2;
      // pipes, each drawn in the direction its water flows
      const pipe = (pts: Pt[], flow: number, color = WATER) => {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 13;
        ctx.setLineDash([]);
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        if (flow <= 0.05) return;
        const w = 2 + 7 * Math.sqrt(Math.min(1, flow / 140));
        ctx.strokeStyle = withAlpha(color, 0.45);
        ctx.lineWidth = w;
        ctx.stroke();
        // bright ripples moving with the water, faster for bigger flows
        ctx.strokeStyle = withAlpha(color, 0.95);
        ctx.lineWidth = Math.max(1.5, w * 0.55);
        ctx.setLineDash([5, 13]);
        ctx.lineDashOffset = -t * (18 + flow * 1.1);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
      };
      const valve = (x: number, y: number, opening: number, color: string) => {
        ctx.fillStyle = '#0f1028';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const a = -Math.PI / 2 + opening * Math.PI * 0.75;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(a) * 7, y - Math.sin(a) * 7);
        ctx.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
        ctx.stroke();
      };
      const { bank, treasury, foreign } = SIDE_TANKS;
      // return pipes up to the spending manifold
      pipe([[400, 512], [400, 520], [70, 520], [70, 58], [cx - 12, 58]], f.consumption);
      pipe([[bank.x, 468], [110, 468], [110, 58]], f.investment, SAVING_WATER);
      pipe([[treasury.x + treasury.w, 468], [622, 468], [622, 58], [cx + 12, 58]], f.government, TAX_WATER);
      pipe([[foreign.x + foreign.w, 468], [752, 468], [752, 58], [622, 58]], f.exports, IMPORT_WATER);
      // into the tank
      pipe([[cx, 58], [cx, TANK.y + 4]], f.spending);
      // out of the tank and through the valves
      pipe([[cx, TANK.y + TANK.h], [cx, 400]], f.income);
      pipe([[cx, 400], [foreign.x + foreign.w / 2, 400], [foreign.x + foreign.w / 2, foreign.y]], f.imports, IMPORT_WATER);
      pipe([[cx, 400], [cx, 420]], f.income - f.imports);
      pipe([[cx, 420], [treasury.x + 50, 420], [treasury.x + 50, treasury.y]], f.taxes, TAX_WATER);
      pipe([[cx, 420], [bank.x + bank.w / 2, 420], [bank.x + bank.w / 2, bank.y]], f.saving, SAVING_WATER);
      pipe([[cx, 420], [cx, 452]], f.consumption);
      valve(560, 400, p.importRate / 0.3, IMPORT_WATER);
      valve(462, 420, p.taxRate / 0.5, TAX_WATER);
      valve(290, 420, p.savingRate / 0.4, SAVING_WATER);
      valve(622, 250, p.government / 50, TAX_WATER);
      valve(110, 250, p.investment / 40, SAVING_WATER);
      // the national-income tank
      const level = Math.min(1, st.income / Y_MAX);
      const top = TANK.y + TANK.h * (1 - level);
      const grad = ctx.createLinearGradient(0, top, 0, TANK.y + TANK.h);
      grad.addColorStop(0, withAlpha(WATER, 0.75));
      grad.addColorStop(1, 'rgba(14, 116, 144, 0.85)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(TANK.x, TANK.y + TANK.h);
      for (let x = 0; x <= TANK.w; x += 4) ctx.lineTo(TANK.x + x, top + Math.sin(x * 0.12 + t * 3) * 2.2);
      ctx.lineTo(TANK.x + TANK.w, TANK.y + TANK.h);
      ctx.closePath();
      ctx.fill();
      // falling stream from the inlet
      const streamW = 2 + 8 * Math.sqrt(Math.min(1, f.spending / 160));
      ctx.strokeStyle = withAlpha(WATER, 0.7);
      ctx.lineWidth = streamW;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -t * 120;
      ctx.beginPath();
      ctx.moveTo(cx, TANK.y + 4);
      ctx.lineTo(cx, top);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(TANK.x, TANK.y, TANK.w, TANK.h);
      // scale and the level it is heading for
      for (let v = 0; v <= Y_MAX; v += 50) {
        const y = TANK.y + TANK.h * (1 - v / Y_MAX);
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(TANK.x - 6, y);
        ctx.lineTo(TANK.x, y);
        ctx.stroke();
        text(String(v), TANK.x - 9, y, ECON.muted, 9, 'right');
      }
      const target = steadyIncome(p);
      const ty = TANK.y + TANK.h * (1 - Math.min(1, target / Y_MAX));
      ctx.strokeStyle = ECON.equilibrium;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(TANK.x - 4, ty);
      ctx.lineTo(TANK.x + TANK.w + 34, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      text(`settles at ${target.toFixed(0)}`, TANK.x + TANK.w + 38, ty, ECON.equilibrium, 11, 'left');
      text('NATIONAL', cx, TANK.y + 16, ECON.text, 10, 'center', 'middle', true);
      text('INCOME', cx, TANK.y + 30, ECON.text, 10, 'center', 'middle', true);
      text(st.income.toFixed(0), cx, Math.min(TANK.y + TANK.h - 14, Math.max(TANK.y + 52, top + 18)), '#f8fafc', 16, 'center', 'middle', true);
      // sump and side tanks
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(340, 452, 80, 60);
      ctx.fillStyle = withAlpha(WATER, 0.35);
      ctx.fillRect(341, 484 + Math.sin(t * 2) * 1.5, 78, 27);
      text('spending', 380, 466, ECON.muted, 9);
      const sideTank = (tk: (typeof SIDE_TANKS)[keyof typeof SIDE_TANKS], stock: number, net: number) => {
        const fill = Math.max(0, Math.min(1, 0.5 + stock / 120));
        ctx.fillStyle = withAlpha(tk.color, 0.4);
        const h = (tk.h - 2) * fill;
        ctx.fillRect(tk.x + 1, tk.y + tk.h - 1 - h, tk.w - 2, h);
        ctx.strokeStyle = withAlpha(tk.color, 0.8);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tk.x, tk.y, tk.w, tk.h);
        text(tk.label, tk.x + tk.w / 2, tk.y + tk.h + 12, tk.color, 10);
        text(`${net >= 0 ? '+' : '−'}${Math.abs(net).toFixed(1)} a year`, tk.x + tk.w / 2, tk.y + tk.h / 2, ECON.text, 10);
      };
      sideTank(bank, st.bank, f.saving - f.investment);
      sideTank(treasury, st.treasury, f.taxes - f.government);
      sideTank(foreign, st.foreign, f.imports - f.exports);
      // flow labels
      text(`consumption ${f.consumption.toFixed(0)}`, 74, 300, WATER, 10, 'left');
      text(`investment ${f.investment.toFixed(0)}`, 114, 180, SAVING_WATER, 10, 'left');
      text(`government ${f.government.toFixed(0)}`, 618, 180, TAX_WATER, 10, 'right');
      text(`exports ${f.exports.toFixed(0)}`, 748, 300, IMPORT_WATER, 10, 'right');
      text(`taxes ${f.taxes.toFixed(0)}`, 470, 432, TAX_WATER, 10, 'left', 'top');
      text(`saving ${f.saving.toFixed(0)}`, 290, 432, SAVING_WATER, 10, 'center', 'top');
      text(`imports ${f.imports.toFixed(0)}`, 570, 392, IMPORT_WATER, 10, 'left', 'bottom');
      text(`spending ${f.spending.toFixed(0)} pours in`, cx + 12, 76, WATER, 10, 'left');
      text('SPENDING', W / 2 - 150, 44, ECON.muted, 10);
      ctx.restore();
    },
    [p]
  );

  const st = stateRef.current;
  const target = steadyIncome(p);
  const f = flows(st.income, p);
  const set = (patch: Partial<PhillipsParams>) => setP((old) => ({ ...old, ...patch }));
  const gap = target - st.income;

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ aspectRatio: `${W} / ${H}`, maxHeight: 600 }}
          role="img"
          aria-label={`A Phillips machine. National income is ${st.income.toFixed(0)} and heading for ${target.toFixed(0)}, the multiplier ${multiplier(p).toFixed(2)} times injections of ${injections(p).toFixed(0)}. Taxes ${f.taxes.toFixed(0)}, saving ${f.saving.toFixed(0)}, imports ${f.imports.toFixed(0)}, consumption ${f.consumption.toFixed(0)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={st.income.toFixed(0)} label="national income now" tone="cyan" />
          <DemoStat value={target.toFixed(0)} label="where the level settles" tone="amber" />
          <DemoStat value={multiplier(p).toFixed(2)} label="multiplier" />
          <DemoStat value={`${f.taxes - f.government >= 0 ? '+' : '−'}${Math.abs(f.taxes - f.government).toFixed(1)}`} label="budget balance, taxes − spending" alarming={f.taxes - f.government < 0} />
        </div>
        <DemoCallout>
          {Math.abs(gap) > 2
            ? gap > 0
              ? `More water is pouring in than draining out, so the level is rising toward ${target.toFixed(0)}. As income rises, the taxes, saving and imports it feeds rise too, until the leaks match the inflows.`
              : `More is draining out than pouring in, so the level is falling toward ${target.toFixed(0)}. Lower income means smaller leaks, and the fall stops when leaks equal inflows again.`
            : `Steady. Taxes, saving and imports (${(f.taxes + f.saving + f.imports).toFixed(1)}) exactly equal investment, government spending and exports (${injections(p).toFixed(1)}). Income is ${multiplier(p).toFixed(2)} times those injections because each unit of spending comes round again as ${(100 * (1 - 1 / multiplier(p))).toFixed(0)}% of itself.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Tax rate" value={p.taxRate} min={0} max={0.5} step={0.01} displayValue={`${Math.round(p.taxRate * 100)}%`} onValueChange={(v) => set({ taxRate: v })} tone="violet" />
          <LabeledSlider label="Saving rate" value={p.savingRate} min={0.01} max={0.4} step={0.01} displayValue={`${Math.round(p.savingRate * 100)}%`} onValueChange={(v) => set({ savingRate: v })} tone="emerald" />
          <LabeledSlider label="Government spending" value={p.government} min={0} max={50} step={1} onValueChange={(v) => set({ government: v })} tone="violet" />
          <LabeledSlider label="Investment" value={p.investment} min={0} max={40} step={1} onValueChange={(v) => set({ investment: v })} tone="emerald" />
          <LabeledSlider label="Import share" value={p.importRate} min={0} max={0.3} step={0.01} displayValue={`${Math.round(p.importRate * 100)}%`} onValueChange={(v) => set({ importRate: v })} tone="orange" />
          <div className="flex items-end">
            <ActionButton
              onClick={() => {
                setP(PHILLIPS_DEFAULTS);
                stateRef.current = { income: steadyIncome(PHILLIPS_DEFAULTS), treasury: 0, bank: 0, foreign: 0 };
              }}
            >
              Reset the machine
            </ActionButton>
          </div>
        </div>
        <DemoNote>
          Illustrative units of flow per year; one second of animation is one year. Saving and imports are shares of income
          after tax; exports stay at 10. The side tanks show running totals: a treasury that drains is a government borrowing.
          The real machine also modelled the money market and interest rates, which this sketch leaves out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
