'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { averages, evolve, expand, levels, makeLine, normalise, packet, zeroWave } from '@/lib/quantum-mechanics/line';
import { naturalLength } from '@/lib/quantum-mechanics/oscillator';
import { HBAR, HBAR_M, PLANCK } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, PhaseKey, PlayButtons, curve, disc, drawAxes, drawCurve, drawPhaseArea, fmt, label, makePlot, percent, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** A packet let go from the side of a bowl, beside a ball let go from the same place. */

const QUANTUM = 0.2;
const L = naturalLength(QUANTUM);
const PERIOD = PLANCK / QUANTUM;
const DEPTH = 9;
const A = 1 / Math.sqrt(2 * DEPTH);
type Bowl = 'parabola' | 'bond';
const FORM: Record<Bowl, (q: number) => number> = {
  parabola: (q) => QUANTUM * 0.5 * q * q,
  bond: (q) => QUANTUM * DEPTH * (1 - Math.exp(-A * q)) ** 2,
};
const RANGE: Record<Bowl, [number, number]> = { parabola: [-8, 8], bond: [-5, 13] };
const cache: Partial<Record<Bowl, ReturnType<typeof build>>> = {};
function build(b: Bowl) {
  const grid = makeLine(RANGE[b][0] * L, RANGE[b][1] * L, 700, (x) => FORM[b](x / L));
  return { grid, states: levels(grid, 32) };
}

