'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { vec } from '@/lib/geometry/core';
import { wedgeArea, wedgeBox, wedgePolygon, wedgePose } from '@/lib/geometry/area';
import { makeBoard } from '../shared/board';
import { INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * A circle cut into n wedges, unrolled into a row of wedges pointing
 * alternately down and up: as n grows the row becomes a rectangle πr by r.
 */

const R = 2;
const VIEW = { xMin: -3.9, xMax: 3.9, yMin: -3.5, yMax: 3.5 };
const TOP = '#fbbf24';
const BOTTOM = '#a3e635';
const DURATION = 6;

function stage(t: number): string {
  if (t <= 0.001) return 'The circle, cut into equal wedges like a cake.';
  if (t < 0.18) return 'The two halves come apart.';
  if (t < 0.73) return 'Each half unrolls: its curved edge straightens out like a bending ruler, and the wedges fan out into a comb.';
  if (t < 0.999) return 'The two combs slide together, teeth between teeth.';
  return 'Half the circumference along the top, half along the bottom, and the radius up the side: nearly a rectangle πr by r.';
}

export function WedgesPanel() {
  const [n, setN] = useState(12);
  const [t, setT] = useState(1);
  const [running, setRunning] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;

  // The finished row, measured from the drawn wedges.
  const row = useMemo(() => {
    const pts = Array.from({ length: n }, (_, k) => wedgePolygon(wedgePose(k, n, R, 1), R, n, 48)).flat();
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return { width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), x0: Math.min(...xs), y0: Math.min(...ys) };
  }, [n]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.grid(1);
      const steps = Math.max(3, Math.ceil(96 / n));
      if (t <= 0.001) b.circle(vec(0, 0), R, { colour: INK.construct, width: 1 });
      for (let k = 0; k < n; k++) {
        const colour = k < n / 2 ? TOP : BOTTOM;
        b.polygon(wedgePolygon(wedgePose(k, n, R, t), R, n, steps), { fill: `${colour}40`, colour, width: n > 40 ? 0.75 : 1.25 });
      }
      if (t <= 0.001) {
        b.segment(vec(0, 0), vec(R, 0), { colour: INK.text, width: 1.5 });
        b.text(vec(R / 2, 0), 'r = 2', { colour: INK.text, align: 'center', dy: 16 });
      }
      if (t >= 0.999) {
        const box = wedgeBox(R, n);
        b.polygon(
          [vec(row.x0, row.y0), vec(row.x0 + row.width, row.y0), vec(row.x0 + row.width, row.y0 + row.height), vec(row.x0, row.y0 + row.height)],
          { colour: INK.measured, width: 1, dash: [3, 3] },
        );
        const w = Math.PI * R;
        b.polygon([vec(-w / 2, -R / 2), vec(w / 2, -R / 2), vec(w / 2, R / 2), vec(-w / 2, R / 2)], { colour: INK.exact, width: 1.5, dash: [6, 4] });
        b.text(vec(0, box.height / 2), `πr = ${fixed(w, 2)}`, { colour: INK.exact, align: 'center', dy: -12 });
        b.text(vec(row.x0 + row.width, 0), 'r', { colour: INK.exact, dx: 8, dy: 4 });
      }
    },
    [n, t, row],
  );

  useAnimationLoop((dt) => {
    const next = tRef.current + Math.min(dt, 0.05) / DURATION;
    if (next >= 1) {
      setT(1);
      setRunning(false);
    } else setT(next);
  }, running);

  const exactArea = n * wedgeArea(R, n);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[340px] w-full md:h-[400px]"
          role="img"
          aria-label={`A circle of radius 2 cut into ${n} wedges, ${Math.round(t * 100)}% of the way to being laid out in a row. ${stage(t)}`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && t >= 1) setT(0);
            setRunning((r) => !r);
          }}
          onStep={() => setT((v) => Math.min(1, v + 0.05))}
          onReset={() => {
            setRunning(false);
            setT(0);
          }}
          resetLabel="Back to the circle"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Number of wedges, n" value={n} displayValue={String(n)} min={4} max={64} step={2} onValueChange={setN} />
          <LabeledSlider
            label="Unrolling"
            value={t}
            displayValue={`${Math.round(t * 100)}%`}
            min={0}
            max={1}
            step={0.005}
            onValueChange={(v) => {
              setRunning(false);
              setT(v);
            }}
          />
        </div>
        <DemoCallout>{stage(t)}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="the wedges together: n × ½r² × 2π/n = πr²" value={fixed(exactArea, 2)} tone="teal" />
          <DemoStat label={`row’s width, measured (πr = ${fixed(Math.PI * R, 2)})`} value={fixed(row.width, 2)} />
          <DemoStat label={`row’s height, measured (r = ${fixed(R, 2)})`} value={fixed(row.height, 2)} />
          <DemoStat label="box round the row, width × height" value={fixed(row.width * row.height, 2)} />
        </div>
        <Legend>
          <Key colour={TOP}>top half: points down</Key>
          <Key colour={BOTTOM}>bottom half: points up</Key>
          <Key colour={INK.measured} dashed>
            box round the row
          </Key>
          <Key colour={INK.exact} dashed>
            rectangle πr × r
          </Key>
        </Legend>
        <DemoNote>
          The radius is 2 units; areas are in square units. The row is measured from the wedges as drawn. Its edges are
          scalloped and its ends slanted, so the box round it is a little bigger than the wedges; as n grows the scallops
          flatten, the width closes in on πr, the height on r, and the box on πr² = {fixed(Math.PI * R * R, 2)}. The
          wedges themselves never change: their area is πr² for every n.
        </DemoNote>
      </DemoControls>
    </>
  );
}
