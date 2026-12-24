'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { curveLength, growCurve, patternRatios, type Pattern } from '@/lib/fractals/curves';
import { moranDimension } from '@/lib/fractals/ifs';
import { CanvasBox, DemoCallout, INK, count, fitBox, polyline, useCanvas } from '../shared/kit';

const VIEW = { re: 0.5, im: 0.12, half: 0.62 };
const H = Math.sqrt(3) / 6;
const PRESETS: readonly { name: string; points: readonly Complex[] }[] = [
  { name: 'Peak', points: [cx(1 / 3), cx(0.5, H), cx(2 / 3)] },
  { name: 'Flat hill', points: [cx(0.3, 0.16), cx(0.5, 0.2), cx(0.7, 0.16)] },
  { name: 'Lightning', points: [cx(0.35, 0.3), cx(0.5, 0), cx(0.65, -0.18)] },
  { name: 'Hook', points: [cx(0.25, 0.25), cx(0.55, 0.3), cx(0.5, 0.02)] },
  { name: 'Straight', points: [cx(0.25), cx(0.5), cx(0.75)] },
];

/** The reader bends a line at three points; every straight piece is then bent the same way, again and again. */
export function BendALine() {
  const [points, setPoints] = useState<readonly Complex[]>(PRESETS[0].points);
  const [rounds, setRounds] = useState(5);
  const pattern = useMemo<Pattern>(() => [[0, 0], ...points.map((p) => [p.re, p.im] as [number, number]), [1, 0]], [points]);
  const ratios = patternRatios(pattern);
  const stretch = ratios.reduce((a, b) => a + b, 0);
  const wild = Math.max(...ratios) >= 0.97;
  const curve = useMemo(() => growCurve(pattern, [0, 0, 1, 0], wild ? 1 : rounds, 20000), [pattern, rounds, wild]);
  // Two bends on the same spot leave a piece of no length, which adds nothing to the curve.
  const dimension = wild ? null : moranDimension(ratios.filter((q) => q > 1e-9));

  const ref = useCanvas((ctx, w, h) => {
    const p = curve.points;
    let [x0, x1, y0, y1] = [0, 1, 0, 0.02];
    for (let k = 0; k < p.length; k += 2) [x0, x1, y0, y1] = [Math.min(x0, p[k]), Math.max(x1, p[k]), Math.min(y0, p[k + 1]), Math.max(y1, p[k + 1])];
    const box = fitBox({ x0, x1, y0, y1 }, w, h, 14);
    const pts: [number, number][] = [];
    for (let k = 0; k < p.length; k += 2) pts.push([box.x(p[k]), box.y(p[k + 1])]);
    polyline(ctx, pts, INK.shape, p.length > 4000 ? 1 : 1.6);
  }, [curve]);

  const overlay = useMemo(() => (pen: Pen) => {
    pen.line([cx(0), cx(1)], INK.exact, { dash: [5, 4], width: 1.25 });
    pen.line([cx(0), ...points, cx(1)], INK.point, { width: 2.5 });
  }, [points]);
  const move = (i: number) => (z: Complex) => setPoints((old) => old.map((p, k) => (k === i ? z : p)));

  return (
    <DemoFrame>
      <CanvasBox className="grid gap-px md:grid-cols-2">
        <div>
          <p className="px-3 pt-2 text-xs text-slate-300">The rule: a straight line becomes this</p>
          <Plane view={VIEW} aspect={1.35} axes={false} overlay={overlay} label="The bent line used as a rule" handles={points.map((z, i) => ({ id: `p${i}`, label: `bend ${i + 1}`, z, onMove: move(i), colour: INK.point }))} />
        </div>
        <div>
          <p className="px-3 pt-2 text-xs text-slate-300">
            The result after {curve.rounds} {curve.rounds === 1 ? 'round' : 'rounds'}
          </p>
          <canvas ref={ref} className="block w-full" style={{ aspectRatio: '1.35' }} role="img" aria-label="The curve the rule produces" />
        </div>
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Rounds" value={rounds} min={0} max={7} onValueChange={setRounds} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setPoints(p.points)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(curve.points.length / 2 - 1)} label="straight pieces" />
          <DemoStat value={curveLength(curve.points).toFixed(3)} label="length, starting from 1" />
          <DemoStat value={dimension === null ? '—' : dimension.toFixed(3)} label="similarity dimension" />
        </div>
        <DemoCallout>
          {wild
            ? 'One piece of your rule is as long as the line it replaces, or nearly, so the curve would never settle down. Only one round is drawn. Bring the bends closer together.'
            : stretch < 1.0005
              ? 'A rule with no bend changes nothing: the line stays a line, of length 1 and dimension 1.'
              : `Each round multiplies the length by ${stretch.toFixed(3)}, so there is no longest version, although the curve never leaves this small region. ${dimension !== null && dimension > 2 ? 'The number for its dimension has passed 2, which a flat shape cannot have. It is a sign that the pieces lie on top of one another.' : dimension !== null && dimension > 1.6 ? 'It is so crumpled that it is on the way to filling an area.' : 'Every corner you see was put there by your three bends.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