export function SwingDemo() {
  const palette = usePalette();
  const [bowl, setBowl] = useState<Bowl>('parabola');
  const [start, setStart] = useState(3);
  const [width, setWidth] = useState(1);
  const [running, setRunning] = useState(true);
  const t = useRef(0);
  const ball = useRef({ x: -start * L, v: 0 });
  const box = useRef<HTMLDivElement>(null);
  const [now, redraw] = useRedraw();
  const { grid, states } = (cache[bowl] ??= build(bowl));
  const wave = useRef(zeroWave(grid.x.length));

  const { amps, held } = useMemo(() => {
    const w = normalise(packet(grid, -start * L, (width * L) / Math.SQRT2, 0), grid.h);
    const c = expand(states, w, grid.h);
    let s = 0;
    for (let i = 0; i < c.re.length; i++) s += c.re[i] ** 2 + c.im[i] ** 2;
    return { amps: c, held: s };
  }, [grid, states, start, width]);
  const restart = (x = start) => {
    t.current = 0;
    ball.current = { x: -x * L, v: 0 };
    redraw();
  };

  useSimLoop(
    (dt) => {
      const step = (dt * PERIOD) / 3;
      t.current += step;
      // Newton's law for the ball, in small steps (velocity Verlet).
      const b = ball.current;
      const n = Math.max(1, Math.ceil(step / (PERIOD / 400)));
      const h = step / n;
      const push = (x: number) => ((FORM[bowl]((x - 1e-4) / L) - FORM[bowl]((x + 1e-4) / L)) / 2e-4) * (HBAR_M / HBAR);
      for (let i = 0; i < n; i++) {
        b.v += (h / 2) * push(b.x);
        b.x += h * b.v;
        b.v += (h / 2) * push(b.x);
      }
      redraw();
    },
    running,
    box,
  );

  const avg = useMemo(() => {
    wave.current = evolve(states, amps, t.current, wave.current);
    return averages(grid, wave.current);
    // t lives in a ref; `now` stands for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, states, amps, grid]);
  const apart = Math.abs(avg.x - ball.current.x);

  const ref = useCanvas(
    (ctx, w, h) => {
      const split = h * 0.68;
      const span: [number, number] = bowl === 'parabola' ? [-7 * L, 7 * L] : [-4.6 * L, 12.5 * L];
      const p = makePlot(w, split, span, [0, 1.75], { left: 52, right: 14, top: 12, bottom: 40 });
      drawAxes(ctx, p, bowl === 'parabola' ? [-4, -2, 0, 2, 4] : [-2, 0, 2, 4, 6], [0, 0.5, 1, 1.5], { xLabel: 'position (nm)', yLabel: 'chance per nm', fmtX: tick });
      drawPhaseArea(ctx, p, grid.x, wave.current, palette);
      drawCurve(ctx, p, curve(grid.x, (i) => Math.min(2, grid.V[i] / (QUANTUM * 6)), 2), INK.potential, 2);
      const b = ball.current.x;
      disc(ctx, p.x(b), p.y(Math.min(1.7, FORM[bowl](b / L) / (QUANTUM * 6))), 7, INK.classical);
      ctx.save();
      ctx.translate(0, split);
      const q = makePlot(w, h - split, [-0.7, 20.7], [0, 0.6], { left: 52, right: 14, top: 6, bottom: 38 });
      drawAxes(ctx, q, [0, 5, 10, 15, 20], [0, 0.5], { xLabel: 'level n', yLabel: 'share' });
      for (let k = 0; k <= 20; k++) {
        const s = amps.re[k] ** 2 + amps.im[k] ** 2;
        ctx.fillStyle = INK.energy;
        ctx.fillRect(q.x(k - 0.32), q.y(Math.min(0.6, s)), q.x(k + 0.32) - q.x(k - 0.32), q.y(0) - q.y(Math.min(0.6, s)));
        if (s > 0.6) label(ctx, percent(s, 0), q.x(k + 0.6), q.y(0.5), INK.energy);
      }
      ctx.restore();
    },
    [now, grid, amps, bowl, palette],
  );

  const turns = t.current / PERIOD;
  const wide = avg.dx / (L / Math.SQRT2);
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[440px] w-full" role="img" aria-label={`A packet swinging in a bowl, ${fmt(turns, 1)} swings after it was let go; its centre is ${fmt(apart, 2)} nanometres from a ball let go with it`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Shape of the bowl"
          options={[
            { value: 'parabola', label: 'Perfect parabola' },
            { value: 'bond', label: 'Shape of a chemical bond' },
          ]}
          value={bowl}
          onValueChange={(b) => {
            setBowl(b);
            restart();
          }}
        />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => restart()} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Let go this far from the middle"
            value={start}
            displayValue={`${fmt(start * L, 2)} nm`}
            min={0}
            max={3.4}
            step={0.1}
            onValueChange={(v) => {
              setStart(v);
              restart(v);
            }}
          />
          <LabeledSlider
            label="Width at the start"
            value={width}
            displayValue={`${fmt(width, 1)} × lowest level`}
            min={0.5}
            max={1.8}
            step={0.1}
            onValueChange={(v) => {
              setWidth(v);
              restart();
            }}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(turns, 1)} label={`swings (${fmt(PERIOD, 1)} fs each)`} />
          <DemoStat value={`${fmt(wide, 2)} ×`} label="width now, against the lowest level" />
          <DemoStat value={`${fmt(apart, 2)} nm`} label="from the packet’s average to the ball" />
        </div>
        <DemoCallout>
          {bowl === 'bond' ? (
            <>The steps of this ladder shrink as it climbs, so the parts of the packet fall out of step with one another. It keeps time with the ball at first, then spreads around the bowl, and its average stops following the ball.</>
          ) : start === 0 && Math.abs(width - 1) < 0.01 ? (
            <>This is the lowest level itself. Its colour turns and nothing else happens.</>
          ) : Math.abs(width - 1) < 0.01 ? (
            <>Let go at exactly the width of the lowest level, the packet swings for ever without spreading. Its average keeps to the ball. States like this one are called coherent.</>
          ) : (
            <>The packet’s width now breathes, {width < 1 ? 'wider then narrower' : 'narrower then wider'} again, twice in every swing. Physicists call this a squeezed state. Its average still keeps to the ball.</>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey />
          <Key colour={INK.potential}>bowl</Key>
          <Key colour={INK.classical} dot>a ball obeying Newton</Key>
          <Key colour={INK.energy}>share of each level, which never changes</Key>
        </Legend>
        <DemoNote>
          An electron with ħω = {QUANTUM} eV near the bottom. The wave is a sum of the lowest 32 levels, found numerically, which hold {held > 0.99995 ? 'all but a few parts in 100,000' : percent(held, 2)} of it. The bowl’s height is not to scale.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
