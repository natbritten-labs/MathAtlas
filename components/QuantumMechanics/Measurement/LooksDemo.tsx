'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { averages, makeLine, makeStepper, normalise, packet, type Wave } from '@/lib/quantum-mechanics/line';
import { cumulative, draw, gaussian, makeRandom } from '@/lib/quantum-mechanics/random';
import { look } from '@/lib/quantum-mechanics/zeno';
import { CanvasBox, DemoCallout, INK, Key, Legend, PhaseKey, PlayButtons, disc, drawAxes, drawPhaseArea, fmt, line, makePlot, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** Look at where an electron is, again and again, and let the wave spread between looks. */

const HALF = 10;
const grid = makeLine(-HALF, HALF, 800, () => 0);
const DT = 0.02;
const step = makeStepper(grid, DT);
/** The record of the lower picture: one column of |ψ|² every so often. */
const EVERY = 0.4;
const SPAN = 80;
const ROWS = 100;

interface Look {
  t: number;
  x: number;
  before: number;
}
interface Run {
  wave: Wave;
  t: number;
  columns: { t: number; d: Float32Array }[];
  looks: Look[];
  since: number;
  rand: () => number;
}
const column = (w: Wave) => {
  const d = new Float32Array(ROWS);
  const per = grid.x.length / ROWS;
  for (let i = 0; i < grid.x.length; i++) d[Math.floor(i / per)] += ((w.re[i] ** 2 + w.im[i] ** 2) * grid.h * ROWS) / (2 * HALF);
  return d;
};
const fresh = (seed: number): Run => {
  const wave = packet(grid, 0, 1.2, 0);
  return { wave, t: 0, columns: [{ t: 0, d: column(wave) }], looks: [], since: 0, rand: makeRandom(seed) };
};
function advance(run: Run, time: number) {
  const n = Math.max(1, Math.round(time / DT));
  for (let i = 0; i < n; i++) {
    step(run.wave);
    run.t += DT;
    if (run.t - run.columns[run.columns.length - 1].t >= EVERY) run.columns.push({ t: run.t, d: column(run.wave) });
  }
  while (run.columns.length > 2 && run.columns[1].t < run.t - SPAN) run.columns.shift();
  while (run.looks.length > 1 && run.looks[0].t < run.t - SPAN) run.looks.shift();
}
function takeLook(run: Run, resolution: number) {
  const { wave, rand } = run;
  const p = new Float64Array(grid.x.length);
  for (let i = 0; i < p.length; i++) p[i] = wave.re[i] ** 2 + wave.im[i] ** 2;
  const before = averages(grid, wave).dx;
  // A place drawn from |ψ|², read with an instrument that blurs it.
  const reading = grid.x[draw(cumulative(p), rand)] + resolution * gaussian(rand);
  look(grid.x, wave, reading, resolution);
  normalise(wave, grid.h);
  run.looks.push({ t: run.t, x: reading, before });
  run.columns.push({ t: run.t + 1e-6, d: column(wave) });
}
/** The opening picture: two looks already taken. */
const opening = () => {
  const r = fresh(12);
  advance(r, 12);
  takeLook(r, 0.4);
  advance(r, 14);
  takeLook(r, 0.4);
  advance(r, 4);
  return r;
};

export function LooksDemo() {
  const palette = usePalette();
  const [resolution, setResolution] = useState(0.4);
  const [running, setRunning] = useState(true);
  const [auto, setAuto] = useState(false);
  const run = useRef<Run | null>(null);
  run.current ??= opening();
  const [now, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const seed = useRef(100);
  const image = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    image.current = document.createElement('canvas');
    redraw();
  }, [redraw]);

  useSimLoop(
    (dt) => {
      const r = run.current!;
      advance(r, Math.min(dt, 0.05) * 6);
      if (auto && r.t - (r.looks[r.looks.length - 1]?.t ?? 0) >= 6) takeLook(r, resolution);
      redraw();
    },
    running,
    box,
  );

  const r = run.current;
  const avg = averages(grid, r.wave);
  const last = r.looks[r.looks.length - 1];
  const prior = r.looks[r.looks.length - 2];

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.46;
      const pad = { left: 46, right: 14, top: 12, bottom: 26 };
      const p = makePlot(w, top, [-HALF, HALF], [0, 1.1], pad);
      drawAxes(ctx, p, [-8, -4, 0, 4, 8], [0, 0.5, 1], { yLabel: 'chance per nm', fmtX: tick });
      drawPhaseArea(ctx, p, grid.x, r.wave, palette);
      if (last && r.t - last.t < 6) {
        const x = p.x(last.x);
        line(ctx, x, p.top, x, p.top + p.height, INK.data, 1.5, [4, 4]);
        disc(ctx, x, p.top + 8, 5, INK.data);
      }
      ctx.save();
      ctx.translate(0, top);
      const t1 = Math.max(SPAN, r.t);
      const q = makePlot(w, h - top, [-HALF, HALF], [t1, t1 - SPAN], { ...pad, top: 6, bottom: 42 });
      const c = image.current;
      const g = c?.getContext('2d');
      if (c && g) {
        const H = SPAN / EVERY;
        c.width = ROWS;
        c.height = H;
        const img = g.createImageData(ROWS, H);
        r.columns.forEach(({ t, d }, i) => {
          const a = Math.max(0, Math.floor((t - t1 + SPAN) / EVERY));
          const b = Math.min(H, Math.ceil(((r.columns[i + 1]?.t ?? r.t) - t1 + SPAN) / EVERY));
          for (let y = a; y < b; y++)
            for (let x = 0; x < ROWS; x++) {
              const v = Math.min(1, Math.sqrt(d[x] / 0.8));
              const k = 4 * (y * ROWS + x);
              img.data[k] = 10 + 42 * v;
              img.data[k + 1] = 10 + 201 * v;
              img.data[k + 2] = 26 + 127 * v;
              img.data[k + 3] = 255;
            }
        });
        g.putImageData(img, 0, 0);
        ctx.drawImage(c, q.left, q.top, q.width, q.height);
      }
      drawAxes(ctx, q, [-8, -4, 0, 4, 8], [0, 20, 40, 60, 80].map((v) => v + 20 * Math.ceil((t1 - SPAN) / 20)).filter((v) => v <= t1), { xLabel: 'position (nm)', yLabel: 'time (fs)', fmtX: tick });
      for (const l of r.looks) if (l.t >= t1 - SPAN) disc(ctx, q.x(l.x), q.y(l.t), 4.5, INK.data);
      ctx.restore();
    },
    [now, palette, last],
  );

  const gap = last && prior ? last.t - prior.t : Infinity;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[460px] w-full" role="img" aria-label={`The wave of an electron ${fmt(r.t, 0)} femtoseconds in, spread over ${fmt(avg.dx, 2)} nanometres${last ? `; last seen at ${fmt(last.x, 1)} nanometres` : ''}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons
          running={running}
          onToggle={() => setRunning(!running)}
          onReset={() => {
            run.current = fresh(++seed.current);
            redraw();
          }}
        >
          <ActionButton
            primary
            onClick={() => {
              takeLook(run.current!, resolution);
              redraw();
            }}
          >
            Look now
          </ActionButton>
          <ToggleButton pressed={auto} onPressedChange={setAuto}>
            Look every 6 fs
          </ToggleButton>
        </PlayButtons>
        <LabeledSlider label="Sharpness of a look" value={resolution} displayValue={`± ${fmt(resolution, 2)} nm`} min={0.15} max={2} step={0.05} onValueChange={setResolution} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(avg.dx, 2)} nm`} label="spread of the wave now" />
          <DemoStat value={`${fmt(avg.dk, 2)} /nm`} label="spread of its wave number" />
          <DemoStat value={last ? `${fmt(last.x, 1)} nm` : '—'} label="last place seen" tone="rose" />
        </div>
        <DemoCallout>
          {!last ? (
            <>No one has looked yet, and the wave spreads undisturbed. It says where the electron is likely to be found. Look.</>
          ) : gap < 1 ? (
            <>Two looks in quick succession, {fmt(Math.abs(last.x - prior!.x), 2)} nm apart, about as well as looks this sharp can agree. The first one left a narrow wave, and it had no time to spread.</>
          ) : (
            <>
              That look found the electron near {fmt(last.x, 1)} nm. The wave had a spread of {fmt(last.before, 1)} nm; it was left narrow, and is spreading again. {resolution < 0.3 ? 'So sharp a look leaves a wide range of momenta, so it spreads fast.' : resolution > 1.2 ? 'A blurred look narrows the wave only a little.' : 'Look again at once and you will find it in nearly the same place. Wait, and you may not.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey />
          <Key colour={INK.data} dot>where a look found it</Key>
          <Key colour={INK.prob}>chance, in the record below (time runs down)</Key>
        </Legend>
        <DemoNote>A free electron between two walls 20 nm apart. A look of limited sharpness multiplies ψ by a Gaussian window about the reading, the standard model of an imperfect position measurement, and the reading is drawn from |ψ|² with the same blur.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
