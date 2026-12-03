'use client';

import React, { useEffect, useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type Vec, add, polar, vec } from '@/lib/geometry/core';
import { rollingWheel } from '@/lib/geometry/circles';
import { makeBoard } from '../shared/board';
import { INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * A wheel of diameter 1 with a painted rim rolls one turn along a line,
 * laying its paint down as it goes: the stripe is π long.
 */

const D = 1;
const END = Math.PI * D;
/** Rolling speed, units per second. */
const SPEED = 0.6;
const VIEW = { xMin: -0.45, xMax: 3.95, yMin: -0.5, yMax: 1.3 };

export function RollPanel() {
  const [s, setS] = useState(0);
  const [running, setRunning] = useState(false);

  useAnimationLoop((dt) => setS((old) => Math.min(END, old + dt * SPEED)), running);
  useEffect(() => {
    if (running && s >= END) setRunning(false);
  }, [running, s]);

  const wheel = rollingWheel(D, s);
  const r = D / 2;

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      // The ground, with a ruler in units of the diameter.
      b.segment(vec(VIEW.xMin - 1, 0), vec(VIEW.xMax + 1, 0), { colour: INK.construct, width: 1.5 });
      for (let k = 0; k <= 3; k++) {
        b.segment(vec(k, 0), vec(k, -0.08), { colour: INK.muted, width: 1.25 });
        b.text(vec(k, -0.08), String(k), { colour: INK.muted, align: 'center', dy: 14 });
      }
      b.segment(vec(END, 0.02), vec(END, -0.3), { colour: INK.exact, width: 1.5, dash: [4, 3] });
      b.text(vec(END, -0.3), 'π ≈ 3.14159', { colour: INK.exact, align: 'center', dy: 14 });
      // The paint laid down so far.
      if (s > 0) b.segment(vec(0, 0), vec(s, 0), { colour: INK.result, width: 6 });
      // The path of the point that started at the bottom (a cycloid).
      const trail: Vec[] = [];
      for (let k = 0; k <= 80; k++) trail.push(rollingWheel(D, (s * k) / 80).marker);
      b.path(trail, { colour: INK.angle, width: 1.25, dash: [3, 4] });
      // The wheel: spokes turning with it, the used-up part of the rim plain, the rest still painted.
      const { centre, turned, marker } = wheel;
      b.circle(centre, r, { colour: INK.construct, width: 1.5, fill: 'rgba(148, 163, 184, 0.06)' });
      if (turned < 2 * Math.PI - 1e-9) b.arc(centre, r, -Math.PI / 2, (3 * Math.PI) / 2 - turned, { colour: INK.result, width: 6 });
      for (let k = 1; k < 4; k++) {
        b.segment(centre, add(centre, polar(r, -Math.PI / 2 - turned + (k * Math.PI) / 2)), { colour: INK.construct, width: 1 });
      }
      // The diameter through the starting point, labelled 1.
      const top = add(centre, polar(r, Math.PI / 2 - turned));
      b.segment(marker, top, { colour: INK.cosine, width: 2 });
      b.text(centre, 'd = 1', { colour: INK.cosine, dx: 8, dy: -6 });
      b.point(centre, INK.text, 2.5);
      b.point(marker, INK.angle, 5);
    },
    [s],
  );

  const reset = () => {
    setRunning(false);
    setS(0);
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[240px] w-full sm:h-[300px]"
          role="img"
          aria-label={`A wheel of diameter 1 unit has rolled ${fixed(s, 3)} units, ${fixed(s / END, 2)} of a turn, laying a painted stripe of the same length.`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (s >= END) setS(0);
            setRunning((r) => !r);
          }}
          onStep={() => setS((old) => Math.min(END, old + END / 12))}
          onReset={reset}
        />
        <LabeledSlider
          label="Distance rolled"
          value={s}
          displayValue={`${fixed(s, 3)} units`}
          min={0}
          max={END}
          step={0.001}
          onValueChange={(v) => {
            setRunning(false);
            setS(v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="turns of the wheel" value={fixed(s / END, 3)} />
          <DemoStat label="paint laid down" value={`${fixed(s, 3)} units`} tone="emerald" />
          <DemoStat label="paint left on the rim" value={`${fixed(END - s, 3)} units`} />
          <DemoStat label="laid down ÷ diameter" value={fixed(s / D, 3)} tone="teal" />
        </div>
        {s >= END && (
          <DemoCallout tone="teal">
            One full turn: the whole rim is on the ground, and the stripe is π ≈ 3.142 diameters long. The circumference of
            a circle is π times its diameter.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.result}>painted rim, and the stripe it leaves</Key>
          <Key colour={INK.cosine}>a diameter, length 1</Key>
          <Key colour={INK.angle} dashed>
            path of the point that started at the bottom
          </Key>
        </Legend>
        <DemoNote>
          The wheel rolls without slipping, so each bit of rim touches the ground exactly once and lays down its own
          length of paint. The ruler is marked in diameters; the stripe passes 3 and stops a little beyond it.
        </DemoNote>
      </DemoControls>
    </>
  );
}
