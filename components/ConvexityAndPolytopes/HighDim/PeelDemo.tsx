'use client';

import { useEffect, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { regular, type P2 } from '@/lib/polytopes/flat';
import { BODIES, sample, type Body } from '@/lib/polytopes/many';
import { direction, dot, mean, random, unit } from '@/lib/polytopes/vec';
import { Callout, chart, disc, fmt, frame2, INK, Key, LabeledSlider, Legend, Pair, Panel, polygon, Stage, useSlices } from '../shared/kit';

const DIMS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 70, 100, 150, 200, 300, 500, 1000];
const OUTLINE: Record<Body, P2[]> = {
  ball: regular(96),
  cube: regular(4, 1.12, Math.PI / 4),
  cross: regular(4, 1.05),
  simplex: regular(3, 1.2, Math.PI / 2),
};
const NAMES: Record<Body, string> = { ball: 'ball', cube: 'cube', cross: 'cross-polytope', simplex: 'simplex' };
const DOTS = 900;
const [BINS, WIDE] = [48, 4];
const percent = (v: number) => (v > 0.9995 ? 'over 99.9%' : v < 0.001 ? 'under 0.1%' : `${fmt(100 * v, v > 0.99 || v < 0.1 ? 1 : 0)}%`);
/** Peel a thin skin off a body in many dimensions, and nearly nothing is left. */
export function PeelDemo() {
  const [body, setBody] = useState<Body>('ball');
  const [k, setK] = useState(DIMS.indexOf(20));
  const [peel, setPeel] = useState(10);
  const d = DIMS[k];
  const out = OUTLINE[body];
  // A random point of the body, seen only by how far out it is: a share s^d of the volume lies within the copy of size s.
  const spots = useMemo(() => {
    const rnd = random(77);
    return Array.from({ length: DOTS }, () => ({ u: rnd(), at: rnd() * out.length }));
  }, [out]);
  const [counts, setCounts] = useState<readonly number[]>(() => new Array<number>(BINS).fill(0));
  const slices = useSlices();
  useEffect(() => {
    const rnd = random(d + 5);
    const n = d > 200 ? 3000 : 8000;
    const c = new Array<number>(BINS).fill(0);
    // The simplex is given by d + 1 numbers with sum zero, so its direction must have sum zero too.
    let way = direction(body === 'simplex' ? d + 1 : d, rnd);
    if (body === 'simplex') {
      const m = mean(way.map((v) => [v]))[0];
      way = unit(way.map((v) => v - m));
    }
    let done = 0;
    return slices(() => {
      const x = dot(sample(body, d, rnd), way);
      const b = Math.floor(((x + WIDE) / (2 * WIDE)) * BINS);
      if (b >= 0 && b < BINS) c[b]++;
      return ++done >= n;
    }, (ready) => {
      // A handful of points would only flicker.
      if (ready || done > 400) setCounts(c.map((v) => (v * BINS) / (done * 2 * WIDE)));
    });
  }, [body, d, slices]);
  const skin = 1 - (1 - peel / 100) ** d;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`Random points of the ${NAMES[body]}, by how far out they are`} tone={INK.shape}>
          <Stage
            label={`${DOTS} random points in ${d} dimensions, placed by how far out they are`}
            height={(w) => Math.min(420, Math.max(290, w * 0.9))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, 1.28, body === 'simplex' ? [0, 0.25] : [0, 0]);
              const s = 1 - peel / 100;
              polygon(ctx, f, out, INK.answerSoft, INK.answer, 2);
              polygon(ctx, f, out.map(([x, y]): P2 => [s * x, s * y]), INK.background, INK.cut, 1.8, [5, 4]);
              for (const { u, at } of spots) {
                const r = u ** (1 / d);
                const i = Math.floor(at);
                const [a, b] = [out[i], out[(i + 1) % out.length]];
                const t = at - i;
                disc(ctx, f.X(r * (a[0] + t * (b[0] - a[0]))), f.Y(r * (a[1] + t * (b[1] - a[1]))), 1.7, r > s ? INK.answer : INK.shape);
              }
            }}
          />
        </Panel>
        <Panel title="How far along a random direction the points lie" tone={INK.partner}>
          <Stage
            label="How often the points lie so far along one direction, beside the bell curve"
            height={(w) => Math.min(420, Math.max(240, w * 0.7))}
            draw={(ctx, w, h) => {
              const top = Math.max(0.5, ...counts) * 1.1;
              const c = chart(ctx, w, h, { x: [-WIDE, WIDE], y: [0, top], xTicks: [-4, -2, 0, 2, 4], yTicks: [0, 0.2, 0.4, 0.6, 0.8, 1].filter((v) => v < top), xText: (v) => String(v).replace('-', '−'), yName: 'how often', xName: 'how far, in units of the typical distance' });
              counts.forEach((v, i) => c.bar(-WIDE + (i * 2 * WIDE) / BINS, -WIDE + ((i + 1) * 2 * WIDE) / BINS, v, 'rgba(56, 189, 248, 0.6)'));
              c.curve(Array.from({ length: 121 }, (_, i): [number, number] => {
                const x = -WIDE + (i * 2 * WIDE) / 120;
                return [x, Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)];
              }), INK.law, 2, [6, 5]);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <LabeledSlider label="Dimensions" value={k} min={0} max={DIMS.length - 1} displayValue={d.toLocaleString('en-US')} onValueChange={setK} />
        <LabeledSlider label="Peel off a skin of" value={peel} min={1} max={50} displayValue={`${peel}% of the way in`} onValueChange={setPeel} />
        <OptionGroup aria-label="Body" value={body} onValueChange={setBody} options={BODIES.map((b) => ({ value: b.id, label: b.name }))} />
        <Legend>
          <Key colour={INK.answer} dot>in the skin</Key>
          <Key colour={INK.shape} dot>in what is left</Key>
          <Key colour={INK.law} dashed>the bell curve</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(skin)} label={`of the volume is in the skin: 1 − ${fmt(1 - peel / 100, 2)}^${d}`} />
          <DemoStat value={percent(1 - skin)} label="is left when it is peeled" />
        </div>
        <Callout>
          {d <= 2
            ? 'In few dimensions a thin skin holds little. Add dimensions and watch the middle empty.'
            : skin > 0.95
              ? `Take ${peel}% off all round, and ${percent(1 - skin)} of the ${NAMES[body]} remains. In ${d} dimensions almost everything lies at the surface.`
              : `The body shrunk to ${fmt(1 - peel / 100, 2)} of its size has ${fmt(1 - peel / 100, 2)}^${d} of the volume, because every one of the ${d} directions shrinks.`}
          {d >= 20 ? ' And seen along a direction chosen by lot, the points follow the bell curve, for every one of these bodies.' : ''}
        </Callout>
        <DemoNote>The first picture is not a projection. It keeps one fact about each point, how far out it is, and puts it at that place in a flat outline. The skin of a flat shape would look just as thin but hold far less.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
