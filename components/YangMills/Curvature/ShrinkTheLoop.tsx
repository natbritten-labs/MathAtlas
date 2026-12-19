'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { curvature, curvatureFromLoop, type Su2Connection } from '@/lib/yang-mills/connection';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

const ORIGIN = { x: 0, y: 0 };

/** The curvature of an SU(2) connection as the limit of small square loops, commutator included. */
export function ShrinkTheLoop() {
  const [logSize, setLogSize] = useState(-0.2);
  const [angle, setAngle] = useState(90);
  const [slope, setSlope] = useState(0.4);
  const size = 10 ** logSize;
  const phi = (angle * Math.PI) / 180;
  const c = useMemo<Su2Connection>(() => ({ ax: [1.2, 0, 0], ay: [Math.cos(phi), Math.sin(phi), 0], axY: [0, 0, 0], ayX: [0, slope, 0] }), [phi, slope]);
  const exact = curvature(c, ORIGIN);
  const loop = curvatureFromLoop(c, ORIGIN, size);
  const error = (e: number) => Math.hypot(...curvatureFromLoop(c, ORIGIN, e).map((x, i) => x - exact.total[i]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const curve = useMemo(() => Array.from({ length: 40 }, (_, i) => 10 ** (-2.2 + (2.4 * i) / 39)).map((e) => [e, Math.max(1e-9, error(e))] as const), [c]);
  const here = error(size);
  const flat = Math.hypot(...exact.total) < 1e-9;
  const names = ['first', 'second', 'third'];

  return (
    <DemoFrame>
      <Chart
        label="Error of the loop estimate against the size of the loop"
        x={[10 ** -2.2, 10 ** 0.2]}
        y={[1e-3, 5]}
        logX
        logY
        xLabel="side of the square ε"
        yLabel="distance from the exact curvature"
        height={260}
        series={flat ? [] : [
          { kind: 'line', color: C.gauge, name: 'loop estimate minus exact', points: curve },
          { kind: 'dots', color: C.data, name: 'your square', points: [[size, Math.max(1e-9, here)]], width: 6 },
        ]}
      />
      <DemoControls>
        <LabeledSlider label="Side of the square ε" value={logSize} displayValue={size.toPrecision(2)} min={-2.2} max={0.2} step={0.05} onValueChange={setLogSize} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Angle between the two generators" value={angle} displayValue={`${angle}°`} min={0} max={180} step={5} onValueChange={setAngle} />
          <LabeledSlider label="How fast A_y changes with x" value={slope} displayValue={slope.toFixed(1)} min={-1} max={1} step={0.1} onValueChange={setSlope} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr><th className="py-1 text-left font-sans">component</th><th>∂A part</th><th>bracket</th><th>sum</th><th>from loop</th></tr>
            </thead>
            <tbody>
              {names.map((n, i) => (
                <tr key={n} className="border-t border-border/50">
                  <td className="py-1 text-left font-sans">{n}</td>
                  <td>{(exact.linear[i] + 0).toFixed(2)}</td>
                  <td>{(exact.bracket[i] + 0).toFixed(2)}</td>
                  <td className="text-emerald-600 dark:text-emerald-400">{(exact.total[i] + 0).toFixed(3)}</td>
                  <td className="text-module">{(Math.abs(loop[i]) < 5e-4 ? 0 : loop[i]).toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoStat value={here.toFixed(3)} label="distance between the last two columns" />
        <DemoCallout>
          {flat ? (
            <><strong>No curvature at all.</strong> The generators point the same way and nothing changes from place to place, so every loop closes perfectly. Open the angle.</>
          ) : Math.abs(Math.sin(phi)) < 1e-9 ? (
            <><strong>Parallel generators commute.</strong> The bracket column is zero, and the curvature is just the derivative, as in electromagnetism.</>
          ) : slope === 0 ? (
            <><strong>A constant field with curvature.</strong> Nothing varies from place to place, yet the loop does not close, because the two directions do not commute. Electromagnetism cannot do this.</>
          ) : here > 0.1 ? (
            <><strong>The loop is too big to read the curvature at a point.</strong> Shrink the square and the last two columns will meet.</>
          ) : (
            <><strong>At this size the loop gives the curvature to within {here.toFixed(3)}.</strong> The error falls in proportion to ε, which is the straight line on the chart.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
