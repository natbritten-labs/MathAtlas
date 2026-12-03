'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, plusMinus, sig } from '@/components/QFT/Vacuum/plot';
import { createTrapdoor, sharingEntropyLost, stepTrapdoor } from '@/lib/thermo/demon';
import { drawDiscs, fitFrame, line, useGasLoop, useVisible } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/** Smoluchowski’s trapdoor: a mechanical demon, which works only while something keeps it cold. */

type Care = 'cooled' | 'alone';
const CARE: { value: Care; label: string }[] = [
  { value: 'cooled', label: 'Keep the door at a set temperature' },
  { value: 'alone', label: 'Leave it alone' },
];
const N = 50;
const RATES = [
  { value: 0.3, label: 'Slow' },
  { value: 3, label: 'Normal' },
  { value: 12, label: 'Fast' },
];
/** Averages are taken over blocks of this length, and the scatter of the blocks gives the error. */
const BLOCK = 4;
/** Blocks are lumped in fives for the error, since neighbours are alike. */
const LUMP = 5;

interface Block {
  t: number;
  right: number;
  T: number;
}

function makeSim(bath: number | null, mass: number, force: number, seed: number) {
  return {
    trap: createTrapdoor({ n: N, seed, bath, mass, force }),
    blocks: [] as Block[],
    at: 0,
    heat: 0,
    heatFrom: 0,
  };
}
type Sim = ReturnType<typeof makeSim>;

/** Blocks used for averages: the first fifth, while things settle, is left out. */
const settled = (s: Sim) => s.blocks.slice(Math.ceil(s.blocks.length / 5));

function meanOf(blocks: Block[], pick: (b: Block) => number): { mean: number; error: number } {
  const n = blocks.length;
  if (n === 0) return { mean: NaN, error: NaN };
  const mean = blocks.reduce((a, b) => a + pick(b), 0) / n;
  const lumps = Math.floor(n / LUMP);
  if (lumps < 3) return { mean, error: NaN };
  let squares = 0;
  for (let k = 0; k < lumps; k++) {
    let lump = 0;
    for (let i = 0; i < LUMP; i++) lump += pick(blocks[n - 1 - k * LUMP - i]) / LUMP;
    squares += (lump - mean) ** 2;
  }
  return { mean, error: Math.sqrt(squares / (lumps - 1) / lumps) };
}

