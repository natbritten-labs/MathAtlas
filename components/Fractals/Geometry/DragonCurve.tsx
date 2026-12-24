'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { dragonPoints } from '@/lib/fractals/curves';
import { CanvasBox, DemoCallout, INK, PIECES, count, fitBox, polyline, useCanvas, useSimLoop } from '../shared/kit';

/** A strip of paper folded in half again and again, then opened so that every crease has the same angle. */
export function DragonCurve() {
  const [folds, setFolds] = useState(10);
  const [angle, setAngle] = useState(90);
  const [four, setFour] = useState(false);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setAngle((a) => Math.max(90, a - 22 * dt));
    if (angle <= 90) setRunning(false);
  }, running, box);
  const copies = four && angle === 90;
  const points = useMemo(() => dragonPoints(folds, (angle * Math.PI) / 180), [folds, angle]);

  const ref = useCanvas((ctx, w, h) => {
    const n = points.length;
    const turn = (q: number, x: number, y: number): [number, number] => (q === 0 ? [x, y] : q === 1 ? [-y, x] : q === 2 ? [-x, -y] : [y, -x]);
    const all = (copies ? [0, 1, 2, 3] : [0]).map((q) => Array.from({ length: n / 2 }, (_, k) => turn(q, points[2 * k], points[2 * k + 1])));
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const run of all) for (const [x, y] of run) [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    const f = fitBox({ x0, x1, y0, y1 }, w, h, 14);
    all.forEach((run, q) => {
      // Rounded corners at right angles, or the strip seems to touch itself where it only turns.
      const pts: [number, number][] = [];
      run.forEach(([x, y], k) => {
        if (angle < 120 && f.unit > 5 && k && k < run.length - 1) {
          const [a, b] = [run[k - 1], run[k + 1]];
          pts.push([f.x(x + 0.25 * (a[0] - x)), f.y(y + 0.25 * (a[1] - y))], [f.x(x + 0.25 * (b[0] - x)), f.y(y + 0.25 * (b[1] - y))]);
        } else pts.push([f.x(x), f.y(y)]);
      });
      polyline(ctx, pts, PIECES[q], f.unit > 8 ? 2 : 1.2);
    });
  }, [points, copies, angle]);

  const ends = Math.hypot(points[points.length - 2], points[points.length - 1]);
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="block h-80 w-full sm:h-96" role="img" aria-label={`Dragon curve of ${folds} folds opened to ${Math.round(angle)} degrees`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Folds" value={folds} min={1} max={14} onValueChange={setFolds} />
        <LabeledSlider
          label="Angle at every crease"
          displayValue={`${Math.round(angle)}°`}
          value={Math.round(angle)}
          min={90}
          max={180}
          onValueChange={(v) => {
            setRunning(false);
            setAngle(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary={!running}
            onClick={() => {
              if (!running) setAngle(180);
              setRunning(!running);
            }}
          >
            {running ? 'Pause' : 'Bend it from flat'}
          </ActionButton>
          <ToggleButton pressed={four} onPressedChange={setFour} disabled={angle !== 90}>
            Four dragons round a point
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(2 ** folds)} label="layers when folded" />
          <DemoStat value={count(2 ** folds - 1)} label="creases" />
          <DemoStat value={ends.toFixed(2)} label="between its ends, in panels" />
        </div>
        <DemoCallout>
          {copies
            ? `Four copies turned about one end never use the same panel twice${folds > 11 ? ', and near the middle they have already covered every line of the grid' : ''}. In the limit dragons like these tile the whole plane.`
            : angle > 90
              ? 'The order of the creases never changes, only how far each is opened. At exactly 90° the strip stops short of crossing itself.'
              : folds < 5
                ? `A strip folded ${folds} ${folds === 1 ? 'time' : 'times'}. An ordinary sheet gives up at about seven.`
                : 'The strip touches itself at corners but never crosses itself and never runs along itself. Its limit is not really a curve with a width of nothing: it fills a region with an area.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
