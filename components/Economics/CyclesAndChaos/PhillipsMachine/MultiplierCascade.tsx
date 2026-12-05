'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { TINY, panel, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { multiplier, multiplierRounds, respendShare } from '@/lib/economics/cycles-and-chaos/phillips-machine';
import { IMPORT_WATER, SAVING_WATER, TAX_WATER, WATER, withAlpha } from '../shared/colors';

/**
 * The multiplier as a staircase of basins. Ten units of new spending pour
 * into the first basin: that is someone's income. They pay some in tax,
 * save some, spend some abroad, and spend the rest at home, which spills
 * into the next basin as someone else's income, and so on down. The leaks
 * drip into troughs below, coloured by kind. The bars underneath are the
 * rounds, and their running total climbs toward the injection times the
 * multiplier, 1/(1 − share re-spent).
 */

const BASINS = 8;
const INJECTION = 10;
const ROUNDS_SHOWN = 14;

export function MultiplierCascade() {
  const [tax, setTax] = useState(0.2);
  const [saving, setSaving] = useState(0.15);
  const [imports, setImports] = useState(0.1);
  const [playing, setPlaying] = useState(true);
  const progress = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const [, setVersion] = useState(0);
  const shares = { taxRate: tax, savingRate: saving, importRate: imports };
  const r = respendShare(shares);
  const k = multiplier(shares);
  const rounds = multiplierRounds(INJECTION, shares, ROUNDS_SHOWN);

  useAnimationFrame((dt) => {
    const before = Math.floor(progress.current);
    progress.current = Math.min(ROUNDS_SHOWN, progress.current + dt * 1.1);
    if (Math.floor(progress.current) !== before) setVersion((x) => x + 1);
    if (progress.current >= ROUNDS_SHOWN) setPlaying(false);
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const pr = progress.current;
      const sceneH = Math.round(height * 0.56);
      const t = performance.now() / 1000;
      // basins on a staircase
      const left = 20;
      const step = (width - 40) / BASINS;
      const bw = Math.min(70, step * 0.72);
      const bh = 34;
      const y0 = 30;
      const dy = (sceneH - 110) / (BASINS - 1);
      const trough = sceneH - 26;
      const leak = [
        { share: tax, color: TAX_WATER },
        { share: (1 - tax) * saving, color: SAVING_WATER },
        { share: (1 - tax) * imports, color: IMPORT_WATER },
      ];
      for (let i = 0; i < BASINS; i++) {
        const x = left + i * step;
        const y = y0 + i * dy;
        const amount = rounds[i];
        const fill = Math.max(0, Math.min(1, pr - i));
        // basin
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 6, y + bh);
        ctx.lineTo(x + bw - 6, y + bh);
        ctx.lineTo(x + bw, y);
        ctx.stroke();
        const h = (amount / INJECTION) * (bh - 4) * fill;
        ctx.fillStyle = withAlpha(WATER, 0.7);
        ctx.fillRect(x + 6, y + bh - h, bw - 12, h);
        drawScreenText(ctx, amount.toFixed(amount < 1 ? 2 : 1), x + bw / 2, y - 12, { color: fill > 0 ? ECON.text : ECON.muted, align: 'center', font: TINY });
        // spill into the next basin
        const active = pr > i + 0.3 && pr < i + 1.6;
        if (i < BASINS - 1 && fill > 0.3) {
          ctx.strokeStyle = withAlpha(WATER, active ? 0.9 : 0.35);
          ctx.lineWidth = 1 + 5 * r * (amount / INJECTION);
          ctx.setLineDash([6, 5]);
          ctx.lineDashOffset = -t * 60;
          ctx.beginPath();
          ctx.moveTo(x + bw, y + 4);
          ctx.quadraticCurveTo(x + bw + (step - bw) * 0.6, y + 2, left + (i + 1) * step + 4, y + dy + 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;
        }
        // leaks drip from the base to the troughs
        if (fill > 0.3) {
          let lx = x + bw * 0.3;
          for (const l of leak) {
            if (l.share <= 0.001) continue;
            ctx.strokeStyle = withAlpha(l.color, active ? 0.85 : 0.25);
            ctx.lineWidth = Math.max(0.8, 3 * l.share * (amount / INJECTION) * 3);
            ctx.setLineDash([2, 7]);
            ctx.lineDashOffset = -t * 50;
            ctx.beginPath();
            ctx.moveTo(lx, y + bh);
            ctx.lineTo(lx, trough);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.lineDashOffset = 0;
            lx += bw * 0.2;
          }
        }
        drawScreenText(ctx, `round ${i + 1}`, x + bw / 2, y + bh + 3, { color: ECON.muted, align: 'center', font: TINY });
      }
      // troughs show the cumulative leaks
      const leaked = rounds.slice(0, Math.floor(pr)).reduce((a, v) => a + v, 0) + (rounds[Math.floor(pr)] ?? 0) * (pr % 1);
      let tx = left;
      const tw = width - 40;
      const total = 1 - r;
      // every kind of leak fills in proportion: in the end the whole injection has leaked away
      const filled = Math.min(1, leaked / (INJECTION * k));
      for (const [i, l] of leak.entries()) {
        const w = total > 0 ? (l.share / total) * tw : 0;
        ctx.fillStyle = withAlpha(l.color, 0.18);
        ctx.fillRect(tx, trough, w - 3, 16);
        ctx.fillStyle = withAlpha(l.color, 0.75);
        ctx.fillRect(tx, trough + 16 - 16 * filled, w - 3, 16 * filled);
        const label = ['taxes', 'saving', 'imports'][i];
        if (w > 50) drawScreenText(ctx, `${label} ${(leaked * l.share).toFixed(1)}`, tx + 4, trough + 3, { color: '#f8fafc', font: TINY });
        tx += w;
      }
      // rounds as bars with the running total
      const box: Box = { x: 8, y: sceneH + 6, w: width - 16, h: height - sceneH - 14 };
      const b = panel(ctx, box, 'Income created, round by round, and the running total', { padLeft: 34, padBottom: 14 });
      const yMax = Math.max(INJECTION * k, INJECTION) * 1.1;
      const my = (v: number) => b.y + b.h - (v / yMax) * b.h;
      const colW = b.w / ROUNDS_SHOWN;
      let sum = 0;
      ctx.beginPath();
      for (let i = 0; i < ROUNDS_SHOWN; i++) {
        const grow = Math.max(0, Math.min(1, pr - i));
        if (grow <= 0) break;
        const v = rounds[i] * grow;
        const x = b.x + i * colW;
        ctx.fillStyle = withAlpha(WATER, 0.75);
        ctx.fillRect(x + colW * 0.2, my(v), colW * 0.6, b.y + b.h - my(v));
        sum += v;
        if (i) ctx.lineTo(x + colW / 2, my(sum));
        else ctx.moveTo(x + colW / 2, my(sum));
      }
      ctx.strokeStyle = ECON.equilibrium;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = withAlpha('#fde68a', 0.6);
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(b.x, my(INJECTION * k));
      ctx.lineTo(b.x + b.w, my(INJECTION * k));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `limit ${(INJECTION * k).toFixed(1)} = ${INJECTION} × ${k.toFixed(2)}`, b.x + b.w - 2, my(INJECTION * k) - 3, { color: ECON.equilibrium, align: 'right', baseline: 'bottom', font: TINY });
      for (const v of [0, INJECTION]) drawScreenText(ctx, String(v), b.x - 4, my(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
    },
    [tax, saving, imports]
  );

  const n = Math.floor(progress.current);
  const sumSoFar = rounds.slice(0, n).reduce((a, v) => a + v, 0);
  const restart = () => {
    progress.current = 0;
    setPlaying(true);
  };

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[460px] w-full"
          role="img"
          aria-label={`Ten units of new spending cascade through rounds of re-spending, ${(r * 100).toFixed(0)}% passed on each round. After ${n} rounds income has risen by ${sumSoFar.toFixed(1)}, approaching ${(INJECTION * k).toFixed(1)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(r * 100).toFixed(0)}%`} label="of each unit re-spent at home" tone="cyan" />
          <DemoStat value={k.toFixed(2)} label="multiplier, 1 ÷ (1 − share re-spent)" tone="amber" />
          <DemoStat value={sumSoFar.toFixed(1)} label={`income created after ${n} rounds`} />
        </div>
        <DemoCallout>
          Each round is {(r * 100).toFixed(0)}% of the one before, so the rounds shrink geometrically and their sum is finite:
          10 × (1 + {r.toFixed(2)} + {r.toFixed(2)}² + …) = {(INJECTION * k).toFixed(1)}. Open any leak wider and the cascade
          dies out sooner.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Tax rate" value={tax} min={0} max={0.5} step={0.01} displayValue={`${Math.round(tax * 100)}%`} onValueChange={(v) => { setTax(v); restart(); }} tone="violet" />
          <LabeledSlider label="Saving rate" value={saving} min={0.01} max={0.4} step={0.01} displayValue={`${Math.round(saving * 100)}%`} onValueChange={(v) => { setSaving(v); restart(); }} tone="emerald" />
          <LabeledSlider label="Import share" value={imports} min={0} max={0.3} step={0.01} displayValue={`${Math.round(imports * 100)}%`} onValueChange={(v) => { setImports(v); restart(); }} tone="orange" />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={(p) => {
            if (p && progress.current >= ROUNDS_SHOWN) progress.current = 0;
            setPlaying(p);
          }}
          onReset={restart}
          resetLabel="Pour again"
        />
        <DemoNote>
          Saving and imports are shares of income after tax, as in the machine above. Real multipliers are smaller and slower
          than this arithmetic suggests: prices, interest rates and expectations also respond.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
