'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { staircase } from '@/lib/real-analysis/limits';
import { INK, Key, Legend, Stage, Stat, DemoCallout, caption, clamp, count, disc, equalScales, polyline, sci, trace, type Frame } from '../shared/kit';

const SHAPES = {
  diagonal: { name: 'Diagonal', at: (s: number): [number, number] => [s, s], length: Math.SQRT2, off: (x: number, y: number) => Math.abs(x - y) / Math.SQRT2, closed: false, exact: '√2' },
  circle: { name: 'Circle', at: (s: number): [number, number] => [0.5 + Math.cos(2 * Math.PI * s) / 2, 0.5 + Math.sin(2 * Math.PI * s) / 2], length: Math.PI, off: (x: number, y: number) => Math.abs(Math.hypot(x - 0.5, y - 0.5) - 0.5), closed: true, exact: 'π' },
} as const;
type Id = keyof typeof SHAPES;

/** Stairs that come as close to a line as you like and never get any shorter. */
export function StaircaseParadox() {
  const [id, setId] = useState<Id>('circle');
  const [way, setWay] = useState<'stairs' | 'chords'>('stairs');
  const [k, setK] = useState(3);
  const [s, setS] = useState(0.14);
  const shape = SHAPES[id];
  const n = 4 * 2 ** k;
  const made = useMemo(() => {
    const p = Array.from({ length: n + 1 }, (_, i) => shape.at(i / n));
    const stairs = staircase(p.map((q) => q[0]), p.map((q) => q[1]));
    const chords = p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
    // the farthest points: corners of the stairs, middles of the chords
    const far = way === 'stairs' ? stairs.points.reduce((m, q) => Math.max(m, shape.off(q[0], q[1])), 0) : p.slice(1).reduce((m, q, i) => Math.max(m, shape.off((q[0] + p[i][0]) / 2, (q[1] + p[i][1]) / 2)), 0);
    return way === 'stairs' ? { points: stairs.points, length: stairs.length, far } : { points: p, length: chords, far };
  }, [n, shape, way]);
  const [px, py] = shape.at(s);
  const half = 1.7 * (shape.length / n);
  const curve = (f: Frame, from: number, to: number) => {
    const m = 300;
    const flat: [number, number][] = [];
    for (let i = 0; i <= m; i++) flat.push(shape.at(from + ((to - from) * i) / m));
    return flat;
  };
  const near = (s0: number) => (shape.closed ? s0 - Math.round(s0) : s0);
  const pull = (x: number, y: number) => {
    if (id === 'diagonal') setS(clamp((x + y) / 2, 0, 1));
    else setS((((Math.atan2(y - 0.5, x - 0.5) / (2 * Math.PI)) % 1) + 1) % 1);
  };
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Stage
          height={(w) => Math.min(w, 420)}
          label={`${shape.name} with ${count(n)} ${way === 'stairs' ? 'steps' : 'chords'}`}
          frame={(w, h) => equalScales(w, h, [-0.04, 1.04], [-0.04, 1.04], { left: 12, right: 12, top: 22, bottom: 12 })}
          deps={[made, s]}
          scrub={(x, y) => Number.isFinite(x + y) && pull(x, y)}
          handles={[{ id: 'lens', label: 'where the lens looks', x: px, y: py, colour: INK.point, step: 0.01, set: pull }]}
          draw={(ctx, f) => {
            trace(ctx, f, curve(f, 0, 1), INK.exact, 1.8, [6, 5]);
            polyline(ctx, made.points.map(([x, y]) => [f.x(x), f.y(y)] as [number, number]), INK.curve, n > 256 ? 1.6 : 2.4);
            caption(ctx, 'the whole curve', 8, 11);
          }}
        />
        <Stage
          height={(w) => Math.min(w, 420)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="The same picture under a lens that gets stronger as the steps get smaller"
          frame={(w, h) => equalScales(w, h, [px - half, px + half], [py - half, py + half], { left: 0, right: 0, top: 0, bottom: 0 })}
          deps={[made, s]}
          draw={(ctx, f) => {
            const reach = Math.min(0.5, 8 / n);
            trace(ctx, f, curve(f, id === 'diagonal' ? Math.max(0, s - reach) : near(s) - reach, id === 'diagonal' ? Math.min(1, s + reach) : near(s) + reach), INK.exact, 2, [6, 5]);
            const close = made.points.map(([x, y]): [number, number] => (Math.abs(x - px) < 3 * half && Math.abs(y - py) < 3 * half ? [x, y] : [NaN, NaN]));
            trace(ctx, f, close, INK.curve, 3, [], 8);
            disc(ctx, f.x(px), f.y(py), 5, INK.point);
            caption(ctx, `under the lens, magnified ${count(Math.max(1, Math.round(0.54 / half)))} times`, 8, 11);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>{way === 'stairs' ? 'stairs' : 'chords'}</Key>
          <Key colour={INK.exact}>the curve they approach</Key>
          <Key colour={INK.point}>where the lens looks</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Curve" options={[{ value: 'circle' as Id, label: 'Circle' }, { value: 'diagonal' as Id, label: 'Diagonal' }]} value={id} onValueChange={(v) => {
            setId(v);
            setS(v === 'circle' ? 0.14 : 0.45);
          }} />
          <OptionGroup aria-label="Approximation" options={[{ value: 'stairs', label: 'Stairs' }, { value: 'chords', label: 'Chords' }]} value={way} onValueChange={setWay} />
        </div>
        <LabeledSlider label={way === 'stairs' ? 'Steps' : 'Chords'} displayValue={count(n)} value={k} min={0} max={12} onValueChange={setK} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={made.length.toFixed(6)} label={way === 'stairs' ? 'length of the stairs' : 'length of all chords'} alarming={way === 'stairs'} />
          <Stat value={shape.length.toFixed(6)} label={`length of the curve: ${shape.exact}`} tone="blue" />
          <Stat value={sci(made.far)} label="largest distance from the curve" tone="amber" />
        </div>
        <DemoCallout>
          {way === 'stairs'
            ? `The largest distance shrinks to 0, so the stairs converge uniformly. Their length stays ${id === 'circle' ? '4' : '2'}. Under the lens you see why: every piece still runs level or straight up, never along the curve. Length depends on direction, and the directions do not converge.`
            : 'The chords converge too, and their directions settle on the direction of the curve. So here the lengths tend to the right number.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
