'use client';

import { useMemo, useState } from 'react';
import { AI0, AI1, airyLike } from '@/lib/diff-equations/series';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Row, Stage, Stats, ToggleButton } from '../shared/kit';

const BEST = AI1 / AI0;
const [FAR, BACK] = [9, -11];
const FIRST = { low: -1, high: -0.5 };
/** y″ = x y: one slope among all leads to a quiet end, and it draws the edge of the rainbow. */
export function AiryDemo() {
  const [slope, setSlope] = useState(-0.7);
  const [range, setRange] = useState(FIRST);
  const [bow, setBow] = useState(true);
  const [exact, setExact] = useState(false);
  const v = exact ? BEST : clamp(slope, range.low, range.high);
  const right = useMemo(() => airyLike(1, v, FAR), [v]);
  const left = useMemo(() => airyLike(1, v, BACK), [v]);
  // Where it leaves the picture, and to which side.
  const gone = exact ? undefined : right.find(([, y]) => Math.abs(y) > 2);
  const way = gone ? Math.sign(gone[1]) : 0;
  const calm = useMemo(() => airyLike(1, BEST, BACK), []);
  const width = range.high - range.low;
  const digits = clamp(Math.ceil(-Math.log10(width)) + 3, 2, 12);
  // The exact one is drawn only as far as rounding lets the solver hold the edge.
  const shown = exact ? right.filter(([x]) => x < 5) : right;
  const curve = [...[...left].reverse(), ...shown];
  const dark = (x: number, y: number) => (x > 0 && Math.abs(y) > 1.2 ? 0 : y * y);
  return (
    <DemoFrame>
      <Stage
        label="Solutions of Airy’s equation for the chosen slope"
        height={(w) => clamp(w * 0.55, 290, 410)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [BACK, FAR], y: [-2, 2], xTicks: [-10, -5, 0, 5], yTicks: [-2, -1, 0, 1, 2], xName: 'x', yName: 'y', left: 28, bottom: 36 });
          c.inside(() => {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
            ctx.fillRect(c.X(0), c.top, c.right - c.X(0), c.bottom - c.top);
          });
          c.level(0, INK.axis, []);
          c.curve(calm, 'rgba(248, 250, 252, 0.35)', 1.4, [5, 5]);
          c.curve(curve, INK.path, 2.8);
          c.dot(0, 1, INK.start, 6);
        }}
      />
      {bow && (
        <Stage
          label="Brightness of light across the edge of a rainbow"
          height={() => 74}
          draw={(ctx, w, h) => {
            const c = { left: 28, right: w - 14 };
            const pts = [...calm].reverse().concat(airyLike(1, BEST, 5));
            for (const [colour, stretch] of [[[255, 70, 60], 1], [[70, 235, 110], 0.93], [[90, 130, 255], 0.86]] as const) {
              ctx.globalCompositeOperation = 'lighter';
              let j = 0;
              for (let px = c.left; px < c.right; px += 1) {
                // Each colour has its own edge and its own width of stripes.
                const x = (BACK + ((px - c.left) / (c.right - c.left)) * (FAR - BACK) + 0.55 * (1 - stretch) * 10) / stretch;
                while (j < pts.length - 1 && pts[j][0] < x) j++;
                const b = x > 5 || x < BACK ? 0 : clamp(dark(x, pts[j][1]) / 2.2, 0, 1);
                ctx.fillStyle = `rgb(${colour.map((q) => Math.round(q * b)).join(',')})`;
                ctx.fillRect(px, 8, 1.5, h - 16);
              }
            }
            ctx.globalCompositeOperation = 'source-over';
          }}
        />
      )}
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>your solution</Key>
          <Key colour={INK.exact} dashed>the quiet one</Key>
          <Key colour={INK.start} dot>start, height 1</Key>
        </Legend>
        <LabeledSlider label="Slope at the start" value={v} min={range.low} max={range.high} step={width / 1000} displayValue={fmt(v, digits)} onValueChange={(s) => { setExact(false); setSlope(s); }} />
        <Row>
          <ActionButton primary onClick={() => { if (exact) return; const r = way > 0 ? { low: range.low, high: v } : { low: v, high: range.high }; if (r.high - r.low < 1e-11) return; setRange(r); setSlope((r.low + r.high) / 2); }} disabled={exact || !way}>Close in from this side</ActionButton>
          <ActionButton onClick={() => setExact(true)}>The exact slope</ActionButton>
          <ActionButton onClick={() => { setRange(FIRST); setSlope(-0.7); setExact(false); }}>Start again</ActionButton>
          <ToggleButton pressed={bow} onPressedChange={setBow}>Rainbow</ToggleButton>
        </Row>
        <Stats>
          <DemoStat value={gone ? fmt(gone[0], 2) : exact ? 'never' : 'beyond the picture'} label="x at which it leaves the picture" />
          <DemoStat value={width < 1e-3 ? width.toExponential(1) : fmt(width, 3)} label="width of the range still in question" />
        </Stats>
        <Callout>
          {exact
            ? `The slope is −0.729011…, a number built from the gamma function. Only for this one does the solution sink to zero and stay there. It is a multiple of Airy’s function Ai(x). Its square gives the brightness across the edge of a rainbow: stripes on one side, darkness on the other.`
            : way > 0
              ? `Too flat: the solution turns up at the end and runs off to plus infinity. The slope must be lower than ${fmt(v, digits)}.`
              : way < 0
                ? `Too steep: the solution crosses zero and runs off to minus infinity. The slope must be higher than ${fmt(v, digits)}.`
                : 'You have found the edge as closely as this picture can tell. Any slope but the exact one runs away sooner or later.'}
        </Callout>
        <DemoNote>y″ = xy. For negative x it pulls back like a spring that grows stiffer. For positive x it pushes away. The stripes are a sketch in three colours. Real drops of many sizes blur most of them, and what remains shows as faint extra bows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
