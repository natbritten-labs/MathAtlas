'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { MAX_LEVEL, expectedTarget, levelGuesses, poissonShares, type ReasoningModel } from '@/lib/economics/bubbles-and-panics/beauty-contest';
import { LEVEL } from '../shared/colors';
import { P_OPTIONS, marker, numberLine, pLabel } from './numberLine';

/**
 * A ladder of reasoning. Each rung is a level of thinking, its bar on the
 * left showing what share of the crowd stops there, its glowing bead on the
 * number line marking what that level picks, and an arrow showing the
 * average it is responding to. The gold line is the crowd’s actual winning
 * number. Under level-k each rung responds only to the rung above; under
 * cognitive hierarchy it responds to the whole mix above it, so the beads
 * fall more slowly. Beads glide when the settings change.
 */

const HEIGHT = 380;
const MODELS = [
  { value: 'level-k' as const, label: 'Level-k' },
  { value: 'hierarchy' as const, label: 'Cognitive hierarchy' },
];

export function ReasoningLadder() {
  const [model, setModel] = useState<ReasoningModel>('level-k');
  const [tau, setTau] = useState(1.5);
  const [p, setP] = useState(2 / 3);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const guesses = useMemo(() => levelGuesses(model, tau, p, MAX_LEVEL), [model, tau, p]);
  const shares = useMemo(() => poissonShares(tau, MAX_LEVEL), [tau]);
  const target = useMemo(() => expectedTarget(model, tau, p, MAX_LEVEL), [model, tau, p]);
  /** what each level expects the average to be (the thing it multiplies by p) */
  const expects = guesses.map((g) => g / p);
  const shown = useRef<number[] | null>(null);
  const shownTarget = useRef(target);
  const [moving, setMoving] = useState(false);
  useEffect(() => setMoving(true), [guesses, target]);

  useAnimationFrame((dt) => {
    const k = 1 - Math.exp(-dt * 7);
    const cur = shown.current ?? guesses;
    let still = Math.abs(shownTarget.current - target) < 0.02;
    shown.current = cur.map((v, i) => {
      if (Math.abs(v - guesses[i]) > 0.02) still = false;
      return v + (guesses[i] - v) * k;
    });
    shownTarget.current += (target - shownTarget.current) * k;
    if (still) {
      shown.current = guesses;
      shownTarget.current = target;
      setMoving(false);
    }
    redraw();
  }, moving && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const left = Math.min(130, width * 0.28);
      const line = numberLine(ctx, left + 14, width - 18, height - 30);
      const g = shown.current ?? guesses;
      const top = 34;
      const rowH = (line.y - top - 12) / (MAX_LEVEL + 1);
      drawScreenText(ctx, 'share of crowd', 10, 10, { color: ECON.muted, font: TINY });
      drawScreenText(ctx, 'what each level picks', line.x0, 10, { color: ECON.muted, font: TINY });
      const maxShare = Math.max(...shares);
      for (let k = 0; k <= MAX_LEVEL; k++) {
        const y = top + (k + 0.5) * rowH;
        // share bar
        const bw = (shares[k] / maxShare) * (left - 64);
        ctx.fillStyle = LEVEL[k];
        ctx.globalAlpha = 0.55;
        ctx.fillRect(54, y - 5, bw, 10);
        ctx.globalAlpha = 1;
        drawScreenText(ctx, `level ${k}`, 10, y, { color: LEVEL[k], baseline: 'middle', font: TINY });
        drawScreenText(ctx, `${Math.round(shares[k] * 100)}%`, 58 + bw, y, { color: ECON.muted, baseline: 'middle', font: TINY });
        // faint rail
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.beginPath();
        ctx.moveTo(line.x0, y + 0.5);
        ctx.lineTo(line.x1, y + 0.5);
        ctx.stroke();
        const x = line.sx(g[k]);
        if (k > 0) {
          // arrow from the average this level expects to its own pick
          const from = line.sx(model === 'level-k' ? g[k - 1] : g[k] / p);
          ctx.strokeStyle = LEVEL[k];
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(from, y - rowH * (model === 'level-k' ? 1 : 0.35));
          ctx.quadraticCurveTo(from, y, x + 6, y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          if (model === 'hierarchy') {
            ctx.strokeStyle = LEVEL[k];
            ctx.beginPath();
            ctx.moveTo(from, y - 4);
            ctx.lineTo(from, y + 4);
            ctx.stroke();
          }
        } else {
          // level 0 picks anywhere: show its spread
          ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.fillRect(line.x0, y - 3, line.x1 - line.x0, 6);
        }
        ctx.save();
        ctx.shadowColor = LEVEL[k];
        ctx.shadowBlur = 12;
        ctx.fillStyle = LEVEL[k];
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawScreenText(ctx, g[k].toFixed(1), x, y - 9, { color: ECON.text, align: 'center', baseline: 'bottom', font: TINY });
      }
      marker(ctx, line, shownTarget.current, top - 12, ECON.price, `winning number ${shownTarget.current.toFixed(1)}`, 1, [5, 4]);
      drawScreenText(ctx, 'Nash: 0', line.x0, line.y - 14, { color: ECON.muted, align: 'center', font: FONT });
    },
    [guesses, shares, target, model, p]
  );

  const best = guesses.reduce((b, g, k) => (Math.abs(g - target) < Math.abs(guesses[b] - target) ? k : b), 0);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Guesses by reasoning level under the ${model === 'level-k' ? 'level-k' : 'cognitive hierarchy'} model: ${guesses
            .map((g, k) => `level ${k} ${g.toFixed(1)}`)
            .join(', ')}. The crowd's winning number is ${target.toFixed(1)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={target.toFixed(1)} label="winning number in this crowd" tone="amber" />
          <DemoStat value={`level ${best}`} label="the level that wins" />
          <DemoStat value={best === 0 ? '–' : expects[best].toFixed(1)} label="the average that level expects" tone="cyan" />
        </div>
        <DemoCallout>
          {model === 'level-k' ? (
            <>
              Each level assumes everyone else is exactly one step behind, so it multiplies the previous answer by {pLabel(p)}.
              The beads march toward 0 geometrically. But the crowd is a mix, and its winning number, {target.toFixed(1)}, is
              closest to level {best}: one step cleverer than that is one step too clever.
            </>
          ) : (
            <>
              Here each level knows the crowd is a mix of everyone below it. Level 2 responds to an average of levels 0 and 1,
              not to level 1 alone, so it guesses higher than under level-k. The ticks mark the average each level expects.
              Slide the average level up and every bead slides toward 0.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Model</span>
            <OptionGroup options={MODELS} value={model} onValueChange={setModel} aria-label="Model of reasoning" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Target fraction</span>
            <OptionGroup options={P_OPTIONS} value={p} onValueChange={setP} aria-label="Target fraction p" />
          </div>
        </div>
        <LabeledSlider label="Average level of reasoning in the crowd (τ)" value={tau} displayValue={tau.toFixed(1)} min={0.2} max={4} step={0.1} onValueChange={setTau} />
        <DemoNote>
          Shares of each level follow a Poisson distribution with mean τ (cut off at level 6). The winning
          number is {pLabel(p)} of the crowd’s average when each level plays exactly its model guess and level 0 averages 50.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
