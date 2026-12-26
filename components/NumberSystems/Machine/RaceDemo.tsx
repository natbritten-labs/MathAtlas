'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { RACES } from '@/lib/number-systems/machine';
import { Callout, chart, clamp, fade, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Row, Rows, sgn, Stage, useSimLoop } from '../shared/kit';

const MOST: Record<string, number> = { muller: 30, fourfold: 30, tenths: 60 };
const VIEW: Record<string, { y: [number, number]; ticks: number[] }> = { muller: { y: [0, 110], ticks: [0, 6, 25, 50, 75, 100] }, fourfold: { y: [-2, 2], ticks: [-2, -1, 0, 1, 2] }, tenths: { y: [0, 6.2], ticks: [0, 2, 4, 6] } };
const say = (v: number) => (!Number.isFinite(v) ? 'no bound' : Math.abs(v) >= 1e6 ? sgn(v.toExponential(2)).replace(/e\+?(−?\d+)/, (_, e: string) => ` × 10^${e}`) : sgn(Number(v.toFixed(12))));
const ups = (e: number) => `10${[...String(e)].map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')}`;
export function RaceDemo() {
  const [id, setId] = useState('muller');
  const [n, setN] = useState(14);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const due = useRef(0);
  const race = RACES.find((r) => r.id === id)!;
  const most = MOST[id];
  const rows = useMemo(() => race.rows(most), [race, most]);
  useSimLoop((dt) => { due.current += dt * 5; if (due.current < 1) return; due.current = 0; if (n >= most) setRunning(false); else setN(n + 1); }, running, box);
  const shown = rows.slice(0, n + 1);
  const now = rows[Math.min(n, rows.length - 1)];
  const v = VIEW[id];
  const [lo, hi] = v.y;
  const width = now.high - now.low;
  const err = Math.abs(now.double - now.exact);
  const inside = now.exact >= now.low && now.exact <= now.high;
  const xTicks = id === 'tenths' ? [0, 10, 20, 30, 40, 50, 60] : [0, 5, 10, 15, 20, 25, 30];
  const useless = !Number.isFinite(width) || width > Math.abs(now.exact);
  const first = rows.find((r) => Math.abs(r.double - r.exact) > Math.abs(r.exact) * 0.01);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The value after n steps">
          <Stage
            canvasRef={box}
            height={() => 300}
            label={`After ${n} steps: doubles say ${say(now.double)}, exact fractions say ${say(now.exact)}, intervals say between ${say(now.low)} and ${say(now.high)}.`}
            draw={(ctx, w, h) => {
              const p = chart(ctx, w, h, { x: [0, most], y: v.y, xTicks, yTicks: v.ticks, yText: (t) => sgn(t), xName: 'steps', yName: 'value' });
              const cap = (t: number) => clamp(t, lo - (hi - lo), hi + (hi - lo));
              p.inside(() => {
                ctx.beginPath();
                shown.forEach((r, i) => { const y = p.Y(cap(r.high)); if (i) ctx.lineTo(p.X(r.n), y); else ctx.moveTo(p.X(r.n), y); });
                shown.slice().reverse().forEach((r) => ctx.lineTo(p.X(r.n), p.Y(cap(r.low))));
                ctx.closePath();
                ctx.fillStyle = fade(INK.one, 0.25);
                ctx.fill();
              });
              p.curve(shown.map((r) => [r.n, cap(r.exact)]), INK.good, 5);
              p.curve(shown.map((r) => [r.n, cap(r.double)]), INK.two, 2.2);
              shown.forEach((r) => { if (r.double >= lo && r.double <= hi) p.dot(r.n, r.double, INK.two, 3.2); });
            }}
          />
        </Panel>
        <Panel title="How many digits are wrong">
          <Stage
            height={() => 300}
            label={`Error of the doubles ${err.toExponential(1)}, width of the interval ${Number.isFinite(width) ? width.toExponential(1) : 'without bound'}`}
            draw={(ctx, w, h) => {
              const p = chart(ctx, w, h, { x: [0, most], y: [-18, 3], xTicks, yTicks: [-18, -15, -12, -9, -6, -3, 0, 3], yText: ups, xName: 'steps', yName: 'size of the error', left: 46 });
              const lg = (e: number) => clamp(Math.log10(Math.max(1e-18, e)), -18, 9);
              p.curve(shown.map((r) => [r.n, lg(Number.isFinite(r.high - r.low) ? r.high - r.low : 1e9)]), INK.one, 2.5, [6, 4]);
              p.curve(shown.map((r) => [r.n, lg(Math.abs(r.double - r.exact))]), INK.two, 2.5);
              p.dot(now.n, lg(err), INK.two, 5);
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.good}>exact fractions</Key>
        <Key colour={INK.two}>ordinary doubles, and their error</Key>
        <Key colour={INK.one}>intervals that cannot miss, and their width</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Calculation" value={id} onValueChange={(r) => { setId(r); setRunning(false); setN(r === 'tenths' ? 40 : 14); }} options={RACES.map((r) => ({ value: r.id, label: r.name }))} />
        <p className="text-sm"><strong>The rule.</strong> {race.rule} {race.about}</p>
        <PlayButtons running={running} onToggle={() => { if (n >= most) setN(0); setRunning(!running); }} onReset={() => { setRunning(false); setN(0); }} resetLabel="From the start" />
        <LabeledSlider label="Steps" value={Math.min(n, most)} min={0} max={most} onValueChange={(k) => { setRunning(false); setN(k); }} />
        <Rows>
          <Row name="double says">{say(now.double)}</Row>
          <Row name="interval says">{Number.isFinite(width) ? <>between {say(now.low)} and {say(now.high)}</> : 'no bound any more: it had to divide by an interval that contains 0'}</Row>
          <Row name="the truth">{say(now.exact)}, from an exact fraction whose bottom has {now.digits} {now.digits === 1 ? 'digit' : 'digits'}</Row>
        </Rows>
        <Callout tone={first && n >= first.n ? 'rose' : 'emerald'}>
          {id === 'tenths' ? <>The errors only add up here. After {n} steps the double is off by {err === 0 ? 'nothing at all' : <>about {err.toPrecision(1).replace(/e([-+]\d+)/, (_, e: string) => ` × ${ups(Number(e))}`)}</>}. {inside ? 'The interval is narrow, and the truth is in it.' : ''}</>
            : first && n >= first.n ? <><strong>The double has gone wrong, and it gives no sign of it.</strong> {id === 'muller' ? 'It is heading for 100, and more steps only make it surer of that. The truth goes to 6.' : 'The tiny error in 0.1 has been made four times as large at every step.'} {useless ? 'The interval has become too wide to be of use, and that is an honest answer.' : 'The interval still holds the truth.'}</>
              : <>So far all three agree well enough. {useless ? 'But the interval is already wide, and that is a warning.' : 'Go on.'}</>}
        </Callout>
        <DemoNote>The doubles are those of your own browser. Interval arithmetic keeps a lower and an upper bound and rounds outwards at each step. Fractions never round, but look at how fast they grow. In the first picture, curves that leave the frame are cut off.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
