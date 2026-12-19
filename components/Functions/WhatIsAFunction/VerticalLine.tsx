'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Point } from '@/lib/functions/formula';
import { show } from '@/lib/functions/format';
import { crossings, verticalLineTest } from '@/lib/functions/graphs';
import { INK } from '../shared/palette';
import { chartPoint, Dots, Handle, Plot, Polyline, Rule, type Scales, holdStill } from '../shared/Plot';
import { Stage } from '../shared/ui';

const path = (f: (t: number) => Point, n = 240): Point[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const TURN = 2 * Math.PI;

const CURVES = {
  hill: { label: 'Hill', points: path((t) => [12 * t - 6, 3 * Math.exp(-((12 * t - 6) ** 2) / 6) - 0.5]) },
  circle: { label: 'Circle', points: path((t) => [3 * Math.cos(TURN * t), 3 * Math.sin(TURN * t)]) },
  sideways: { label: 'Sideways parabola', points: path((t) => [(8 * t - 4) ** 2 / 2 - 4, 8 * t - 4]) },
  zigzag: { label: 'Zigzag', points: [[-6, -2], [-3, 2], [0, -2], [3, 2], [6, -2]] as Point[] },
  loop: { label: 'Loop', points: path((t) => [4.4 * (2 * t - 1) - 2.6 * Math.sin(TURN * t), 3 * Math.cos(TURN * t) - 0.4]) },
  own: { label: 'Draw your own', points: [] as Point[] },
};
type CurveId = keyof typeof CURVES;

/** The vertical line test on ready-made curves and on one the reader draws. */
export function VerticalLine() {
  const [id, setId] = useState<CurveId>('circle');
  const [drawn, setDrawn] = useState<Point[]>([]);
  const [x, setX] = useState(1);
  const points = id === 'own' ? drawn : CURVES[id].points;
  const hits = useMemo(() => crossings(points, x), [points, x]);
  const test = useMemo(() => (points.length > 1 ? verticalLineTest(points) : { most: 0, at: 0 }), [points]);
  const pass = test.most <= 1;
  const callout =
    points.length < 2
      ? 'Draw a curve on the chart with a mouse, a pen or one finger. Then slide the line across it.'
      : `${hits.length === 0 ? `At x = ${show(x)} the line misses the curve, so ${show(x)} has no output.` : hits.length === 1 ? `At x = ${show(x)} the line meets the curve once, at height ${show(hits[0], 3)}: one input, one output.` : `At x = ${show(x)} the line meets the curve ${hits.length} times, at heights ${hits.map((h) => show(h, 3)).join(' and ')}. Which one would be the output?`} ${
          pass ? 'No vertical line meets this curve twice, so it is the graph of a function.' : hits.length > 1 ? 'So this curve is not the graph of a function of x.' : `This curve is not the graph of a function of x: near x = ${show(test.at, 2)} there are ${Number.isFinite(test.most) ? test.most : 'endlessly many'} heights to choose from.`
        }`;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-6, 6]} y={[-4, 4]} equal label="A curve and a vertical line that slides across it">
          {(s) => (
            <>
              {id === 'own' && <Pad s={s} onDraw={setDrawn} />}
              <Polyline points={points} s={s} colour={INK.f} width={2.6} />
              <Rule s={s} x={x} colour={INK.input} dash="none" width={2} />
              <Dots points={hits.map((h) => [x, h] as const)} s={s} colour={hits.length > 1 ? INK.bad : INK.output} r={6} />
              <Handle s={s} x={x} y={-3.6} lock="x" step={0.1} onMove={(v) => setX(v)} label="Position of the vertical line" />
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Curve" options={(Object.keys(CURVES) as CurveId[]).map((k) => ({ value: k, label: CURVES[k].label }))} value={id} onValueChange={setId} />
        {id === 'own' && (
          <ActionButton onClick={() => setDrawn([])} disabled={drawn.length === 0}>
            Clear the drawing
          </ActionButton>
        )}
        <DemoCallout tone={points.length < 2 ? undefined : pass ? 'emerald' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>Drag the yellow dot, or use the arrow keys on it. Where the line crosses once the dot is green; where it crosses more than once the dots are pink.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** A surface that turns a drag into a path of up to 400 points. */
function Pad({ s, onDraw }: { s: Scales; onDraw: (points: Point[]) => void }) {
  const drag = useSinglePointerDrag<{ points: Point[] }, SVGRectElement>({
    onStart: (e) => {
      const p = chartPoint(e, s);
      return p && { points: [[s.ix(p.x), s.iy(p.y)]] };
    },
    onMove: (e, state) => {
      const p = chartPoint(e, s);
      if (!p || state.points.length > 400) return;
      const next: Point = [s.ix(p.x), s.iy(p.y)];
      const last = state.points[state.points.length - 1];
      if (Math.hypot(next[0] - last[0], next[1] - last[1]) < 0.05) return;
      state.points = [...state.points, next];
      onDraw(state.points);
    },
  });
  return <rect ref={holdStill} {...drag} x={s.box.left} y={s.box.top} width={s.box.right - s.box.left} height={s.box.bottom - s.box.top} fill="transparent" style={{ cursor: 'crosshair' }} />;
}
