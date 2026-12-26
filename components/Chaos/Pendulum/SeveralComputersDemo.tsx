'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { energyDrift } from '@/lib/chaos/pendulums';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, PlayButtons, polyline, sci, SMALL, label, Stage, useRunning, useSimLoop, useTask } from '../shared/kit';

const SECONDS = 45;
const NAMES = { half: 'half precision, 3 digits', single: 'single precision, 7 digits', double: 'double precision, 16 digits' } as const;
const COLOURS = { half: INK.two, single: INK.crowd, double: INK.real } as const;
type Name = keyof typeof NAMES;
/** The same pendulum by the same equations on machines that keep different numbers of digits. */
export function SeveralComputersDemo() {
  const [a, setA] = useState(140);
  const [b, setB] = useState(115);
  const [t, setT] = useState(0);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const { result, busy } = useTask('machines', { start: [(a * Math.PI) / 180, (b * Math.PI) / 180, 0, 0], seconds: SECONDS }, `${a} ${b}`);
  useSimLoop((dt) => setT((v) => (v + dt > SECONDS ? 0 : v + dt)), running, box);
  const i = Math.min(SECONDS * 20, Math.floor(t * 20));
  const parts = (n: Name) => result?.runs.find((r) => r.name === n)?.parts ?? null;
  const last = parts('double');
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Four calculations of one pendulum"
          height={(w) => clamp(w * 0.5, 280, 360)}
          draw={(ctx, w, h) => {
            const n = 4;
            const R = Math.min(w / (n * 4.2), h / 5.4);
            const all = result ? [...result.runs.map((r) => ({ name: r.name, path: r.path, parts: r.parts, colour: COLOURS[r.name as Name] })), { name: 'best', path: result.best, parts: null, colour: INK.one }] : [];
            all.forEach((r, k) => {
              const [cx, cy] = [((k + 0.5) * w) / n, h / 2 - 6];
              const at = (o: number) => {
                const [p, q] = [r.path[4 * o], r.path[4 * o + 1]];
                return [cx + R * Math.sin(p), cy + R * Math.cos(p), cx + R * (Math.sin(p) + Math.sin(q)), cy + R * (Math.cos(p) + Math.cos(q))];
              };
              polyline(ctx, Array.from({ length: Math.min(i, 24) + 1 }, (_, j) => at(i - Math.min(i, 24) + j)).map((v) => [v[2], v[3]] as [number, number]), r.colour, 1.2);
              const [x1, y1, x2, y2] = at(i);
              const off = r.parts !== null && t > r.parts;
              polyline(ctx, [[cx, cy], [x1, y1], [x2, y2]], r.colour, 3.2);
              disc(ctx, x1, y1, 5, r.colour);
              disc(ctx, x2, y2, 5, r.colour);
              disc(ctx, cx, cy, 2.5, INK.text);
              label(ctx, r.name === 'best' ? 'double,' : r.name, cx, h - 34, r.colour, 'center', SMALL);
              label(ctx, r.name === 'best' ? 'half steps' : off ? 'gone astray' : 'in step', cx, h - 19, off ? INK.limit : INK.dim, 'center', SMALL);
            });
            if (!all.length) label(ctx, 'working it out …', w / 2, h / 2, INK.dim, 'center');
          }}
        />
        <Stage
          label="When each calculation leaves the most careful one"
          height={() => 150}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, SECONDS], y: [0, 3], xTicks: [0, 10, 20, 30, 40], xName: 'seconds; each bar ends when the calculation goes astray', left: 14, top: 10 });
            result?.runs.forEach((r, k) => {
              const [y0, y1] = [c.Y(3 - k - 0.15), c.Y(2 - k + 0.15)];
              ctx.fillStyle = COLOURS[r.name as Name];
              ctx.fillRect(c.left, y0, c.X(r.parts ?? SECONDS) - c.left, y1 - y0);
            });
            c.upright(t, INK.theory, []);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          {(Object.keys(NAMES) as Name[]).map((n) => <Key key={n} colour={COLOURS[n]}>{NAMES[n]}</Key>)}
          <Key colour={INK.one}>double precision with half the step</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(0)} resetLabel="Let go again" />
        <LabeledSlider label="Upper arm at release" value={a} min={0} max={180} step={1} displayValue={`${a}°`} onValueChange={(v) => { setA(v); setT(0); }} />
        <LabeledSlider label="Lower arm at release" value={b} min={0} max={180} step={1} displayValue={`${b}°`} onValueChange={(v) => { setB(v); setT(0); }} />
        <div className="grid grid-cols-3 gap-3">
          {(Object.keys(NAMES) as Name[]).map((n) => <DemoStat key={n} value={!result ? '…' : parts(n) === null ? `over ${SECONDS} s` : `${fmt(parts(n)!, 1)} s`} label={`${n}: in step for`} />)}
        </div>
        <Callout>
          {!result || busy
            ? 'Working out the same swing four times.'
            : last !== null
              ? `After ${fmt(last, 0)} seconds even the two sixteen-digit calculations disagree. From then on, none of these pictures shows where this pendulum would really be, although each looks perfectly natural.`
              : parts('single') === null
                ? 'This swing is gentle, and all the longer calculations agree to the end. Let the arms go from higher up.'
                : `The two sixteen-digit calculations still agree after ${SECONDS} seconds, so they can be trusted this far. With seven digits the trust ran out after ${fmt(parts('single')!, 0)} seconds.`}
          {result && !busy ? ` Energy is no alarm bell: the double-precision run keeps it to within ${sci(energyDrift(result.runs[2].path), 0)} of its value all the way.` : ''}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
