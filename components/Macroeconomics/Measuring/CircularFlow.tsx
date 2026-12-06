'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { Playback } from '@/components/EmergentEconomies/shared/Playback';
import { useOnScreen } from '@/components/EmergentEconomies/shared/sim';
import { flowEquilibrium, flowRound, type FlowSettings } from '@/lib/macroeconomics/accounts';
import { BOLD_FONT, SMALL_FONT, TINY_FONT, clearChart, fmt } from '../shared/chart';

/**
 * The circular flow. Households earn income from firms and spend most of it
 * back on firms' output; the rest leaks out as saving, taxes and imports.
 * Firms also receive injections: investment, government purchases and
 * exports. Each round, this round's spending becomes next round's income,
 * so income keeps changing until leakages exactly match injections. Dots
 * travel along each flow at a rate proportional to its size.
 */

const HEIGHT = 340;
const HISTORY = 30;
const LEAK = '#fb7185';
const INJECT = '#34d399';

type Node = 'households' | 'firms' | 'government' | 'banks' | 'world';

export function CircularFlow() {
  const [saving, setSaving] = useState(0.1);
  const [tax, setTax] = useState(0.25);
  const [imports, setImports] = useState(0.15);
  const [investment, setInvestment] = useState(18);
  const [government, setGovernment] = useState(22);
  const [exports, setExports] = useState(14);
  const [playing, setPlaying] = useState(false);
  const [history, setHistory] = useState<number[]>([100]);
  const phaseRef = useRef(0);
  const tickRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);

  const settings: FlowSettings = { saving, tax, imports, investment, government, exports };
  const income = history[history.length - 1];
  const round = flowRound(income, settings);
  const target = flowEquilibrium(settings);

  function step() {
    setHistory((h) => [...h, flowRound(h[h.length - 1], settings).spending].slice(-HISTORY));
  }

  useAnimationFrame((dt) => {
    phaseRef.current = (phaseRef.current + dt * 0.5) % 1;
    tickRef.current += dt;
    if (tickRef.current > 0.9) {
      tickRef.current = 0;
      step();
    }
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      clearChart(ctx, width, height);
      const narrow = width < 520;
      const flowW = narrow ? width : width * 0.66;
      const pos: Record<Node, [number, number]> = {
        households: [flowW * 0.18, height * 0.48],
        firms: [flowW * 0.82, height * 0.48],
        government: [flowW * 0.5, height * 0.13],
        banks: [flowW * 0.5, height * 0.48],
        world: [flowW * 0.5, height * 0.84],
      };
      const scale = 0.14;
      const arrow = (from: Node, to: Node, value: number, color: string, label: string, bend: number) => {
        const [x0, y0] = pos[from];
        const [x1, y1] = pos[to];
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2 + bend;
        const w = Math.max(1, Math.min(18, value * scale));
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.stroke();
        ctx.globalAlpha = 1;
        // dots, more of them for bigger flows
        const n = Math.max(1, Math.min(9, Math.round(value / 10)));
        for (let k = 0; k < n; k++) {
          const t = (phaseRef.current + k / n) % 1;
          const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
          const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const lx = 0.25 * x0 + 0.5 * mx + 0.25 * x1;
        // Keep the big arcs' labels off the band and its moving dots.
        const ly = 0.25 * y0 + 0.5 * my + 0.25 * y1 + (Math.abs(bend) > 50 ? Math.sign(bend) * (w / 2 + 9) : 0);
        const text = `${label} ${fmt(value, 0)}`;
        ctx.font = TINY_FONT;
        const tw = ctx.measureText(text).width + 6;
        ctx.fillStyle = ECON.background;
        ctx.fillRect(lx - tw / 2, ly - 7, tw, 14);
        drawScreenText(ctx, text, lx, ly, { color, align: 'center', baseline: 'middle', font: TINY_FONT });
      };
      arrow('households', 'firms', round.consumption, ECON.demand, 'consumption', -95);
      arrow('firms', 'households', income, ECON.output, 'income', 95);
      arrow('households', 'banks', round.saving, LEAK, 'saving', -12);
      arrow('households', 'government', round.taxes, LEAK, 'taxes', 10);
      arrow('households', 'world', round.imports, LEAK, 'imports', -10);
      arrow('banks', 'firms', investment, INJECT, 'investment', -12);
      arrow('government', 'firms', government, INJECT, 'government', 10);
      arrow('world', 'firms', exports, INJECT, 'exports', -10);
      const label: Record<Node, string> = {
        households: 'Households',
        firms: 'Firms',
        government: 'Government',
        banks: 'Banks',
        world: 'Rest of world',
      };
      for (const node of Object.keys(pos) as Node[]) {
        const [x, y] = pos[node];
        ctx.font = BOLD_FONT;
        const w = ctx.measureText(label[node]).width + 14;
        ctx.fillStyle = '#141432';
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - 12, w, 24, 6);
        ctx.fill();
        ctx.stroke();
        drawScreenText(ctx, label[node], x, y, { color: ECON.text, align: 'center', baseline: 'middle', font: BOLD_FONT });
      }

      // income over the rounds
      if (!narrow) {
        const x0 = flowW + 16;
        const x1 = width - 12;
        const top = 30;
        const bottom = height - 30;
        const hi = Math.max(target, ...history) * 1.15;
        const sy = (v: number) => bottom - (v / hi) * (bottom - top);
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, top);
        ctx.lineTo(x0, bottom);
        ctx.lineTo(x1, bottom);
        ctx.stroke();
        if (Number.isFinite(target)) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = ECON.counterfactual;
          ctx.beginPath();
          ctx.moveTo(x0, sy(target));
          ctx.lineTo(x1, sy(target));
          ctx.stroke();
          ctx.setLineDash([]);
          drawScreenText(ctx, `settles at ${fmt(target, 0)}`, x1, sy(target) - 3, { color: ECON.counterfactual, align: 'right', baseline: 'bottom', font: TINY_FONT });
        }
        ctx.strokeStyle = ECON.output;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        history.forEach((v, i) => {
          const x = x0 + ((x1 - x0) * i) / (HISTORY - 1);
          if (i) ctx.lineTo(x, sy(v));
          else ctx.moveTo(x, sy(v));
        });
        ctx.stroke();
        const last = history[history.length - 1];
        ctx.fillStyle = ECON.output;
        ctx.beginPath();
        ctx.arc(x0 + ((x1 - x0) * (history.length - 1)) / (HISTORY - 1), sy(last), 3, 0, Math.PI * 2);
        ctx.fill();
        drawScreenText(ctx, 'Income, round by round', x0, 12, { color: ECON.text, font: SMALL_FONT });
      }
    },
    [saving, tax, imports, investment, government, exports, history]
  );

  const gap = round.injections - round.leakages;

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Circular flow: income ${fmt(income, 0)}, leakages ${fmt(round.leakages, 0)}, injections ${fmt(round.injections, 0)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(income, 1)} label={`income this round (round ${history.length})`} tone="teal" />
          <DemoStat value={fmt(round.leakages, 1)} label="leakages: saving + taxes + imports" tone="rose" />
          <DemoStat value={fmt(round.injections, 1)} label="injections: investment + government + exports" tone="emerald" />
          <DemoStat value={Number.isFinite(target) ? fmt(target, 1) : '∞'} label="income where they balance" tone="amber" />
        </div>
        <DemoCallout>
          {Math.abs(gap) < 0.05 ? (
            <>
              Leakages equal injections, so spending on firms’ output equals the income it pays out: the flow is steady at{' '}
              {fmt(income, 1)}. Every dollar spent is someone’s income, which is why GDP measured by spending and by income agree.
            </>
          ) : gap > 0 ? (
            <>
              Injections ({fmt(round.injections, 1)}) exceed leakages ({fmt(round.leakages, 1)}), so firms take in more than
              they paid out and next round’s income rises. Press Play or Step to watch it climb toward {fmt(target, 0)}.
            </>
          ) : (
            <>
              More is leaking out ({fmt(round.leakages, 1)}) than is being injected ({fmt(round.injections, 1)}), so next round’s
              income falls. It keeps falling until leakages shrink to match: around {fmt(target, 0)}.
            </>
          )}
        </DemoCallout>
        <Playback playing={playing} onPlayingChange={setPlaying} onStep={step} onReset={() => setHistory([100])} stepLabel="Next round" resetLabel="Start at 100" />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Saving rate" value={saving} displayValue={`${fmt(saving * 100, 0)}%`} min={0} max={0.5} step={0.01} onValueChange={setSaving} tone="rose" />
          <LabeledSlider label="Tax rate" value={tax} displayValue={`${fmt(tax * 100, 0)}%`} min={0} max={0.6} step={0.01} onValueChange={setTax} tone="rose" />
          <LabeledSlider label="Import share" value={imports} displayValue={`${fmt(imports * 100, 0)}%`} min={0} max={0.5} step={0.01} onValueChange={setImports} tone="rose" />
          <LabeledSlider label="Investment" value={investment} min={0} max={60} step={1} onValueChange={setInvestment} tone="emerald" />
          <LabeledSlider label="Government purchases" value={government} min={0} max={60} step={1} onValueChange={setGovernment} tone="emerald" />
          <LabeledSlider label="Exports" value={exports} min={0} max={60} step={1} onValueChange={setExports} tone="emerald" />
        </div>
        <DemoNote>
          Dollars per round in an illustrative economy. Income settles where saving + taxes + imports = investment + government
          purchases + exports, the identity behind GDP = C + I + G + (X − M). For how the rounds die away and what happens when
          investment responds to them, see the multiplier–accelerator in Cycles and Chaos.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
