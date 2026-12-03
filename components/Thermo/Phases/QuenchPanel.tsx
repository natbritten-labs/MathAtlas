'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, plusMinus } from '@/components/QFT/Vacuum/plot';
import { MIX_SPINODAL, MIX_STEP, type Mixture, addSeed, createMixture, domainSize, fitLine, plusFraction, seedRadius, stepMixture } from '@/lib/thermo/nucleation';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { useRedraw } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { PHASE, heading } from './shared';

/** A mixture quenched into the two-phase region: shallow, it waits for a nucleus; deep, it comes apart at once. */

const SIZE = 128;
const PRESETS = [
  { value: 'deep', label: 'Deep: half and half', mean: 0, noise: 0 },
  { value: 'lean', label: 'Deep: one part in three', mean: -0.34, noise: 0 },
  { value: 'shallow', label: 'Shallow: wait for luck', mean: -0.65, noise: 0.03 },
  { value: 'edge', label: 'Very shallow: seed it yourself', mean: -0.85, noise: 0 },
] as const;
type Preset = (typeof PRESETS)[number]['value'];
const MAX_T = 4000;
/** Sizes measured at times a fixed ratio apart. */
const RATIO = 1.12;

interface State {
  m: Mixture;
  next: number;
  history: [number, number][];
  /** Liquid fraction against time, and when it is next wanted. */
  grown: [number, number][];
  look: number;
}
function make(mean: number, noise: number, seed: number): State {
  return { m: createMixture(SIZE, mean, noise, seed), next: 2, history: [], grown: [], look: 0 };
}

const LIQUID = [34, 211, 238];
const VAPOUR = [58, 46, 30];

