'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { PLANE_SERIES, steerPlane, type Vec } from '@/lib/real-analysis/rearrange';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, box, clamp, count, cross, disc, equalScales, line, plain, sci } from '../shared/kit';

const STEPS = 12000;

/** In the plane the totals that can be reached form a plane, a line or a single point. */
export function SteerThePlane() {
  const [id, setId] = useState('line');
  const [goal, setGoal] = useState<Vec>({ x: -0.8, y: 1 });
  const [angle, setAngle] = useState(2);
  const [k0, setK] = useState(3);
  const s = PLANE_SERIES.find((p) => p.id === id)!;
  const term = useMemo(() => (n: number) => s.term(n, angle), [s, angle]);
  const total = useMemo(() => {
    // far out in the usual order
    let [x, y] = [0, 0];
    for (let n = 1; n <= 200000; n++) {
      const v = term(n);
      [x, y] = [x + v.x, y + v.y];
    }
    return { x, y };
  }, [term]);
  const steps = Math.round(10 ** k0);
  const walk = useMemo(() => steerPlane(term, goal, STEPS), [term, goal]);
  const at = { x: walk.path[2 * steps], y: walk.path[2 * steps + 1] };
  const gap = Math.hypot(walk.path[2 * STEPS] - goal.x, walk.path[2 * STEPS + 1] - goal.y);
  const height = Math.PI ** 2 / 6;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.58, 300, 460)}
        label={`Rearranged sums of arrows, aimed at ${plain(goal.x)}, ${plain(goal.y)}`}
        frame={(w, h) => equalScales(w, h, [-2, 2], [-0.9, 2.1], { left: 12, right: 12, top: 12, bottom: 12 })}
        deps={[walk, steps, id, total]}
        handles={[{ id: 'goal', label: 'the target', x: goal.x, y: goal.y, colour: INK.point, step: 0.05, set: (x, y) => setGoal({ x: Math.round(clamp(x, -1.9, 1.9) * 100) / 100, y: Math.round(clamp(y, -0.8, 2) * 100) / 100 }) }]}
        draw={(ctx, f) => {
          if (s.range === 'plane') box(ctx, 0, 0, f.w, f.h, 'rgba(56, 189, 248, 0.10)');
          axes(ctx, { ...f, left: 0, width: f.w, top: 0, height: f.h }, [-2, -1, 0, 1, 2], [0, 1, 2], () => '', () => '');
          if (s.range === 'line') {
            box(ctx, 0, f.y(height) - 5, f.w, 10, 'rgba(56, 189, 248, 0.18)');
            line(ctx, 0, f.y(height), f.w, f.y(height), INK.other, 2.5);
          }
          if (s.range === 'point') {
            disc(ctx, f.x(total.x), f.y(total.y), 14, INK.otherSoft);
            disc(ctx, f.x(total.x), f.y(total.y), 6, INK.other);
          }
          const p = walk.path;
          ctx.save();
          ctx.shadowColor = INK.curve;
          ctx.shadowBlur = 6;
          ctx.strokeStyle = INK.curve;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) ctx.lineTo(f.x(p[2 * i]), f.y(p[2 * i + 1]));
          ctx.stroke();
          ctx.restore();
          disc(ctx, f.x(0), f.y(0), 3.5, INK.exact);
          if (s.range === 'plane') disc(ctx, f.x(at.x), f.y(at.y), 4, INK.exact);
          else if (gap > 0.03) cross(ctx, f.x(at.x), f.y(at.y), 6);
          else disc(ctx, f.x(at.x), f.y(at.y), 4, INK.exact);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the terms, laid end to end in the new order</Key>
          <Key colour={INK.point} dot>your target</Key>
          <Key colour={INK.other}>every total that some order can give</Key>
        </Legend>
        <OptionGroup aria-label="Series of arrows" options={PLANE_SERIES.map((p) => ({ value: p.id, label: p.name }))} value={id} onValueChange={setId} />
        {id !== 'line' && <LabeledSlider label="Each arrow is turned from the last by" displayValue={`${angle.toFixed(2)} radians`} value={angle} min={0.5} max={2.8} step={0.01} onValueChange={setAngle} />}
        <LabeledSlider label="Terms used" displayValue={count(steps)} value={k0} min={0} max={4} step={0.02} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${plain(goal.x)}, ${plain(goal.y)}`} label="target (drag it)" tone="amber" />
          <Stat value={sci(gap)} label={`distance from it after ${count(STEPS)} terms`} alarming={s.range !== 'plane' && gap > 0.03} />
        </div>
        <DemoCallout><MathText>
          {s.range === 'plane'
            ? 'In every direction the arrows have an infinite supply of push, forwards and backwards. So every point of the plane is the total for some order.'
            : s.range === 'line'
              ? `Across, the pushes ±1/n have an infinite supply both ways. Upwards every push helps and all of them must be used, which gives π^2/6 = ${height.toFixed(4)} whatever the order. The totals form a line.`
              : 'The lengths of these arrows have a finite sum. Then the order makes no difference, and the only possible total is the blue point.'}
        </MathText></DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
