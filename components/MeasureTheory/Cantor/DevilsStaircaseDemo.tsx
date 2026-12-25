'use client';

import React, { useMemo, useRef, useState } from 'react';
import { staircase, staircaseUnits } from '@/lib/measure-theory/cantor';
import { frac, plus, readFraction, show, times } from '@/lib/measure-theory/fraction';
import { sci } from '@/components/QuantumMechanics/shared/kit';
import { Board, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, TextBox, label, useSimLoop } from '../shared/kit';
import { DEEPEST, TARGETS, useDeepZoom } from './useDeepZoom';

const SAMPLES = 360;

export function DevilsStaircaseDemo() {
  const view = useDeepZoom(0.2);
  const [diving, setDiving] = useState(false);
  const [text, setText] = useState('1/4');
  const holder = useRef<HTMLDivElement>(null);
  const { z, from, size } = view;
  useSimLoop((dt) => {
    view.setZ(Math.min(DEEPEST, z + 0.6 * dt));
    if (z >= DEEPEST) setDiving(false);
  }, diving, holder);
  const { points, rise } = useMemo(() => {
    const digits = Math.floor(z) + 14;
    const at = Array.from({ length: SAMPLES + 1 }, (_, i) => staircaseUnits(plus(from, times(size, frac(i, SAMPLES))), digits));
    const total = at[SAMPLES] - at[0];
    return { points: at.map((v, i): [number, number] => [i / SAMPLES, total > BigInt(0) ? Number(v - at[0]) / Number(total) : 0.5]), rise: Number(total) / 2 ** digits };
  }, [from, size, z]);
  const level = points.reduce((s, p, i) => s + (i && p[1] === points[i - 1][1] ? 1 : 0), 0) / SAMPLES;
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    curve(pen, points, INK.set, { width: 2.5, base: 0, fill: 'rgba(251,113,133,0.14)' });
    // Level stretches again in teal, so that the climbing part stands out.
    ctx.strokeStyle = INK.mass;
    ctx.lineWidth = 3;
    for (let i = 1; i <= SAMPLES; i++) if (points[i][1] === points[i - 1][1]) {
      ctx.beginPath();
      ctx.moveTo(x(points[i - 1][0]), y(points[i - 1][1]));
      ctx.lineTo(x(points[i][0]), y(points[i][1]));
      ctx.stroke();
    }
    label(ctx, `width ${sci(3 ** -z)}`, x(0.98), y(0.05), INK.dim, 'right');
    label(ctx, `height ${sci(rise)}`, x(0.02), y(0.95), INK.dim, 'left');
  };
  const read = readFraction(text);
  const outside = read.value && (read.value.n < BigInt(0) || read.value.n > read.value.d);
  const height = read.value && !outside ? staircase(read.value) : null;
  const shown = height ? show(height) : '';
  return (
    <DemoFrame>
      <div ref={holder}>
        <Board view={[0, 1, -0.02, 1.02]} height={400} margin={{ left: 8, right: 8, top: 10, bottom: 10 }} draw={draw} label="The devil’s staircase in a small window" onZoom={(x, _, f) => (setDiving(false), view.zoom(x, f))} onPan={(dx) => (setDiving(false), view.pan(-dx))} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!diving} onClick={() => (z >= DEEPEST && view.setZ(0), setDiving(!diving))}>{diving ? 'Pause' : 'Climb closer'}</ActionButton>
          <OptionGroup aria-label="Zoom towards" value={view.free ? 'own' : view.target} onValueChange={view.aim} options={[...Object.keys(TARGETS).map((t) => ({ value: t, label: `towards ${t}` })), { value: 'own', label: 'where you are' }]} />
        </div>
        <LabeledSlider label="Depth, in factors of three" displayValue={z.toFixed(1)} value={Number(z.toFixed(2))} min={0} max={DEEPEST} step={0.01} onValueChange={(v) => (setDiving(false), view.setZ(v))} />
        <TextBox label="Height of the staircase over a fraction" value={text} onChange={setText} error={read.error ?? (outside ? 'Give a number from 0 to 1.' : height ? null : 'Its base-three digits take too long to repeat. Try a smaller denominator.')} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shown ? (shown.length > 14 ? `${shown.slice(0, 12)}…` : shown) : '—'} label="exact height" />
          <DemoStat value={`${(100 * level).toFixed(0)}%`} label="of this window lies on steps you can see" />
          <DemoStat value={rise > 0 ? sci(rise * 3 ** z) : '0'} label="average slope across the window" />
        </div>
        <DemoCallout>
          {rise === 0
            ? 'This window lies inside a single step: no climb at all. Zoom out, or aim at a point of the Cantor set.'
            : z < 1
              ? 'The staircase climbs from 0 to 1 without a jump, and all the climbing is done on the Cantor set, which has length 0. Everywhere else it is level.'
              : `Three times closer across is only two times closer up, so the average slope around such a point grows by 3/2 with each round. It has reached ${sci(rise * 3 ** z)} here and has no limit. At almost every other point the slope is 0.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
