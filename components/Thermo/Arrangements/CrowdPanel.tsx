'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { CROWD, bigsTouch, countText, createCrowd, freePlaces, stepCrowd, touchChance, type Crowd } from '@/lib/thermo/counting';
import { RunningMean } from '@/lib/thermo/kinetic';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useRedraw } from '../FirstLaw/shared';
import { errorDot, line, useVisible } from '../Gas/shared';

/**
 * Two big blocks in a crowd of small ones. Nothing attracts anything; the big
 * blocks come together because the small ones then have more places to be.
 */

const MAX_N = 150;
const EXACT: [number, number][] = Array.from({ length: 51 }, (_, i) => [3 * i, touchChance(3 * i)]);
/** Tries in one reading of the fraction of the time spent touching. */
const READING = 2000;

interface Sim {
  crowd: Crowd;
  touching: RunningMean;
  clock: number;
}

const newSim = (n: number, seed: number): Sim => ({ crowd: createCrowd(n, seed), touching: new RunningMean(), clock: 0 });

function advanceSim(sim: Sim, tries: number): void {
  const c = sim.crowd;
  let left = tries;
  while (left > 0) {
    const batch = Math.min(left, READING - c.tries);
    stepCrowd(c, batch);
    left -= batch;
    if (c.tries >= READING) {
      sim.touching.add(c.touching / c.tries);
      c.tries = 0;
      c.touching = 0;
    }
  }
}

