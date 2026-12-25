'use client';

import React, { useMemo, useState } from 'react';
import { coverFractions, coversUnit, listFractions, merge, totalLength, type Span } from '@/lib/measure-theory/lines';
import { Board, box, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, count, fmt, label, line } from '../shared/kit';

const SHARES = [0.3, 0.24, 0.19, 0.15, 0.12];
const small = (v: number) => (v >= 0.001 ? fmt(v, 4) : v.toExponential(1).replace(/e-(\d+)/, ' × 10^{−$1}'));

export function CoverTheFractions() {
  const [task, setTask] = useState<'fractions' | 'everything'>('fractions');
  const [power, setPower] = useState(-1);
  const [steps, setSteps] = useState(24);
  const [look, setLook] = useState(0.381966);
  const [zoom, setZoom] = useState(1);
  const [total, setTotal] = useState(1);
  const [middles, setMiddles] = useState([0.12, 0.38, 0.6, 0.76, 0.93]);
  const budget = 10 ** power;
  const n = Math.round(10 ** (steps / 10));
  const cover = useMemo(() => coverFractions(budget, n), [budget, n]);
  const fractions = useMemo(() => listFractions(n), [n]);
  const spans: Span[] = SHARES.map((s, i) => [middles[i] - (s * total) / 2, middles[i] + (s * total) / 2]);
  const whole = coversUnit(spans);
  const clipped = totalLength(merge(spans).map(([a, b]): Span => [Math.max(0, a), Math.min(1, b)]));
  const lens = 2 ** -zoom / 2;

  const strip = (pen: Pen, from: number, to: number, y0: number, y1: number) => {
    const { ctx, x } = pen;
    const X = (v: number) => x((v - from) / (to - from));
    box(pen, 0, y0, 1, y1, 'rgba(148,163,184,0.12)');
    ctx.fillStyle = INK.outer;
    ctx.globalAlpha = 0.75;
    for (const [a, b] of cover.spans) if (b > from && a < to) {
      const l = Math.max(x(0), X(a));
      ctx.fillRect(l, pen.y(y1), Math.max(0.6, Math.min(x(1), X(b)) - l), pen.y(y0) - pen.y(y1));
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK.set;
    for (const [p, q] of fractions) {
      const v = p / q;
      if (v < from || v > to) continue;
      const h = Math.min(1, 2.2 / q + 0.12) * 0.22;
      ctx.fillRect(X(v) - 0.6, pen.y(y1 + h), 1.2, pen.y(y1) - pen.y(y1 + h));
    }
  };
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    if (task === 'fractions') {
      strip(pen, 0, 1, 0.66, 0.74);
      strip(pen, look - lens, look + lens, 0.14, 0.26);
      line(ctx, x(Math.max(0, look - lens)), y(0.66), x(0), y(0.52), INK.muted, 1, [3, 3]);
      line(ctx, x(Math.min(1, look + lens)), y(0.66), x(1), y(0.52), INK.muted, 1, [3, 3]);
      ctx.strokeStyle = INK.muted;
      ctx.strokeRect(x(0), y(0.52), x(1) - x(0), y(0.12) - y(0.52));
      label(ctx, `magnified ${count(Math.round(1 / (2 * lens)))} times`, x(0.5), y(0.06), INK.dim, 'center');
      return;
    }
    box(pen, 0, 0.34, 1, 0.44, INK.setSoft);
    spans.forEach(([a, b], i) => {
      const lane = 0.86 - i * 0.075;
      line(ctx, x(a), y(lane), x(b), y(lane), INK.outer, 6);
      box(pen, Math.max(0, a), 0.34, Math.min(1, b), 0.44, 'rgba(56,189,248,0.8)');
    });
    label(ctx, whole ? 'every point is covered' : 'red points are bare', x(0.5), y(0.24), whole ? INK.outer : INK.set, 'center');
  };
  return (
    <DemoFrame>
      <Board
        view={[0, 1, 0, 1]}
        height={300}
        margin={{ left: 22, right: 22, top: 6, bottom: 6 }}
        draw={draw}
        label={task === 'fractions' ? 'Fractions between 0 and 1, each inside its own small interval' : 'Five intervals laid over the line from 0 to 1'}
        handles={
          task === 'fractions'
            ? [{ id: 'lens', label: 'magnifier', x: look, y: 0.7, axis: 'x', colour: INK.inner, step: 0.005, onMove: setLook }]
            : middles.map((m, i) => ({ id: `piece${i}`, label: `interval ${i + 1}`, x: m, y: 0.86 - i * 0.075, axis: 'x' as const, colour: INK.outer, step: 0.005, onMove: (v: number) => setMiddles((old) => old.map((o, k) => (k === i ? v : o))) }))
        }
      />
      <DemoControls>
        <OptionGroup aria-label="What to cover" value={task} onValueChange={setTask} options={[{ value: 'fractions', label: 'Cover the fractions' }, { value: 'everything', label: 'Cover every point' }]} />
        {task === 'fractions' ? (
          <>
            <LabeledSlider label="Total length you may use" displayValue={small(budget)} value={power} min={-6} max={0} step={0.1} onValueChange={setPower} />
            <LabeledSlider label="Fractions covered so far" displayValue={count(n)} value={steps} min={3} max={37} onValueChange={setSteps} />
            <LabeledSlider label="Magnification" displayValue={`${count(2 ** zoom)}×`} value={zoom} min={0} max={18} onValueChange={setZoom} />
          </>
        ) : (
          <LabeledSlider label="Total length of the five intervals" displayValue={fmt(total, 2)} value={total} min={0.7} max={1.4} step={0.01} onValueChange={setTotal} />
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={task === 'fractions' ? small(cover.covered) : fmt(clipped, 3)} label={task === 'fractions' ? 'length covered so far' : 'covered part of the line'} />
          <DemoStat value={task === 'fractions' ? small(cover.left) : whole ? 'none' : fmt(1 - clipped, 3)} label={task === 'fractions' ? 'length saved for all the fractions still to come' : 'length still bare'} />
        </div>
        <DemoCallout>
          {task === 'fractions'
            ? `The first fraction gets half the budget, the next a sixth, then a twelfth. However many you cover, some budget is left, so ${small(budget)} pays for all of them. ${budget < 0.01 ? 'Fractions crowd every stretch of the line, and together they take up almost none of it.' : 'Now make the budget smaller. It never runs out.'}`
            : whole
              ? 'Done. It took more than length 1, as it always must with open intervals.'
              : total <= 1
                ? 'Try as you like: with a total of 1 or less, some point is always bare. Émile Borel proved it, and it is what stops the whole line from having length 0.'
                : 'There is length to spare now. Slide the intervals so that each overlaps the next, and let the two at the ends stick out a little.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
