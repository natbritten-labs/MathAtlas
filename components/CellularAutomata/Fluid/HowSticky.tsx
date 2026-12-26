'use client';

import React, { useMemo, useRef, useState } from 'react';
import { fillGas, newGas, reynolds, rowDrift, stepGas, viscosity } from '@/lib/cellular-automata/gas';
import { mulberry } from '@/lib/cellular-automata/random';
import { Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, LabeledSlider, Legend, PlayButtons, Stats, count, drawCells, rgb, share, useCanvas, useSimLoop, useTick, type Series } from '../shared/Kit';

const [W, H] = [400, 96];
const U = 0.25;
const K = (2 * Math.PI) / H;
const DEEP = Math.sqrt(3) / 2;
const EVERY = 25;
const LAST = 2400;
const [EAST, WEST] = [rgb(INK.live), rgb(INK.other)];

export function HowSticky() {
  const [d, setD] = useState(0.28);
  const [again, setAgain] = useState(0);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const [table, setTable] = useState<[number, number][]>([]);
  const tag = [d, again].join();
  const make = () => {
    const g = newGas('hexagon', W, H);
    fillGas(g, d, (_, y) => [U * Math.sin(K * y), 0], mulberry(5 + again));
    return { tag, g, seen: [] as { t: number; amplitude: number }[], rows: rowDrift(g), saved: false };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  const read = () => {
    let a = 0;
    r.rows = rowDrift(r.g);
    r.rows.forEach((v, y) => (a += v * Math.sin(K * y)));
    r.seen.push({ t: r.g.step, amplitude: (2 * a) / H });
  };
  const over = r.g.step >= LAST;
  useSimLoop(
    () => {
      const until = performance.now() + 9;
      if (!r.seen.length) read();
      while (performance.now() < until && r.g.step < LAST) {
        stepGas(r.g);
        if (r.g.step % EVERY === 0) read();
      }
      if (r.g.step >= LAST && !r.saved) {
        r.saved = true;
        const v = viscosity('hexagon', r.seen, H);
        if (v !== null) setTable((t) => [...t.filter((p) => p[0] !== d), [d, v] as [number, number]].sort((a, b) => a[0] - b[0]));
      }
      redraw();
    },
    running && !over,
    box,
  );
  const nu = viscosity('hexagon', r.seen, H);
  const start = r.seen[0]?.amplitude ?? U;
  const k = K / DEEP;
  const series: Series[] = [
    { points: r.seen.filter((p) => p.amplitude > 0.003).map((p) => [p.t, p.amplitude]), colour: INK.live, dots: true, width: 2.6 },
    ...(nu ? [{ points: [[0, start], [LAST, start * Math.exp(-nu * k * k * LAST)]] as [number, number][], colour: INK.exact, dash: [5, 5], width: 1.5 }] : []),
  ];
  const ref = useCanvas(
    (ctx, w, h) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      drawCells(ctx, 1, H, (y, data, at) => {
        const v = Math.max(-1, Math.min(1, r.rows[y] / U));
        const c = v > 0 ? EAST : WEST;
        for (let i = 0; i < 3; i++) data[at + i] = 14 + (c[i] - 14) * Math.abs(v) * 0.75;
      }, { x: 0, y: 0, w, h }, true);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let y = 0; y < H; y++) ctx.lineTo(w / 2 + (r.rows[y] / U) * w * 0.38, ((y + 0.5) / H) * h);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
    },
    [tick, tag],
  );
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas ref={ref} role="img" aria-label="Two streams in opposite directions, and their speed at every height" className="block w-full" style={{ height: 210, background: INK.background }} />
        <Chart label="Speed of the streams against time on a logarithmic scale" redraw={[tick, tag].join()} logY x={[0, LAST]} y={[0.001, 0.5]} height={240} xName="steps" yName="speed of the streams, cells per step" series={series} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.live}>first stream, and the measured speed</Key>
          <Key colour={INK.other}>stream the other way</Key>
          <Key colour={INK.exact} dashed>best straight line</Key>
        </Legend>
        <LabeledSlider label="How full each direction is" min={0.06} max={0.44} step={0.02} value={d} displayValue={share(d)} onValueChange={(v) => { setD(+v.toFixed(2)); setRunning(true); }} />
        <PlayButtons running={running && !over} onToggle={() => { if (over) { setAgain(again + 1); setRunning(true); } else setRunning(!running); }} onReset={() => { setAgain(again + 1); setRunning(true); }} resetLabel="Measure again" />
        <Stats>
          <DemoStat value={nu === null ? '–' : nu.toFixed(3)} label={over ? 'viscosity measured' : 'viscosity so far'} />
          <DemoStat value={nu ? count(Math.round(reynolds(d, 0.35, 90, nu))) : '–'} label="Reynolds number of the disc above at wind 0.35" />
          <DemoStat value={count(r.g.step)} label="steps" />
        </Stats>
        {table.length > 1 && (
          <p className="text-sm text-muted-foreground">Measured so far: {table.map(([a, v]) => `${v.toFixed(3)} at ${share(a)}`).join(', ')}.</p>
        )}
        <DemoCallout>
          {!nu
            ? 'Particles wander from one stream into the other and carry their motion with them. Wait for the first readings.'
            : over
              ? `The speed fell along a straight line on this scale, as in a real fluid, and its slope gives the viscosity: ${nu.toFixed(3)}. ${table.length < 2 ? 'Now change how full the gas is.' : 'A thin gas is stickier, because a particle flies far before it collides and so carries its motion further.'}`
              : 'The two streams rub against each other and slow down together. No friction was put into the rule.'}
        </DemoCallout>
        <DemoNote>{count(W * H)} cells with their edges joined. Units are cells and steps. The last readings of a run are mostly noise, so the line is fitted to the first part.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
