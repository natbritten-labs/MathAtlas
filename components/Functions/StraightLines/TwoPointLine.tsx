'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import type { Point } from '@/lib/functions/formula';
import { lineText, show } from '@/lib/functions/format';
import { lineThrough } from '@/lib/functions/lines';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Label, Plot, Rule } from '../shared/Plot';
import { Stage } from '../shared/ui';

/** The line through two draggable points, with its rise, run, slope and intercept. */
export function TwoPointLine() {
  const [p, setP] = useState<Point>([-2, -1]);
  const [q, setQ] = useState<Point>([2, 3]);
  const line = lineThrough(p, q);
  const [l, r] = p[0] <= q[0] ? [p, q] : [q, p];
  const run = r[0] - l[0];
  const rise = r[1] - l[1];
  const together = p[0] === q[0] && p[1] === q[1];
  const equation = line ? `y = ${lineText(line.m, line.c, 'x', 3)}` : together ? '—' : `x = ${show(p[0])}`;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-7, 7]} y={[-5, 5]} equal label={`The line ${equation} through two points`}>
          {(s) => (
            <>
              {line ? <Curve f={(x) => line.m * x + line.c} s={s} /> : !together && <Rule s={s} x={p[0]} colour={INK.bad} dash="none" width={2.4} />}
              {line && rise !== 0 && (
                <>
                  <path d={`M${s.x(l[0])},${s.y(l[1])}H${s.x(r[0])}V${s.y(r[1])}`} fill="none" stroke={INK.ghost} strokeDasharray="4 4" strokeWidth={1.6} />
                  <Label x={(s.x(l[0]) + s.x(r[0])) / 2} y={s.y(l[1]) + (rise > 0 ? 15 : -7)} anchor="middle" colour={INK.input}>
                    run {show(run)}
                  </Label>
                  <Label x={s.x(r[0]) + 6} y={(s.y(l[1]) + s.y(r[1])) / 2 + 4} colour={INK.output}>
                    rise {show(rise)}
                  </Label>
                </>
              )}
              {line && Math.abs(line.c) <= 5 && <Dots points={[[0, line.c]]} s={s} colour={INK.g} r={5.5} />}
              <Handle s={s} x={p[0]} y={p[1]} step={0.5} onMove={(x, y) => setP([x, y])} label="First point" />
              <Handle s={s} x={q[0]} y={q[1]} step={0.5} onMove={(x, y) => setQ([x, y])} label="Second point" />
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={equation} label="Equation" className="col-span-2 sm:col-span-1" />
          <DemoStat value={line ? show(line.m, 3) : 'none'} label={`Slope: rise ${show(rise)} over run ${show(run)}`} tone="emerald" />
          <DemoStat value={line ? show(line.c, 3) : 'none'} label="Intercept: height at x = 0" tone="cyan" />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['Level', [-3, 2], [3, 2]],
              ['Through the origin', [0, 0], [2, 3]],
              ['Downhill', [-2, 4], [4, -2]],
              ['Straight up', [1, -3], [1, 3]],
            ] as [string, Point, Point][]
          ).map(([name, a, b]) => (
            <ActionButton
              key={name}
              onClick={() => {
                setP(a);
                setQ(b);
              }}
            >
              {name}
            </ActionButton>
          ))}
        </div>
        <DemoCallout tone={line ? undefined : 'rose'}>
          {together
            ? 'The two points are in the same place, and any number of lines pass through one point. Pull them apart.'
            : !line
              ? `Both points have x = ${show(p[0])}. The run is zero, so there is no slope, and one input has every height at once: a vertical line is not the graph of a function.`
              : line.m === 0
                ? `No rise at all, so the slope is 0. Every input gives ${show(line.c, 3)}.`
                : `Each step of 1 to the right ${line.m > 0 ? 'adds' : 'takes away'} ${show(Math.abs(line.m), 3)}, wherever on the line you start. ${
                    line.c === 0 ? 'The line goes through (0, 0), so y is proportional to x: double one and you double the other.' : `At x = 0 it stands at ${show(line.c, 3)}, ${Math.abs(line.c) <= 5 ? 'marked in cyan' : 'off this chart'}, so doubling x does not double y.`
                  }`}
        </DemoCallout>
        <DemoNote>Both axes have the same scale, so a slope of 1 is a true 45° climb.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
