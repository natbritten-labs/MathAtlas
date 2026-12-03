'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { rk4Step } from '@/lib/mechanics/integrators';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { lawDerivative, measurePendulumPeriod, measureRadialPeriod, measureScaling, powerLaw, scalingExponent, sharedStep, similarStart } from '@/lib/mechanics/noether';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, line, ring, strokePath, toX, toY, useRedraw } from './shared';

/**
 * Mechanical similarity. Two orbits of the same shape, one λ times the size of
 * the other, each simulated with its own forces and drawn at the same size on
 * screen. The reader speeds up the film of the large one by λ to a power p;
 * when p is (1 − n)/2 the two films agree at every instant. The periods in the
 * table come from simulations that share one step in seconds, so nothing in
 * the arithmetic knows about the scaling. RK4.
 */

const LAP_SECONDS = 4; // one lap of the small orbit on screen
const STEPS_PER_LAP = 1500;
const REACH = 1.15; // in units of the orbit's size
const MAX_TRAIL = 700;
const PENDULUM_ANGLE = 60; // degrees

interface LawRow {
  n: number;
  name: string;
}

const LAWS: LawRow[] = [
  { n: -2, name: 'inverse square (gravity)' },
  { n: -1, name: '1/r' },
  { n: 0, name: 'the same at every distance' },
  { n: 1, name: 'proportional to r (spring)' },
  { n: 3, name: 'proportional to r³' },
];

interface Sim {
  small: number[];
  large: number[];
  film: number;
  steps: number;
  smallTrail: Vec2[];
  largeTrail: Vec2[];
  worst: number;
}

function begin(n: number, lambda: number): Sim {
  return { small: similarStart(n, 1), large: similarStart(n, lambda), film: 0, steps: 0, smallTrail: [], largeTrail: [], worst: 0 };
}

const named = (n: number) => LAWS.find((l) => l.n === n)?.name;

