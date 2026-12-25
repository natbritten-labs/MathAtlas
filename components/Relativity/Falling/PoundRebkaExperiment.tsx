'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { DRIVE, passes, shiftFromCounts, SHIFT_PER_DEGREE, TOWER, towerShift } from '@/lib/relativity/cabin';
import { absorption, IRON_HALF_WIDTH } from '@/lib/relativity/experiments';
import { C } from '@/lib/relativity/constants';
import { arrow, BOLD, Callout, disc, drawAxes, drawCurve, fmt, INK, Key, label, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

/** Gamma rays counted in each hour, spread over both speeds of the source. */
const PER_HOUR = 1.6e7;
type Counts = { plus: number; minus: number };
interface Run {
  hours: number;
  down: Counts;
  up: Counts;
  seed: number;
  trace: [number, number, number][];
}
const NONE: Run = { hours: 0, down: { plus: 0, minus: 0 }, up: { plus: 0, minus: 0 }, seed: 7, trace: [] };
/** Two independent normal deviates from a seed, and the next seed. */
function deviates(seed: number): [number, number, number] {
  const next = (s: number) => (Math.imul(s, 1664525) + 1013904223) >>> 0;
  const s1 = next(seed);
  const s2 = next(s1);
  const r = Math.sqrt(-2 * Math.log((s1 + 1) / 4294967297));
  const a = (2 * Math.PI * s2) / 4294967296;
  return [r * Math.cos(a), r * Math.sin(a), next(s2)];
}
const E15 = 1e15;

const truth = towerShift(TOWER);
/** Gravity changes sign when the experiment is turned over; the effect of temperature does not. */
const lineShift = (way: 'down' | 'up', cold: number) => (way === 'down' ? truth : -truth) + cold * SHIFT_PER_DEGREE;
function count(r: Run, hours: number, way: 'down' | 'up', cold: number): Run {
  const n = (PER_HOUR * hours) / 2;
  const [p, m] = passes(lineShift(way, cold));
  const [a, b, seed] = deviates(r.seed);
  const next = { ...r, hours: r.hours + hours, seed, [way]: { plus: r[way].plus + n * p + a * Math.sqrt(n * p), minus: r[way].minus + n * m + b * Math.sqrt(n * m) } };
  const e = estimate(next);
  if (e) next.trace = [...r.trace.slice(-240), [next.hours, e.value, e.error]];
  return next;
}
/** The first view: a day's counting in one direction, already done. */
function firstDay(): Run {
  let r = NONE;
  for (let i = 0; i < 48; i++) r = count(r, 0.5, 'down', 1);
  return r;
}

/** Weigh light in a tower: the shift is a few parts in 10^15, dug out by counting and by turning the experiment over. */
export function PoundRebkaExperiment() {
  const box = useRef<HTMLDivElement>(null);
  const [way, setWay] = useState<'down' | 'up'>('down');
  const [cold, setCold] = useState(1);
  const [run, setRun] = useState(firstDay);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [moving] = useRunning();
  useSimLoop((dt) => {
    setT((v) => v + dt);
    if (running) setRun((r) => (r.hours >= 400 ? r : count(r, Math.min(0.1, dt) * 14, way, cold)));
    if (running && run.hours >= 400) setRunning(false);
  }, running || moving, box);
  const est = estimate(run);
  const both = run.down.plus > 0 && run.up.plus > 0;
  const reset = (c = cold) => { setCold(c); setRun(NONE); setRunning(false); };
  const drive = Math.sin(t * 3);
  const mu = (f: number) => f * C * 1e6;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The tower, 22.5 metres">
            <Stage
              label="Gamma rays travelling through the tower between an iron source and an iron absorber"
              height={() => 330}
              draw={(ctx, w, h) => {
                const top = 40;
                const bottom = h - 44;
                const c = w * 0.42;
                line(ctx, c - 34, top - 12, c - 34, bottom + 12, INK.axis, 2);
                line(ctx, c + 34, top - 12, c + 34, bottom + 12, INK.axis, 2);
                const src = way === 'down' ? top : bottom;
                const abs = way === 'down' ? bottom : top;
                const dir = way === 'down' ? 1 : -1;
                const y0 = src + drive * 6;
                for (let k = 0; k < 6; k++) {
                  const f = (t * 0.3 + k / 6) % 1;
                  const y = src + dir * f * Math.abs(abs - src);
                  polyline(ctx, Array.from({ length: 21 }, (_, i) => [c + 5 * Math.sin(i * 1.3 + 9 * t), y + (i - 10) * 1.2]), INK.light, 1.8);
                }
                ctx.fillStyle = INK.mass;
                ctx.fillRect(c - 24, y0 - 7, 48, 14);
                ctx.fillStyle = INK.home;
                ctx.fillRect(c - 24, abs - 5, 48, 10);
                label(ctx, 'source, driven', c + 44, y0 - 3, INK.mass, 'left', SMALL);
                label(ctx, 'up and down', c + 44, y0 + 11, INK.mass, 'left', SMALL);
                label(ctx, 'iron absorber', c + 44, abs - 3, INK.home, 'left', SMALL);
                label(ctx, 'and counter', c + 44, abs + 11, INK.home, 'left', SMALL);
                arrow(ctx, c - 52, src + dir * 40, c - 52, src + dir * 90, INK.light, 2.5);
                label(ctx, way === 'down' ? 'falling light gains' : 'climbing light loses', w / 2, h - 10, INK.light, 'center', SMALL);
              }}
            />
          </Panel>
          <Panel title="How much the iron swallows" tone={INK.home}>
            <Stage
              label="The absorption line and the two working points on its flanks"
              height={() => 330}
              draw={(ctx, w, h) => {
                const V = 420;
                const p = makePlot(w, h, [-V, V], [0.66, 1.02], { left: 46, right: 14, top: 30, bottom: 44 });
                drawAxes(ctx, p, [-400, -200, 0, 200, 400], [0.7, 0.8, 0.9, 1], { xLabel: 'speed of the source, millionths of a metre a second', fmtY: (v) => `${Math.round(100 * v)}%` });
                label(ctx, 'gets through', 8, 13, INK.dim, 'left', SMALL);
                const s = lineShift(way, cold);
                drawCurve(ctx, p, Array.from({ length: 141 }, (_, i) => -V + (2 * V * i) / 140).map((v) => [v, 1 - absorption(v / 1e6 / C + s)]), INK.home, 2.6);
                for (const d of [-1, 1]) {
                  const v = mu(DRIVE) * d;
                  disc(ctx, p.x(v), p.y(1 - absorption(DRIVE * d + s)), 6, d * drive > 0.2 ? INK.mass : 'rgba(251,146,60,0.45)');
                }
                label(ctx, 'line half-width:', p.x(0), p.y(0.96), INK.text, 'center', SMALL);
                label(ctx, `${fmt(IRON_HALF_WIDTH / truth, 0)} times the shift sought`, p.x(0), p.y(0.96) + 15, INK.text, 'center', SMALL);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="The estimate of the shift with its error bar as counting goes on"
          height={() => 250}
          draw={(ctx, w, h) => {
            const X = Math.max(60, Math.ceil(run.hours / 60) * 60);
            const p = makePlot(w, h, [0, X], [-6, 10], { left: 46, right: 14, top: 28, bottom: 40 });
            drawAxes(ctx, p, [0, X / 4, X / 2, (3 * X) / 4, X], [-5, 0, 5, 10], { xLabel: 'hours of counting' });
            label(ctx, 'shift found, parts in 10¹⁵', 8, 13, INK.dim, 'left', SMALL);
            line(ctx, p.left, p.y(truth * E15), p.left + p.width, p.y(truth * E15), INK.exact, 2, [7, 5]);
            line(ctx, p.left, p.y(0), p.left + p.width, p.y(0), INK.old, 1.5);
            label(ctx, 'Einstein', p.left + p.width - 6, p.y(truth * E15) - 10, INK.exact, 'right', BOLD);
            label(ctx, 'if light had no weight', p.left + p.width - 6, p.y(0) + 11, INK.old, 'right', SMALL);
            ctx.save();
            ctx.beginPath();
            ctx.rect(p.left, p.top, p.width, p.height);
            ctx.clip();
            run.trace.forEach(([hours, v, e], i) => {
              if (i % 3 && i !== run.trace.length - 1) return;
              const last = i === run.trace.length - 1;
              line(ctx, p.x(hours), p.y((v + e) * E15), p.x(hours), p.y((v - e) * E15), last ? INK.data : INK.dataSoft, last ? 2.5 : 1.2);
              if (last) disc(ctx, p.x(hours), p.y(v * E15), 5, INK.data);
            });
            ctx.restore();
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data}>your measurement and its error</Key>
          <Key colour={INK.exact} dashed>gh/c²</Key>
        </Legend>
        <OptionGroup aria-label="Direction of the light" value={way} onValueChange={setWay} options={[{ value: 'down', label: 'Source at the top' }, { value: 'up', label: 'Source at the bottom' }]} />
        <LabeledSlider label="Source colder than absorber by" value={cold} min={-2} max={2} step={0.1} displayValue={`${fmt(cold, 1)} °C`} onValueChange={(v) => reset(v)} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => reset()} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={est ? `${fmt(est.value * E15, 2)} ± ${fmt(est.error * E15, 2)}` : '–'} label={both ? 'half the difference, down and up, parts in 10¹⁵' : 'one direction only, parts in 10¹⁵'} tone="rose" />
          <DemoStat value={fmt(truth * E15, 2)} label="predicted for 22.5 metres" />
          <DemoStat value={`${fmt(mu(truth), 2)} µm/s`} label="source speed that would make up for it" />
        </div>
        <Callout>
          {!est ? (
            <>Press play and count gamma rays with the source at the top. Then put the source at the bottom and count again.</>
          ) : !both ? (
            <>
              {Math.abs(cold) < 0.05 ? 'So far so good, but how do you know that nothing else shifts the line?' : `You find ${fmt(est.value * E15, 1)} and expected ${fmt(truth * E15, 1)}. A difference of ${fmt(Math.abs(cold), 1)} °C shifts the line as well, because warmer iron atoms jiggle faster and their clocks run slower.`} Turn the experiment over: {way === 'down' ? 'source at the bottom' : 'source at the top'}.
            </>
          ) : (
            <>
              Upside down, gravity’s part changes sign and everything else stays. Half the difference is {fmt(est.value * E15, 2)} ± {fmt(est.error * E15, 2)}. {est.error * E15 > 0.6 ? 'Count longer to shrink the error.' : Math.abs(est.value) > 3 * est.error ? 'Light that falls does gain, and by the right amount.' : 'Keep counting until the bar clears zero.'}
            </>
          )}
        </Callout>
        <DemoNote>
          A simulation with the real tower and the real line width; the counting rate is chosen for patience. R. V. Pound and G. A. Rebka measured 1.05 ± 0.10 of the prediction at Harvard in 1960, and Pound and J. L. Snider 0.9990 ± 0.0076 in 1965.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
function estimate(r: Run): { value: number; error: number } | null {
  const [d, u] = [r.down, r.up].map((c) => (c.plus > 0 ? shiftFromCounts(c.plus, c.minus) : null));
  if (d && u) return { value: (d.shift - u.shift) / 2, error: Math.hypot(d.error, u.error) / 2 };
  if (d) return { value: d.shift, error: d.error };
  if (u) return { value: -u.shift, error: u.error };
  return null;
}
