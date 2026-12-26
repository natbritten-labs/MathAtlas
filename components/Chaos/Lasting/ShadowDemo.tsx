'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { GROW, SHADOW_BOUND, shadowRun } from '@/lib/chaos/measure';
import { makeRng } from '@/lib/mechanics/numerics';
import { BOLD, Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, Stage, tens } from '../shared/kit';

const STEPS = 40;
/** A computed path is wrong at every step, and still a true path runs beside it. */
export function ShadowDemo() {
  const [size, setSize] = useState(1.6);
  const [step, setStep] = useState(6);
  const [seed, setSeed] = useState(2);
  const [close, setClose] = useState(true);
  const error = 10 ** -size;
  const run = useMemo(() => shadowRun([0.31, 0.42], error, STEPS, makeRng(seed).uniform), [error, seed]);
  const worst = Math.max(...run.near);
  const [cx, cy] = run.noisy[step];
  // In the close-up, everything is measured from the computed point.
  const reach = 2.4 * error;
  const from = Math.max(0, step - 7);
  return (
    <DemoFrame>
      <Pair>
        <Panel title={close ? `Close to the computed point, step ${step}` : 'The whole square, eight steps'}>
          <Stage
            label="Computed point, the true orbit that shadows it, and the true orbit with the same start"
            height={(w) => clamp(w * 0.9, 270, 390)}
            draw={(ctx, w, h) => {
              if (close) {
                const s = Math.min(w, h) / 2 / reach;
                const wrap = (v: number) => v - Math.round(v);
                const P = (p: readonly [number, number]): [number, number] => [w / 2 + wrap(p[0] - cx) * s, h / 2 - wrap(p[1] - cy) * s];
                ctx.strokeStyle = INK.limit;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, SHADOW_BOUND * error * s, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.setLineDash([]);
                disc(ctx, w / 2, h / 2, 6, INK.crowd);
                disc(ctx, ...P(run.shadow[step]), 6, INK.calm);
                const q = P(run.same[step]);
                if (Math.abs(q[0] - w / 2) < w / 2 && Math.abs(q[1] - h / 2) < h / 2) disc(ctx, ...q, 5, INK.one);
                else label(ctx, 'same start: out of the picture', w / 2, h - 14, INK.one, 'center', BOLD);
                line(ctx, w / 2, h / 2, ...P(run.shadow[step]), INK.calm, 1.2);
                return;
              }
              const s = Math.min(w, h) - 30;
              const left = (w - s) / 2;
              ctx.strokeStyle = INK.axis;
              ctx.strokeRect(left, 15, s, s);
              const P = (p: readonly [number, number]): [number, number] => [left + p[0] * s, 15 + (1 - p[1]) * s];
              for (let k = from; k <= step; k++) {
                ctx.globalAlpha = k === step ? 1 : 0.55;
                disc(ctx, ...P(run.same[k]), 5, INK.one);
                disc(ctx, ...P(run.noisy[k]), 7, INK.crowd);
                disc(ctx, ...P(run.shadow[k]), 3.6, INK.calm);
                ctx.globalAlpha = 1;
                label(ctx, String(k), P(run.noisy[k])[0] + 10, P(run.noisy[k])[1] - 9, INK.dim, 'left');
              }
            }}
          />
        </Panel>
        <Panel title="Distance from the computed path">
          <Stage
            label="Distance of the two true orbits from the computed one, on a logarithmic scale"
            height={(w) => clamp(w * 0.9, 250, 390)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, STEPS], y: [error / 30, 3], logY: true, xTicks: [0, 10, 20, 30, 40], yTicks: [1e-8, 1e-6, 1e-4, 1e-2, 1].filter((v) => v > error / 30), yText: tens, xName: 'step', yName: 'distance', left: 44 });
              c.level(SHADOW_BOUND * error, INK.limit);
              c.curve(run.far.map((v, i) => [i, Math.max(1e-12, v)]), INK.one, 2.2);
              c.curve(run.near.map((v, i) => [i, Math.max(1e-12, v)]), INK.calm, 2.2);
              c.upright(step, INK.theory, [3, 4]);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd} dot>computed, with an error at every step</Key>
          <Key colour={INK.one} dot>true orbit with the same start</Key>
          <Key colour={INK.calm} dot>true orbit with a slightly different start</Key>
          <Key colour={INK.limit} dashed>the shadow can never be farther than this</Key>
        </Legend>
        <LabeledSlider label="Step" value={step} min={0} max={STEPS} onValueChange={setStep} />
        <LabeledSlider label="Error made at each step" value={size} min={1.4} max={6} step={0.2} displayValue={fmt(error, Math.ceil(size) + 1)} onValueChange={setSize} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={close} onPressedChange={setClose}>Close-up</ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Other errors</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(worst / error, 2)} errors`} label="farthest the shadow ever was" />
          <DemoStat value={fmt(run.far[step], 3)} label="distance of the orbit with the same start" />
        </div>
        <Callout>
          {step === 0
            ? 'At the start, computed point and purple orbit coincide. The teal orbit begins a hair’s breadth away. Move on.'
            : Math.max(...run.far.slice(0, step + 1)) > 0.1
              ? `By step ${step} the computed path is no longer anywhere near the orbit that it was meant to follow. But the teal orbit, which obeys the rule exactly, has been beside it all the time, never more than ${fmt(worst / error, 2)} single errors away. The computer has found a true orbit, only not the one you asked for.`
              : 'The purple orbit is slipping away from the computed path, by a factor of about 2.6 at each step. The teal one is not.'}
        </Callout>
        <DemoNote>The cat map (x, y) → (2x + y, x + y) on a square that wraps round. Each step stretches by {fmt(GROW, 3)}. For this map the bound is √3 times the largest single error, whatever the errors are.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