export function TrapdoorPanel() {
  const [care, setCare] = useState<Care>('cooled');
  const [bath, setBath] = useState(0.05);
  const [mass, setMass] = useState(0.3);
  const [force, setForce] = useState(6);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(3);
  const [visible, watch] = useVisible();
  const seed = useRef(1);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(bath, mass, force, seed.current);
  const s = ref.current;
  const { trap } = s;
  const { gas } = trap;

  const step = (h: number) => {
    stepTrapdoor(trap, h);
    if (trap.time < BLOCK) return;
    s.at += trap.time;
    s.blocks.push({ t: s.at, right: trap.onRight / trap.time, T: trap.motion / trap.time });
    s.heat = (trap.heatOut - s.heatFrom) / s.at;
    trap.time = trap.motion = trap.onRight = trap.ajar = 0;
    if (s.blocks.length > 1000) s.blocks.shift();
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, rate);

  const rebuild = (over: Partial<{ care: Care; bath: number; mass: number; force: number }> = {}) => {
    const next = { care, bath, mass, force, ...over };
    seed.current++;
    ref.current = makeSim(next.care === 'cooled' ? next.bath : null, next.mass, next.force, seed.current);
    setRunning(true);
    redraw();
  };
  /** Change how the door is looked after without restarting; the averages begin again. */
  const look = (nextCare: Care, nextBath: number) => {
    trap.bath = nextCare === 'cooled' ? nextBath : null;
    s.blocks = [];
    s.at = 0;
    s.heatFrom = trap.heatOut;
    trap.time = trap.motion = trap.onRight = trap.ajar = 0;
    redraw();
  };

  const used = settled(s);
  const right = meanOf(used, (b) => b.right);
  const doorT = meanOf(used, (b) => b.T);
  const heat = used.length > 0 && care === 'cooled' ? s.heat : 0;
  const made = care === 'cooled' ? heat * (1 / bath - 1) : 0;
  const lost = Number.isFinite(right.mean) ? sharingEntropyLost(N - right.mean, right.mean) : 0;
  const now = gas.x.reduce((c, x) => c + (x > 1 ? 1 : 0), 0);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = fitFrame(2, 1, 10, 26, w - 20, h - 36);
      const px = (x: number) => frame.x + x * frame.scale;
      const py = (y: number) => frame.y - y * frame.scale;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(px(0), py(1), 2 * frame.scale, frame.scale);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px(0), py(1), 2 * frame.scale, frame.scale);
      drawDiscs(ctx, gas, frame, Math.SQRT2);
      const partition = gas.partition!;
      line(ctx, px(1), py(1), px(1), py(partition.gapTo), INK.measured, 3);
      line(ctx, px(1), py(partition.gapFrom), px(1), py(0), INK.measured, 3);
      const x = px(1 + trap.q);
      const colour = trap.bath === null ? INK.accent : trap.bath < 0.7 ? INK.cold : trap.bath > 1.4 ? INK.hot : INK.accent;
      line(ctx, px(1), py(trap.to), px(1 + trap.travel), py(trap.to), INK.grid, 1, [3, 3]);
      line(ctx, px(1), py(trap.from), px(1 + trap.travel), py(trap.from), INK.grid, 1, [3, 3]);
      line(ctx, x, py(trap.from), x, py(trap.to), colour, 4);
      label(ctx, `${N - now} on this side`, px(0), py(1) - 11, INK.text, 'left', SMALL);
      label(ctx, `${now} on this side`, px(2), py(1) - 11, INK.text, 'right', SMALL);
      label(ctx, 'trapdoor', x + 6, py(trap.to) - 9, colour, 'left', SMALL);
    },
    [tick, care, bath],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(40, s.at);
      const t0 = Math.max(0, t1 - 4000);
      const plot = makePlot(w, h, [t0, t1], [0, N], { left: 48, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), [0, 10, 20, 25, 30, 40, 50], { xLabel: 'time', yLabel: 'discs beyond the trapdoor', fmtX: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(N / 2), plot.left + plot.width, plot.y(N / 2), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, s.blocks.map((b) => [b.t - BLOCK / 2, b.right]), INK.measured, 1.5);
      if (used.length > 0) {
        const from = plot.x(Math.max(t0, used[0].t - BLOCK));
        line(ctx, from, plot.y(right.mean), plot.x(s.at), plot.y(right.mean), INK.accent, 2.5);
      }
    },
    [tick, care, bath],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[210px] w-full sm:h-[340px]" role="img" aria-label={`Two rooms of gas with a sprung trapdoor over the gap between them, ${N - now} discs on one side and ${now} beyond the door`} />
        <canvas ref={chartRef} className="h-[200px] w-full" role="img" aria-label={`Number of discs beyond the trapdoor against time, averaging ${Number.isFinite(right.mean) ? fixed(right.mean, 1) : 'not yet known'} of ${N}`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={CARE}
            value={care}
            onValueChange={(value) => {
              setCare(value);
              look(value, bath);
            }}
            className="flex-wrap"
            aria-label="How the door is looked after"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05 / rate)} onReset={() => rebuild()} resetLabel="Start again" />
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed of the simulation" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Temperature the door is kept at (gas: 1)"
            value={bath}
            displayValue={fixed(bath, 2)}
            min={0.05}
            max={3}
            step={0.05}
            disabled={care === 'alone'}
            tone={bath < 0.7 ? 'blue' : 'rose'}
            onValueChange={(v) => {
              setBath(v);
              look(care, v);
            }}
          />
          <LabeledSlider
            label="Mass of the door ÷ mass of a disc"
            value={mass}
            displayValue={fixed(mass, 1)}
            min={0.1}
            max={2}
            step={0.1}
            onValueChange={(v) => {
              setMass(v);
              rebuild({ mass: v });
            }}
          />
          <LabeledSlider
            label="Push of the spring"
            value={force}
            displayValue={fixed(force, 0)}
            min={1}
            max={10}
            step={1}
            onValueChange={(v) => {
              setForce(v);
              rebuild({ force: v });
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(right.mean) ? plusMinus(right.mean, right.error, 1) : 'measuring'} label={`discs beyond the door, average of ${N}; 25 if it has no effect`} tone="rose" />
          <DemoStat value={Number.isFinite(doorT.mean) ? fixed(doorT.mean, 2) : 'measuring'} label="temperature of the door, from its own motion" />
          <DemoStat value={`${fixed(lost, 1)} k`} label="entropy the gas has lost by crowding to one side" tone="violet" />
          <DemoStat value={care === 'cooled' ? `${sig(made, 2)} k` : '0 k'} label="entropy made per unit of time by heat leaking through the door" tone="amber" />
        </div>
        <DemoCallout>
          {care === 'alone'
            ? 'Nobody looks after the door. Every disc it stops gives it a kick, and before long it has the same average energy as everything else. It flaps at random, and stands ajar as often as not just when something comes the wrong way. The sorting is gone.'
            : Math.abs(bath - 1) < 0.03
              ? 'At the temperature of the gas the door does nothing, on average, however cleverly it is made. Give the average time: it scatters by several discs.'
              : bath < 1
                ? used.length > 20 && right.mean - N / 2 < 2.5 * right.error
                  ? 'Colder than the gas, the door should sort, but this one does it too feebly to show above the scatter. Make it colder, or lighter, or wait.'
                  : 'A cold door sits on its frame until a disc from the near side knocks it open, and shuts again before much gets back. It does sort. But it is a refrigerator’s cold end in a warm gas: heat pours into it all the time, and that makes far more entropy than the crowding saves.'
                : 'Hotter than the gas, the door runs the other way. It is open most of the time, and when it swings shut it sweeps discs back. Heat pours out of it all the while.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>discs beyond the door, averaged over {BLOCK} units of time</Key>
          <Key colour={INK.accent}>average since things settled</Key>
          <Key colour={INK.exact} dashed>
            equal shares
          </Key>
        </Legend>
        <DemoNote>
          {N} discs in two rooms with outer walls at temperature 1, flat gas, k = 1. The door is a thin plate that slides along its dashed track, pushed shut by a constant force; discs hit its
          faces and ends elastically. Keeping it at a temperature means friction and random kicks from a bath of its own, which is the only place where anything
          is thrown away. The ± is from the scatter of stretches of {BLOCK * LUMP} units of time, leaving out the first fifth of the run.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