export function QuenchPanel() {
  const [preset, setPreset] = useState<Preset | null>('deep');
  const [mean, setMean] = useState(0);
  const [noise, setNoise] = useState(0);
  const [radius, setRadius] = useState(4);
  const [running, setRunning] = useState(true);
  const [dry, setDry] = useState(false);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(7);
  const state = useRef<State | null>(null);
  state.current ??= make(0, 0, seed.current);
  const s = state.current;
  s.m.noise = noise;

  const measure = () => {
    if (s.m.t >= s.look) {
      s.look = s.m.t + 8;
      s.grown.push([s.m.t, 100 * plusFraction(s.m)]);
    }
    if (s.m.t < s.next) return;
    s.next = s.m.t * RATIO;
    const L = domainSize(s.m);
    if (Number.isFinite(L)) s.history.push([s.m.t, L]);
  };
  const advance = (budget: number) => {
    const deadline = performance.now() + budget;
    do {
      stepMixture(s.m, 5);
      measure();
    } while (performance.now() < deadline);
    redraw();
  };
  useAnimationLoop(() => {
    if (s.m.t >= MAX_T) {
      setRunning(false);
      return;
    }
    // Slow at first, when things happen fast, then as quick as the machine allows.
    advance(s.m.t < 30 ? 1 : 9);
  }, running && visible);

  const rebuild = (over: { mean?: number; noise?: number } = {}, name: Preset | null = null) => {
    seed.current++;
    const a = over.mean ?? mean;
    const b = over.noise ?? noise;
    state.current = make(a, b, seed.current);
    setMean(a);
    setNoise(b);
    setPreset(name);
    setDry(false);
    setRunning(true);
    redraw();
  };

  const tile = useRef<HTMLCanvasElement | null>(null);
  const layout = (w: number, h: number) => {
    const side = Math.min(w - 12, h - 12);
    return { side, x: (w - side) / 2, y: (h - side) / 2 };
  };
  const fieldRef = useCanvas(
    (ctx, w, h) => {
      tile.current ??= document.createElement('canvas');
      const canvas = tile.current;
      canvas.width = SIZE;
      canvas.height = SIZE;
      const tctx = canvas.getContext('2d');
      if (!tctx) return;
      const image = tctx.createImageData(SIZE, SIZE);
      for (let i = 0; i < SIZE * SIZE; i++) {
        const u = Math.max(0, Math.min(1, (s.m.c[i] + 1) / 2));
        for (let k = 0; k < 3; k++) image.data[4 * i + k] = VAPOUR[k] + (LIQUID[k] - VAPOUR[k]) * u;
        image.data[4 * i + 3] = 255;
      }
      tctx.putImageData(image, 0, 0);
      const { side, x, y } = layout(w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(canvas, x, y, side, side);
      if (dry) label(ctx, 'not enough liquid left in the mixture for that seed', w / 2, y + 16, INK.text, 'center');
      else if (mean < -MIX_SPINODAL && s.m.t < 60) label(ctx, 'tap to plant a seed', w / 2, y + 16, INK.text, 'center');
    },
    [tick, mean, dry],
  );
  const plant = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = fieldRef.current;
    if (!el) return;
    const [px, py] = pointerPos(e);
    const { side, x, y } = layout(el.clientWidth, el.clientHeight);
    if (px < x || py < y || px > x + side || py > y + side) return;
    setDry(!addSeed(s.m, ((px - x) / side) * SIZE, ((py - y) / side) * SIZE, radius));
    redraw();
  };

  // The slope is taken over the later times, once there are domains to speak of.
  const late = s.history.filter(([t, L]) => t >= 60 && L < SIZE / 3).map(([t, L]): [number, number] => [Math.log(t), Math.log(L)]);
  const line = late.length >= 6 ? fitLine(late) : null;
  const critical = seedRadius(mean);
  const L = domainSize(s.m);
  const inside = Math.abs(mean) < MIX_SPINODAL;
  const chartRef = useCanvas(
    (ctx, w, h) => {
      if (!inside) {
        const span = Math.max(400, s.m.t);
        const top = Math.max(5, Math.ceil(60 * (1 + mean)));
        const plot = makePlot(w, h, [0, span], [0, top], { left: 50, right: 14, top: 26, bottom: 38 });
        drawAxes(ctx, plot, niceTicks(0, span, 4), niceTicks(0, top, 4), { xLabel: 'time since the quench', yLabel: 'area that is liquid (%)' });
        heading(ctx, plot, 'waiting, and then growing');
        drawCurve(ctx, plot, [[0, 50 * (1 + mean)], [span, 50 * (1 + mean)]], INK.exact, 2, [6, 4]);
        drawCurve(ctx, plot, s.grown, INK.measured, 2.5);
        return;
      }
      const plot = makePlot(w, h, [0.3, 3.7], [0.3, 2], { left: 50, right: 14, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3], [0.5, 1, 1.5, 2], { xLabel: 'time since the quench', yLabel: 'size of the domains', fmtX: power, fmtY: (v) => fixed(10 ** v, v < 1 ? 1 : 0) });
      heading(ctx, plot, 'logarithmic both ways: slope is the exponent');
      const end = s.history[s.history.length - 1];
      const base = line ? line.intercept / Math.LN10 + (line.slope - 1 / 3) * 2.7 : end ? Math.log10(end[1]) - Math.log10(end[0]) / 3 : 0.2;
      drawCurve(ctx, plot, [[0.3, base + 0.1], [3.7, base + 3.7 / 3]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, s.history.map(([t, L]) => [Math.log10(t), Math.log10(L)]), INK.measured, 2.5);
      label(ctx, 'slope ⅓', plot.left + plot.width - 10, plot.top + plot.height - 14, INK.exact, 'right');
    },
    [tick, inside, mean],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={fieldRef} className="h-[340px] w-full cursor-pointer sm:h-[380px]" role="img" aria-label="A mixture separating into two phases. Tap to plant a seed of the liquid." onPointerDown={plant} />
        <canvas ref={chartRef} className="h-[260px] w-full sm:h-[380px]" role="img" aria-label={inside ? 'Size of the domains against time, on logarithmic scales, with a line of slope one third.' : 'Percentage of the area that is liquid against time.'} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={PRESETS.map((q) => ({ value: q.value, label: q.label }))}
            value={preset ?? ''}
            onValueChange={(v) => {
              const q = PRESETS.find((k) => k.value === v);
              if (q) rebuild({ mean: q.mean, noise: q.noise }, q.value);
            }}
            aria-label="How deep to quench"
          />
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(4)} onReset={() => rebuild({}, preset)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Mixture: −1 all vapour, +1 all liquid" value={mean} displayValue={fixed(mean, 2)} min={-0.9} max={0} step={0.01} onValueChange={(v) => rebuild({ mean: v })} tone="cyan" />
          <LabeledSlider label="Random currents (warmth)" value={noise} displayValue={fixed(noise, 3)} min={0} max={0.05} step={0.005} onValueChange={(v) => rebuild({ noise: v })} tone="rose" />
          <LabeledSlider label="Radius of a seed you plant" value={radius} displayValue={fixed(radius, 1)} min={1} max={10} step={0.5} onValueChange={setRadius} tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(s.m.t, 0)} label={s.m.t >= MAX_T ? 'time since the quench (finished)' : 'time since the quench'} />
          <DemoStat value={`${fixed(100 * plusFraction(s.m), 1)}%`} label={`of the area is liquid; ${fixed(50 * (1 + mean), 0)}% in the end, if sharp and flat-edged`} tone="cyan" />
          <DemoStat value={Number.isFinite(critical) ? fixed(critical, 1) : 'no barrier'} label="critical radius of a seed, about" tone="teal" />
          <DemoStat value={!inside ? '—' : line ? plusMinus(line.slope, line.error, 3) : Number.isFinite(L) ? 'wait…' : '—'} label={inside ? 'exponent of growth so far; theory 1/3 = 0.333 at late times' : 'no exponent: single drops, not a tangle'} />
        </div>
        <DemoCallout>
          {inside
            ? 'Inside the spinodal there is no hill to climb. Every ripple of the right length grows, everywhere at once, into a tangle of both phases. After that the tangle only coarsens: large pieces eat small ones, more and more slowly, as the cube root of time.'
            : noise > 0
              ? 'Uniform is not the best state, but it is the best of its neighbourhood. The warmth throws up small drops that dissolve again, until one is past the critical radius. Run it again: the wait is different each time.'
              : `With no warmth to throw up drops it will sit like this for ever. Tap to plant a seed: bigger than about ${Number.isFinite(critical) ? fixed(critical, 1) : '—'} it grows, smaller it dissolves. Clouds do this with dust.`}
        </DemoCallout>
        <Legend>
          <Key colour={PHASE.liquid}>liquid-like phase</Key>
          <Key colour="rgb(58, 46, 30)">vapour-like phase</Key>
          <Key colour={INK.measured}>{inside ? 'area ÷ length of boundary' : 'area that is liquid'}</Key>
          <Key colour={INK.exact} dashed>
            {inside ? 'slope one third' : 'share of liquid when all is settled'}
          </Key>
        </Legend>
        <DemoNote>
          Cahn and Hilliard’s equation on a {SIZE} × {SIZE} grid with joined edges, stepped by {MIX_STEP} (explicit differences, which keep the total to rounding); the width of a boundary is the unit of length. Material moves
          only by diffusion, as in an alloy: in a real liquid, flow makes it faster. The spinodal is at ±{fixed(MIX_SPINODAL, 3)}. Random currents carry material without making any. The error is that of the straight-line fit to one run; small domains and lean mixtures are
          not yet in the late stage, and their exponents come out low.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