export function ScalingPanel() {
  const [n, setN] = useState(-2);
  const [lambda, setLambda] = useState(2);
  const [p, setP] = useState(1);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const sim = useRef<Sim>(begin(-2, 2));
  const owed = useRef(0);

  const exact = scalingExponent(n);
  const lap = useMemo(() => measureRadialPeriod(n, 1, sharedStep(n, 1)), [n]);
  const measured = useMemo(() => measureScaling(n, lambda), [n, lambda]);
  const f = useMemo(() => lawDerivative(powerLaw(n)), [n]);
  const matched = Math.abs(p - exact) < 0.0051;

  const table = useMemo(
    () => [
      ...LAWS.map((l) => ({ name: l.name, force: l.n === -2 ? 'r⁻²' : l.n === -1 ? 'r⁻¹' : l.n === 0 ? 'constant' : l.n === 1 ? 'r' : 'r³', predicted: scalingExponent(l.n), ...measureScaling(l.n, lambda) })),
      (() => {
        const small = measurePendulumPeriod(1, PENDULUM_ANGLE * DEG);
        const large = measurePendulumPeriod(lambda, PENDULUM_ANGLE * DEG);
        return { name: `pendulum swinging to ${PENDULUM_ANGLE}°`, force: 'constant', predicted: 0.5, small, large, exponent: Math.log(large / small) / Math.log(lambda) };
      })(),
    ],
    [lambda],
  );

  const restart = (nn = n, l = lambda) => {
    sim.current = begin(nn, l);
    redraw();
  };

  const advance = (seconds: number) => {
    const s = sim.current;
    const h = lap / STEPS_PER_LAP;
    // A film played much too fast takes several steps of the large orbit for each of the small one.
    const substeps = Math.max(1, Math.ceil(lambda ** (p - exact)));
    const H = (h * lambda ** p) / substeps;
    owed.current += (seconds / LAP_SECONDS) * STEPS_PER_LAP;
    let steps = Math.floor(owed.current);
    owed.current -= steps;
    while (steps-- > 0) {
      s.small = rk4Step(f, 0, s.small, h);
      for (let i = 0; i < substeps; i++) s.large = rk4Step(f, 0, s.large, H);
      s.film += h;
      s.worst = Math.max(s.worst, Math.hypot(s.large[0] / lambda - s.small[0], s.large[1] / lambda - s.small[1]));
      if (++s.steps % 8 === 0) {
        s.smallTrail.push(vec2(s.small[0], s.small[1]));
        s.largeTrail.push(vec2(s.large[0] / lambda, s.large[1] / lambda));
        if (s.smallTrail.length > MAX_TRAIL) {
          s.smallTrail.shift();
          s.largeTrail.shift();
        }
      }
    }
    redraw();
  };

  useAnimationLoop((dt) => advance(dt * rate), running);

  const filmRef = useCanvas(
    (ctx, width, height) => {
      const s = sim.current;
      const half = width / 2;
      const scale = Math.min(half, height - 40) / 2 / REACH;
      const left = { cx: half / 2, cy: height / 2 + 8, scale };
      const right = { cx: half + half / 2, cy: height / 2 + 8, scale };
      line(ctx, half, 10, half, height - 10, INK.grid, 1);
      for (const [view, trail, colour] of [
        [left, s.smallTrail, 'rgba(251, 146, 60, 0.5)'],
        [right, s.largeTrail, 'rgba(163, 230, 53, 0.45)'],
      ] as const) {
        strokePath(ctx, view, trail, colour, 1.25);
        disc(ctx, view.cx, view.cy, 5, INK.text);
      }
      const a = vec2(s.small[0], s.small[1]);
      const b = vec2(s.large[0] / lambda, s.large[1] / lambda);
      disc(ctx, toX(left, a), toY(left, a), 7, INK.body);
      disc(ctx, toX(right, b), toY(right, b), 7, INK.other);
      ring(ctx, toX(right, a), toY(right, a), 11, INK.exact, 1.75, [4, 3]);
      label(ctx, 'small orbit', half / 2, 14, INK.body, 'center');
      label(ctx, `${lambda}× the size, drawn ${lambda}× smaller`, half + half / 2, 14, INK.other, 'center');
      const bar = 0.5 * scale;
      for (const [view, text] of [
        [left, '0.5 m'],
        [right, `${0.5 * lambda} m`],
      ] as const) {
        line(ctx, view.cx - bar / 2, height - 22, view.cx + bar / 2, height - 22, INK.axis, 2);
        label(ctx, text, view.cx, height - 10, INK.dim, 'center');
      }
    },
    [tick, lambda],
  );

  const s = sim.current;
  const gap = Math.hypot(s.large[0] / lambda - s.small[0], s.large[1] / lambda - s.small[1]);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={filmRef}
          className="h-[320px] w-full"
          role="img"
          aria-label="Two orbits of the same shape and different size, drawn the same size side by side. A dashed ring on the large one shows where the small one is."
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label={`Play the large orbit’s film faster by ${lambda} to the power`}
          value={p}
          displayValue={`${fixed(p, 2)}: ${fixed(lambda ** p, 3)}× faster`}
          min={-1}
          max={2}
          step={0.01}
          onValueChange={(x) => {
            setP(x);
            restart();
          }}
        />
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05)} rate={rate} onRate={setRate}>
          <ActionButton
            primary
            onClick={() => {
              setP(Number(exact.toFixed(4)));
              restart();
            }}
          >
            Use the scaling law
          </ActionButton>
          <ActionButton onClick={() => restart()}>Start together again</ActionButton>
        </SimButtons>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">How large is the large orbit?</div>
          <OptionGroup
            options={[1.5, 2, 3].map((v) => ({ value: v, label: `${v}×` }))}
            value={lambda}
            onValueChange={(l) => {
              setLambda(l);
              restart(n, l);
            }}
            aria-label="Size of the large orbit relative to the small one"
          />
        </div>
        <LabeledSlider
          label="Pull proportional to r to the power n"
          value={n}
          displayValue={`n = ${fixed(n, 1)}${named(n) ? `: ${named(n)}` : ''}`}
          min={-2.4}
          max={3}
          step={0.1}
          onValueChange={(v) => {
            const next = Number(v.toFixed(1));
            setN(next);
            restart(next);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(measured.small, 4)} s`} label="small orbit: time between closest approaches" tone="orange" />
          <DemoStat value={`${fixed(measured.large, 4)} s`} label="large orbit: the same, measured" tone="orange" />
          <DemoStat value={fixed(measured.exponent, 4)} label="measured power s: time ∝ sizeˢ" tone="emerald" />
          <DemoStat value={fixed(exact, 4)} label="scaling law: s = (1 − n)/2" tone="teal" />
          <DemoStat
            value={`${fixed(gap * 100, 2)}%`}
            label="distance between the two films now, as a fraction of the orbit’s size"
            alarming={gap > 0.02}
          />
          <DemoStat value={`${fixed(s.worst * 100, 2)}%`} label="largest so far" alarming={s.worst > 0.02} />
        </div>
        <DemoCallout tone={matched ? 'emerald' : undefined}>
          {matched
            ? n === -2
              ? 'The films match. Stretch every distance by λ and every time by λ to the power 3/2, and one solution of the inverse-square law becomes another. That is Kepler’s third law, and nothing was solved to get it.'
              : n === 1
                ? 'The films match with no change of speed at all: a spring’s period does not depend on how far it swings.'
                : 'The films match: a stretched and slowed copy of one orbit is another orbit.'
            : 'The green planet leaves its dashed ring: at this speed the enlarged film is not a possible motion. Find the power that keeps them together, or press “Use the scaling law”.'}
        </DemoCallout>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">law of force</th>
                <th className="py-1 pr-3 font-normal">force ∝</th>
                <th className="py-1 pr-3 font-normal">small (s)</th>
                <th className="py-1 pr-3 font-normal">{lambda}× the size (s)</th>
                <th className="py-1 pr-3 font-normal">measured power</th>
                <th className="py-1 font-normal">(1 − n)/2</th>
              </tr>
            </thead>
            <tbody>
              {table.map((row) => (
                <tr key={row.name} className="border-t border-border/50">
                  <td className="py-1 pr-3">{row.name}</td>
                  <td className="py-1 pr-3">{row.force}</td>
                  <td className="py-1 pr-3 font-mono">{fixed(row.small, 4)}</td>
                  <td className="py-1 pr-3 font-mono">{fixed(row.large, 4)}</td>
                  <td className="py-1 pr-3 font-mono text-module" data-accent="emerald">
                    {fixed(row.exponent, 4)}
                  </td>
                  <td className="py-1 font-mono text-module" data-accent="teal">
                    {fixed(row.predicted, 4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.body}>small orbit</Key>
          <Key colour={INK.other}>large orbit, scaled down</Key>
          <Key colour={INK.exact} dashed>
            where the small one is
          </Key>
        </Legend>
        <DemoNote>
          Both orbits start at their farthest point at 0.7 of the speed of a circle there, so they have the same shape. The pull is 4 m/s² at
          1 m. The pendulum, swinging to a fixed angle under a weight that does not depend on its length, is another case of constant force:
          n = 0 and a power of ½. The periods are measured on simulated orbits with the same RK4 step, in seconds, for both sizes.
        </DemoNote>
      </DemoControls>
    </>
  );
}
