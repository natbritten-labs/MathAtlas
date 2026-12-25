'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { base, polyline as cells, timesAt, type CurveName } from '@/lib/real-analysis/space-filling';
import { powBig, q, textQ, toNumber } from '@/lib/real-analysis/rational';
import { FONT, INK, Key, Legend, Stage, Stat, DemoCallout, axes, clamp, disc, equalScales, label, line, ring, several } from '../shared/kit';

const DEEP = 24;
const VISIT = ['#fbbf24', '#38bdf8', '#fb7185', '#a78bfa'];
const GRID: Record<CurveName, number> = { hilbert: 16, peano: 18 };

/** A curve cannot fill a square without coming back to some points. Find them, and all the times. */
export function PassingTwice() {
  const [curve, setCurve] = useState<CurveName>('hilbert');
  const [[i, j], setAt] = useState<[number, number]>([8, 4]);
  const [level, setLevel] = useState(4);
  const D = GRID[curve];
  const b = base(curve);
  const most = curve === 'hilbert' ? 6 : 4;
  const lv = Math.min(level, most);
  const visits = useMemo(() => {
    const total = powBig(b, DEEP);
    // a visit is known up to the last square; where two squares meet in time, the visit is the moment between them
    return timesAt(curve, q(i, D), q(j, D), DEEP).map((v) => toNumber(q(v.from + v.to + BigInt(1), BigInt(2) * total)));
  }, [curve, i, j, D, b]);
  const path = useMemo(() => cells(curve, lv), [curve, lv]);
  const n = path.length / 2;
  const move = (x: number, y: number) => Number.isFinite(x + y) && setAt([clamp(Math.round(x * D), 0, D), clamp(Math.round(y * D), 0, D)]);
  const edge = i === 0 || j === 0 || i === D || j === D;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.8, 380, 560)}
        label={`The curve passes the point (${i}/${D}, ${j}/${D}) ${several(visits.length, 'time')}`}
        frame={(w, h) => equalScales(w, h, [0, 1], [-0.16, 1], { left: 30, right: 30, top: 16, bottom: 26 })}
        deps={[path, visits, i, j]}
        scrub={move}
        handles={[{ id: 'p', label: 'the point', x: i / D, y: j / D, colour: INK.exact, step: 1 / D, set: move }]}
        draw={(ctx, f) => {
          const at = (k: number): [number, number] => [f.x(path[2 * k]), f.y(path[2 * k + 1])];
          for (let k = 1; k < n; k++) line(ctx, ...at(k - 1), ...at(k), 'rgba(52, 211, 153, 0.45)', lv > 4 ? 1.2 : 1.8);
          // the stretch of the curve around each visit
          const wide = Math.max(2, Math.round(n / 90));
          visits.forEach((t, v) => {
            const mid = t * n;
            const [a, z] = [Math.max(0, Math.round(mid - wide - 0.5)), Math.min(n - 1, Math.round(mid + wide - 0.5))];
            for (let k = a + 1; k <= z; k++) line(ctx, ...at(k - 1), ...at(k), VISIT[v % 4], 4);
            const [x, y] = at(a);
            disc(ctx, x, y, 9, INK.background);
            label(ctx, String(v + 1), x, y, VISIT[v % 4], 'center', FONT);
          });
          ring(ctx, f.x(i / D), f.y(j / D), 9, INK.exact);
          // time as a line below the square
          const y = f.y(-0.09);
          line(ctx, f.x(0), y, f.x(1), y, INK.axis, 3);
          visits.forEach((t, v) => {
            line(ctx, f.x(t), y - 8, f.x(t), y + 8, VISIT[v % 4], 3);
            label(ctx, String(v + 1), f.x(t), y - 15, VISIT[v % 4], 'center', FONT);
          });
          axes(ctx, { ...f, top: y, height: 6 }, [0, 0.25, 0.5, 0.75, 1], [], (s) => (s === 0 ? 'time 0' : String(s)));
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the curve, drawn {lv} levels deep</Key>
          {visits.map((_, v) => <Key key={v} colour={VISIT[v % 4]}>visit {v + 1}</Key>)}
        </Legend>
        <OptionGroup aria-label="Curve" options={[{ value: 'hilbert' as CurveName, label: 'Hilbert' }, { value: 'peano' as CurveName, label: 'Peano' }]} value={curve} onValueChange={(c) => {
          setCurve(c);
          setAt(c === 'hilbert' ? [8, 4] : [6, 12]);
        }} />
        <LabeledSlider label="Levels drawn" value={lv} min={1} max={most} onValueChange={setLevel} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={`(${textQ(q(i, D))}, ${textQ(q(j, D))})`} label="point (drag it)" />
          <Stat value={several(visits.length, 'visit')} label="over the whole journey" tone="amber" alarming={visits.length > 1} />
          <Stat value={visits.map((t) => t.toFixed(4)).join(', ')} label="times of the visits, rounded" tone="blue" />
        </div>
        <DemoCallout>
          {visits.length > 1
            ? `The curve comes to this one point ${visits.length === 2 ? 'twice' : visits.length === 3 ? 'three times' : 'four times'}, at different times. The drawing only comes close, because it is cut off after a few levels. The times are worked out ${DEEP} levels deep, from whole numbers.`
            : edge
              ? 'Here the curve comes by only once. Try points inside the square whose coordinates are halves, quarters or thirds.'
              : 'The curve passes this point only once. That is not the rule: move to another corner of the grid.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
