'use client';

import { useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { gaussian, hotFace, leapInCube } from '@/lib/pdes/laplace';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, PlayButtons, sci, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const MOST = 20000;
/** A cube with one hot face, in as many dimensions as you like. Grids give up at once; walkers hardly notice. */
export function ManyDimensionsDemo() {
  const [d, setD] = useState(12);
  const [x, setX] = useState(0.5);
  const [running, setRunning] = useRunning();
  const rng = useRef(makeRng(8));
  const run = useRef({ key: '', count: 0, hits: 0, truth: 0, history: [] as [number, number][] });
  const key = `${d}|${x}`;
  if (run.current.key !== key) run.current = { key, count: 0, hits: 0, truth: hotFace(d, x), history: [] };
  const [, redraw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const send = (budget: number) => {
    const s = run.current;
    const start = new Float64Array(d);
    start[0] = x;
    const g = gaussian(rng.current.uniform);
    const until = performance.now() + budget;
    do {
      for (let k = 0; k < 4 && s.count < MOST; k++) {
        s.count++;
        if (leapInCube(start, g)[0] > 1 - 1e-9) s.hits++;
        if (s.count < 40 || s.count % Math.ceil(s.count / 80) === 0) s.history.push([s.count, s.hits / s.count]);
      }
    } while (s.count < MOST && performance.now() < until);
  };
  useSimLoop(() => {
    if (run.current.count >= MOST) return;
    send(6);
    redraw((k) => k + 1);
  }, running, box);
  const s = run.current;
  const mean = s.count ? s.hits / s.count : 0;
  const doubt = Math.sqrt(Math.max(1e-9, s.truth * (1 - s.truth)) / Math.max(1, s.count));
  const top = clamp(s.truth * 2.4, 0.02, 1);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`Share of walkers that leave through the hot face, after ${s.count}`}
          height={(w) => clamp(w * 0.45, 230, 340)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [1, MOST], y: [0, top], logX: true, xTicks: [1, 10, 100, 1000, 10000], yTicks: [0, 0.5 * top, top], yText: (v) => fmt(v, top < 0.1 ? 3 : 2), xName: 'walkers', yName: 'temperature at the point' });
            const band = Array.from({ length: 60 }, (_, i) => MOST ** (i / 59));
            const e = (n: number) => 2 * Math.sqrt((s.truth * (1 - s.truth)) / n);
            c.inside(() => {
              ctx.fillStyle = 'rgba(248, 250, 252, 0.08)';
              ctx.beginPath();
              band.forEach((n, i) => (i ? ctx.lineTo(c.X(n), c.Y(s.truth + e(n))) : ctx.moveTo(c.X(n), c.Y(s.truth + e(n)))));
              [...band].reverse().forEach((n) => ctx.lineTo(c.X(n), c.Y(s.truth - e(n))));
              ctx.fill();
            });
            c.level(s.truth, INK.exact, [6, 5], 1.6);
            c.curve([...s.history, [Math.max(1, s.count), mean]], INK.other, 2.6);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.other}>average of the walkers</Key>
          <Key colour={INK.exact} dashed>exact answer</Key>
          <Key colour="rgba(248,250,252,.4)" dot>where 95% of all runs should lie</Key>
        </Legend>
        <LabeledSlider label="Dimensions" value={d} min={1} max={50} step={1} onValueChange={setD} />
        <LabeledSlider label="How near the hot face the point is" value={x} min={-0.9} max={0.95} step={0.05} displayValue={x === 0 ? 'in the middle' : fmt(x, 2)} onValueChange={setX} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { run.current.key = ''; redraw((k) => k + 1); }} resetLabel="Start again" />
        <Stats>
          <DemoStat value={s.count ? `${fmt(mean, 3)} ± ${fmt(doubt, 3)}` : '…'} label={`from ${s.count} walkers`} />
          <DemoStat value={fmt(s.truth, 4)} label={x === 0 ? `exact: one face in ${2 * d}, so 1/${2 * d}` : 'exact, as an integral'} />
          <DemoStat value={d < 7 ? String(9 ** d) : sci(9 ** d, 0)} label="unknowns on a grid with nine points along each edge" />
        </Stats>
        <Callout>
          {d === 1
            ? 'One dimension: a rod with a hot end and a cold end, and the temperature is a straight line between them.'
            : d <= 3
              ? 'So few dimensions are easy for a grid, which gives the temperature everywhere at once. Now add more.'
              : d < 20
                ? 'The grid is already in trouble. The walkers need a little longer for each walk, and no more of them than before.'
                : 'No computer will ever hold that grid. The walkers still give two digits within seconds, though only at the one point you ask about.'}
        </Callout>
        <DemoNote>One face of the cube is held at 1 and all others at 0. The error of an average falls as one over the root of the number of walkers, whatever the dimension. The demo stops at {MOST.toLocaleString('en-US')} walkers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
