'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, plusMinus } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { advancePistonParticle, createPistonParticle, pistonWorkProfile, szilardCycle, szilardMean, type PistonParticle } from '@/lib/thermo/demon';
import { drawBars, errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { NOTE, drawTape } from './shared';

/** Szilard’s engine, stage by stage: one particle, one piston, one bit, one heat bath. */

type Strategy = 'look' | 'guess';
const STRATEGIES: { value: Strategy; label: string }[] = [
  { value: 'look', label: 'Look which side' },
  { value: 'guess', label: 'Guess' },
];
type Stage = 'free' | 'insert' | 'read' | 'push' | 'remove';
const STAGE_TEXT: Record<Stage, string> = {
  free: 'one particle, warm walls',
  insert: 'the partition drops in the middle',
  read: 'a bit is written down',
  push: 'the particle pushes the piston',
  remove: 'the piston is taken out',
};
const ORDER: Stage[] = ['free', 'insert', 'read', 'push', 'remove'];
/** Seconds each stage lasts on screen; the push lasts as long as it needs, within these limits. */
const LASTS: Record<Stage, number> = { free: 1.2, insert: 0.6, read: 0.9, push: 4, remove: 0.5 };
const BINS = 10;
/** A guesser stops here: to go on to the end would mean squeezing the particle into nothing half the time. */
const GUESS_STOP = 0.8;

interface Cycle {
  work: number;
  wrong: boolean;
}

function makeSim(seed: number) {
  const rng = makeRng(seed);
  return {
    rng,
    p: createPistonParticle(1, 0, rng) as PistonParticle,
    /** Whether the particle's space is measured from the right-hand wall. */
    mirrored: false,
    y: 0.5,
    vy: 0.7,
    hits: 0,
    stage: 'free' as Stage,
    clock: 0,
    bit: 0 as 0 | 1,
    wrong: false,
    /** Time simulated and needed in the push. */
    pushed: 0,
    pushTime: 1,
    cycles: [] as Cycle[],
    bits: [] as number[],
    total: { n: 0, sum: 0, squares: 0 },
    /** Work done while the particle's space grew through each bin, over all cycles. */
    binWork: new Float64Array(BINS),
    binVisits: new Float64Array(BINS),
    trail: [] as [number, number][],
  };
}
type Sim = ReturnType<typeof makeSim>;

function bookCycle(s: Sim, cycle: Cycle) {
  s.total.n++;
  s.total.sum += cycle.work;
  s.total.squares += cycle.work * cycle.work;
  s.cycles.push(cycle);
  if (s.cycles.length > 120) s.cycles.shift();
}

const where = (s: Sim) => (s.mirrored ? 1 - s.p.x : s.p.x);

function drift(s: Sim, dt: number) {
  advancePistonParticle(s.p, dt);
  if (s.p.wallHits !== s.hits) {
    s.hits = s.p.wallHits;
    s.vy = s.rng.gaussian();
  }
  s.y += s.vy * dt;
  // Fold into the box.
  const folded = ((s.y % 2) + 2) % 2;
  if (folded > 1) s.vy = -s.vy;
  s.y = folded > 1 ? 2 - folded : folded;
  s.trail.push([where(s), s.y]);
  if (s.trail.length > 24) s.trail.shift();
}

export function SzilardPanel() {
  const [strategy, setStrategy] = useState<Strategy>('look');
  const [logSpeed, setLogSpeed] = useState(-1.7);
  const [auto, setAuto] = useState(true);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const seed = useRef(9);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(seed.current);
  const s = ref.current;
  const speed = 10 ** logSpeed;
  const stop = strategy === 'look' ? 1 : GUESS_STOP;

  const enter = (stage: Stage) => {
    s.stage = stage;
    s.clock = 0;
    s.trail = [];
    if (stage === 'free') {
      // Take the piston out where it is: back to the whole box.
      const x = where(s);
      const v = s.mirrored ? -s.p.v : s.p.v;
      s.mirrored = false;
      Object.assign(s.p, { x, v, length: 1, speed: 0, work: 0, heat: 0 });
    } else if (stage === 'insert') {
      s.mirrored = s.p.x > 0.5;
      if (s.mirrored) Object.assign(s.p, { x: 1 - s.p.x, v: -s.p.v });
      s.p.length = 0.5;
    } else if (stage === 'read') {
      const side = s.mirrored ? 1 : 0;
      s.bit = strategy === 'look' ? side : s.rng.uniform() < 0.5 ? 0 : 1;
      s.wrong = s.bit !== side;
      s.bits.push(s.bit);
      if (s.bits.length > 200) s.bits.shift();
    } else if (stage === 'push') {
      const to = s.wrong ? 1 - stop : stop;
      s.p.speed = to > 0.5 ? speed : -speed;
      s.p.work = 0;
      s.pushTime = Math.abs(to - 0.5) / speed;
      s.pushed = 0;
    } else {
      s.p.speed = 0;
      bookCycle(s, { work: s.p.work, wrong: s.wrong });
    }
  };
  const next = () => {
    if (s.stage === 'push') finishPush();
    enter(ORDER[(ORDER.indexOf(s.stage) + 1) % ORDER.length]);
    redraw();
  };
  const pushOn = (time: number) => {
    // In short pieces, so that the work is booked against where the piston was.
    let left = Math.min(time, s.pushTime - s.pushed);
    const piece = 0.25 / BINS / Math.abs(s.p.speed);
    while (left > 1e-12) {
      const h = Math.min(left, piece);
      const before = s.p.work;
      const bin = Math.min(BINS - 1, Math.floor(((s.p.length - 0.5) / 0.5) * BINS + 1e-9));
      drift(s, h);
      if (s.p.speed > 0) {
        s.binWork[bin] += s.p.work - before;
        s.binVisits[bin] += (h * s.p.speed * BINS) / 0.5;
      }
      s.pushed += h;
      left -= h;
    }
  };
  const finishPush = () => pushOn(s.pushTime);

  const advance = (dt: number) => {
    s.clock += dt;
    if (s.stage === 'push') {
      pushOn(dt * Math.max(0.8, s.pushTime / LASTS.push));
      if (s.pushTime - s.pushed < 1e-9) enter('remove');
    } else {
      drift(s, dt * 0.8);
      if (s.clock > LASTS[s.stage] && (auto || s.stage === 'remove')) enter(ORDER[(ORDER.indexOf(s.stage) + 1) % ORDER.length]);
    }
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const rebuild = () => {
    seed.current++;
    ref.current = makeSim(seed.current);
    redraw();
  };
  const many = () => {
    for (let k = 0; k < 1000; k++) {
      if (strategy === 'look') {
        const profile = pistonWorkProfile(speed, BINS, s.rng);
        let work = 0;
        profile.forEach((w, i) => {
          s.binWork[i] += w;
          s.binVisits[i]++;
          work += w;
        });
        bookCycle(s, { work, wrong: false });
      } else {
        const c = szilardCycle(0.5, stop, speed, s.rng);
        bookCycle(s, { work: c.work, wrong: c.bit !== c.side });
      }
    }
    redraw();
  };

  const { n, sum, squares } = s.total;
  const mean = n > 0 ? sum / n : NaN;
  const error = n > 2 ? Math.sqrt(Math.max(0, squares / n - mean * mean) / (n - 1)) : NaN;
  const ideal = szilardMean(strategy === 'look' ? 0 : 0.5, stop);
  const piston = s.stage === 'free' ? null : s.mirrored ? 1 - s.p.length : s.p.length;

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const x0 = 24;
      const bw = w - 48;
      const y0 = 40;
      const bh = h - 92;
      const px = (x: number) => x0 + x * bw;
      const py = (y: number) => y0 + 8 + y * (bh - 16);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(x0, y0, bw, bh);
      if (s.stage === 'read' || s.stage === 'push') {
        ctx.fillStyle = INK.workSoft;
        const from = s.bit === 0 ? 0 : piston!;
        const to = s.bit === 0 ? piston! : 1;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(px(from), y0, (to - from) * bw, bh);
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = INK.hot;
      ctx.lineWidth = 3;
      ctx.strokeRect(x0, y0, bw, bh);
      s.trail.forEach(([x, y], i) => {
        ctx.globalAlpha = (0.5 * i) / s.trail.length;
        disc(ctx, px(x), py(y), 4, INK.energy);
      });
      ctx.globalAlpha = 1;
      disc(ctx, px(where(s)), py(s.y), 8, INK.energy);
      if (piston !== null) {
        const drop = s.stage === 'insert' ? Math.min(1, s.clock / 0.35) : s.stage === 'remove' ? Math.max(0, 1 - s.clock / 0.35) : 1;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px(piston) - 3, y0 - 14, 6, (bh + 14) * drop);
        if (s.stage === 'push') {
          const direction = (s.bit === 0 ? 1 : -1) * 16;
          line(ctx, px(piston), y0 - 10, px(piston) + direction, y0 - 10, INK.work, 2);
          disc(ctx, px(piston) + direction, y0 - 10, 4, INK.work);
        }
      }
      label(ctx, STAGE_TEXT[s.stage], x0, 14, INK.text, 'left');
      if (s.stage === 'read' || s.stage === 'push') {
        label(ctx, `bit = ${s.bit}: ${s.bit === 0 ? 'on the left' : 'on the right'}${s.wrong ? ', and wrong' : ''}`, x0 + bw, 14, s.wrong ? INK.accent : NOTE, 'right');
      }
      drawTape(ctx, s.bits, x0, h - 38, bw, 11);
      label(ctx, 'bits written down (bright: 1)', x0, h - 14, INK.dim, 'left', SMALL);
    },
    [tick, strategy],
  );

  const forceRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0.5, 1], [0, 2.6], { left: 46, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0.5, 0.6, 0.7, 0.8, 0.9, 1], [0, 1, 2], { xLabel: 'length the particle has ÷ length of box', yLabel: 'force, kT per box length' });
      const curve = (to: number) => Array.from({ length: 51 }, (_, i): [number, number] => {
        const x = 0.5 + ((to - 0.5) * i) / 50;
        return [x, 1 / x];
      });
      const reached = s.stage === 'push' || s.stage === 'remove' ? Math.max(0.5, s.p.length) : 0.5;
      ctx.fillStyle = INK.workSoft;
      ctx.beginPath();
      ctx.moveTo(plot.x(0.5), plot.y(0));
      for (const [x, y] of curve(reached)) ctx.lineTo(plot.x(x), plot.y(y));
      ctx.lineTo(plot.x(reached), plot.y(0));
      ctx.fill();
      const force = Array.from(s.binWork, (v, i) => (s.binVisits[i] > 0.2 ? Math.max(0, v / s.binVisits[i] / (0.5 / BINS)) : 0));
      drawBars(ctx, plot, force, 0.5, 1, INK.measured, 0.35);
      drawCurve(ctx, plot, curve(1), INK.exact, 2, [6, 4]);
      if (s.stage === 'push') {
        line(ctx, plot.x(reached), plot.top, plot.x(reached), plot.top + plot.height, INK.work, 1.5);
      }
      if (s.stage === 'push' || s.stage === 'remove') {
        label(ctx, `work this cycle ${fixed(s.p.work, 2)} kT`, plot.left + plot.width - 8, plot.top + 14, INK.work, 'right');
        label(ctx, `slow limit ${fixed(Math.log(2 * s.p.length), 2)} kT`, plot.left + plot.width - 8, plot.top + 32, INK.exact, 'right');
      }
    },
    [tick, strategy],
  );

  const runsRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 120], [-2.2, 1.8], { left: 46, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 40, 80, 120], [-2, -1, 0, 1], { xLabel: `latest cycles, of ${n}`, yLabel: 'work, kT', fmtX: () => '', fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      line(ctx, plot.left, plot.y(ideal), plot.left + plot.width, plot.y(ideal), INK.exact, 1.5, [6, 4]);
      s.cycles.forEach((c, i) => {
        if (c.work > -2.2) disc(ctx, plot.x(i + 0.5), plot.y(Math.min(1.75, c.work)), 2.5, c.wrong ? INK.accent : INK.measured);
      });
      if (n > 0) errorDot(ctx, plot, 118, Math.max(-2.1, mean), error, INK.work, 5);
    },
    [tick, strategy],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[240px] w-full" role="img" aria-label={`A particle in a box. ${STAGE_TEXT[s.stage]}.`} />
        <div className="grid md:grid-cols-2">
          <canvas ref={forceRef} className="h-[230px] w-full" role="img" aria-label="Average force on the piston against the length the particle has, beside kT over the length" />
          <canvas ref={runsRef} className="h-[230px] w-full" role="img" aria-label={`Work of each cycle. The average of ${n} is ${n > 0 ? fixed(mean, 2) : 'not yet known'} kT.`} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={STRATEGIES}
            value={strategy}
            onValueChange={(value) => {
              setStrategy(value);
              rebuild();
            }}
            aria-label="Where the bit comes from"
          />
          <ToggleButton pressed={auto} onPressedChange={setAuto}>
            Run by itself
          </ToggleButton>
          {!auto && (
            <ActionButton primary onClick={next}>
              Next stage
            </ActionButton>
          )}
          <ActionButton onClick={() => setRunning((v) => !v)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={many}>1,000 more cycles</ActionButton>
          <ActionButton onClick={rebuild}>Start again</ActionButton>
        </div>
        <LabeledSlider
          label="Speed of the piston ÷ thermal speed of the particle"
          value={logSpeed}
          displayValue={fixed(speed, speed < 0.0095 ? 4 : speed < 0.095 ? 3 : 2)}
          min={-2.7}
          max={0}
          step={0.1}
          onValueChange={(v) => {
            setLogSpeed(v);
            rebuild();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n > 0 ? `${plusMinus(mean, error, 2)} kT` : 'measuring'} label={`measured work per cycle, average of ${n}`} tone="amber" alarming={n > 20 && mean < 0} />
          <DemoStat value={`${fixed(ideal, 3)} kT`} label={strategy === 'look' ? 'kT ln 2, for a slow piston' : 'for a slow piston, guessing'} tone="teal" />
          <DemoStat value={String(n)} label={strategy === 'look' ? 'bits written down, one a cycle' : 'cycles, with nothing known'} />
          <DemoStat value={n >= 20 ? `${fixed((100 * mean) / Math.LN2, 0)}%` : '—'} label="of kT ln 2, once there are 20 cycles to average" />
        </div>
        <DemoCallout>
          {strategy === 'look'
            ? speed > 0.2
              ? 'The piston outruns the particle much of the time and is hardly pushed. Slow it down to collect the whole kT ln 2.'
              : 'One bath, one temperature, and work every cycle: forbidden, if this were all there was to it. What changes from cycle to cycle is the notebook, which gains one bit each time.'
            : 'Without looking, half of the time the piston is moved against the particle (rose) and the squeeze costs more than the other half pays. No stopping place makes guessing profitable.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>measured: average force, and work of each cycle</Key>
          <Key colour={INK.exact} dashed>
            slow limit: force kT/length, and its area
          </Key>
          <Key colour={INK.work}>work, and its average with error bar</Key>
          <Key colour={INK.hot}>wall at temperature T</Key>
        </Legend>
        <DemoNote>
          One point particle; each time it reaches the end wall it leaves with a fresh thermal speed for temperature T, and it bounces elastically off the
          piston, followed exactly from bounce to bounce. Putting a thin partition in and taking it out is taken to cost nothing. The picture runs the push as fast as it must to
          finish in four seconds. A guesser stops at {GUESS_STOP} of the box. The thousand cycles use the same rules without the picture, and count towards the force as well.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