export function CrowdPanel() {
  const [n, setN] = useState(90);
  const [logSpeed, setLogSpeed] = useState(4);
  const [running, setRunning] = useState(true);
  const [points, setPoints] = useState<{ n: number; mean: number; error: number }[]>([]);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(5);
  const ref = useRef<Sim | null>(null);
  ref.current ??= newSim(n, seed.current);
  const sim = ref.current;
  const c = sim.crowd;
  const { mean, error } = sim.touching;
  const dx = c.x[0] - c.x[1];
  const dy = c.y[0] - c.y[1];
  const touching = bigsTouch(dx, dy);

  const restart = (count: number) => {
    // Keep what was measured, if it is worth keeping.
    if (Number.isFinite(error) && sim.touching.count >= 40) {
      setPoints((all) => [...all.filter((p) => p.n !== c.n), { n: c.n, mean, error }].slice(-30));
    }
    ref.current = newSim(count, ++seed.current);
    redraw();
  };

  useAnimationLoop((dt) => {
    sim.clock += dt * 10 ** logSpeed;
    const stop = performance.now() + 9;
    while (sim.clock >= 1 && performance.now() < stop) {
      const batch = Math.min(500, Math.floor(sim.clock));
      advanceSim(sim, batch);
      sim.clock -= batch;
    }
    sim.clock = Math.min(sim.clock, 1000);
    redraw();
  }, running && visible);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const scale = Math.min((w - 20) / CROWD.width, (h - 20) / CROWD.height);
      const x0 = (w - CROWD.width * scale) / 2;
      const y0 = (h - CROWD.height * scale) / 2;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(x0, y0, CROWD.width * scale, CROWD.height * scale);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, CROWD.width * scale, CROWD.height * scale);
      ctx.clip();
      /** A block, and its copy across any edge it hangs over. */
      const block = (x: number, y: number, size: number, inset: number) => {
        for (const ox of [0, -CROWD.width]) {
          for (const oy of [0, -CROWD.height]) {
            if (x + ox + size <= 0 || y + oy + size <= 0) continue;
            ctx.beginPath();
            ctx.roundRect(x0 + (x + ox) * scale + inset, y0 + (y + oy) * scale + inset, size * scale - 2 * inset, size * scale - 2 * inset, 0.25 * scale);
            ctx.fill();
            ctx.stroke();
          }
        }
      };
      // The squares that no small block's centre can enter.
      ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)';
      ctx.setLineDash([3, 3]);
      for (const i of [0, 1]) {
        const margin = (CROWD.small - 1) / 2;
        block((c.x[i] - margin + CROWD.width) % CROWD.width, (c.y[i] - margin + CROWD.height) % CROWD.height, CROWD.big + 2 * margin, 0);
      }
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1;
      for (let i = 2; i < c.n + 2; i++) block(c.x[i], c.y[i], CROWD.small, 1.5);
      ctx.fillStyle = INK.energy;
      ctx.strokeStyle = INK.background;
      for (const i of [0, 1]) block(c.x[i], c.y[i], CROWD.big, 0.5);
      ctx.restore();
      ctx.strokeStyle = INK.axis;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x0, y0, CROWD.width * scale, CROWD.height * scale);
      ctx.setLineDash([]);
    },
    [tick],
  );

  const countRef = useCanvas(
    (ctx, w, h) => {
      const half = CROWD.width / 2;
      const far = freePlaces(half, 0);
      const value = (d: number) => n * Math.log10(freePlaces(d, 0) / far);
      const top = Math.max(1, 1.2 * value(CROWD.big));
      const plot = makePlot(w, h, [CROWD.big - 0.6, half + 0.6], [0, top], { left: 60, right: 20, top: 24, bottom: 38 });
      drawAxes(ctx, plot, [4, 6, 8, 10, 12], [0, 1, 2, 3, 4].filter((v) => v <= top), {
        xLabel: 'distance between the big blocks, side by side',
        yLabel: 'times as many',
        fmtY: (v) => `${10 ** v}`,
      });
      ctx.fillStyle = INK.entropy;
      for (let d = CROWD.big; d <= half; d++) {
        const y = plot.y(value(d));
        ctx.fillRect(plot.x(d - 0.35), Math.min(y, plot.top + plot.height - 2), plot.x(0.7) - plot.x(0), Math.max(2, plot.top + plot.height - y));
      }
      label(ctx, 'arrangements of the small blocks, against far apart', w / 2, 11, INK.text, 'center');
    },
    [n],
  );

  const chanceRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, MAX_N], [0, 1], { left: 60, right: 20, top: 24, bottom: 38 });
      drawAxes(ctx, plot, [0, 50, 100, 150], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'number of small blocks', yLabel: 'share of the time', fmtY: (v) => `${100 * v}%` });
      drawCurve(ctx, plot, EXACT, INK.exact, 2, [6, 4]);
      for (const p of points) errorDot(ctx, plot, p.n, p.mean, p.error);
      line(ctx, plot.x(n), plot.top, plot.x(n), plot.top + plot.height, INK.accent, 1, [3, 3]);
      errorDot(ctx, plot, n, mean, error, INK.accent, 4.5);
      label(ctx, 'big blocks touching', w / 2, 11, INK.text, 'center');
    },
    [tick, n, points],
  );

  const exact = touchChance(n);
  const contact = freePlaces(CROWD.big, 0);
  const apart = freePlaces(CROWD.width / 2, 0);
  const gain = n * Math.log10(contact / apart);

  return (
    <>
      <div ref={watch} style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[240px] w-full sm:h-[320px]" role="img" aria-label={`Two big blocks among ${n} small ones. The big blocks are ${touching ? 'touching' : 'apart'}.`} />
        <div className="grid md:grid-cols-2">
          <canvas ref={countRef} className="h-[220px] w-full" role="img" aria-label="Number of arrangements of the small blocks against the distance between the big ones: most when they touch." />
          <canvas ref={chanceRef} className="h-[220px] w-full" role="img" aria-label="Share of the time the big blocks touch against the number of small ones: the walk beside the exact count." />
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => {
            advanceSim(sim, 100);
            redraw();
          }}
          onReset={() => restart(n)}
          resetLabel="Pull them apart"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Number of small blocks"
            value={n}
            min={0}
            max={MAX_N}
            step={5}
            onValueChange={(count) => {
              setN(count);
              restart(count);
            }}
          />
          <LabeledSlider
            label="Moves tried each second"
            value={logSpeed}
            displayValue={Math.round(10 ** logSpeed).toLocaleString('en-US')}
            min={2}
            max={6}
            step={0.5}
            onValueChange={setLogSpeed}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${contact} against ${apart}`} label="places for one small block: big ones touching, and apart" tone="violet" />
          <DemoStat value={`${n === 0 ? 1 : countText(gain)} times`} label={`as many arrangements for ${n} small ones when touching`} tone="violet" />
          <DemoStat
            value={Number.isFinite(mean) ? `${fixed(100 * mean, 1)}%${Number.isFinite(error) ? ` ± ${fixed(100 * error, 1)}` : ''}` : '—'}
            label="of the time touching, so far"
          />
          <DemoStat value={`${fixed(100 * exact, 1)}%`} label="from counting every arrangement" tone="teal" />
        </div>
        <DemoCallout>
          {n === 0 ? (
            <>Alone, the big blocks touch only by chance. Now add the crowd.</>
          ) : (
            <>
              Nothing here attracts anything. But a big block keeps small ones out of a border around it, and when two borders overlap the crowd gains{' '}
              {contact - apart} places. Each of the {n} small blocks has <MathText>{sig(contact / apart, 3)}</MathText> times the choice. The picture looks more orderly with the big blocks
              together, and it has more arrangements.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            counted
          </Key>
          <Key colour={INK.measured}>earlier walks</Key>
          <Key colour={INK.accent}>this walk, ± one standard error</Key>
          <Key colour="rgba(167, 139, 250, 0.6)">a small block’s centre cannot enter here</Key>
        </Legend>
        <DemoNote>
          A lattice of {CROWD.width} × {CROWD.height} places whose opposite edges join. At each try one block is moved by one place if it fits, so all arrangements are
          visited alike. The small blocks may overlap one another, an idealisation that lets the count be exact. Real mixtures of
          large and small particles behave like this; hard spheres on their own even crystallise.
        </DemoNote>
      </DemoControls>
    </>
  );
}
