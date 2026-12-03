'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { type Vec, add, dist, dot, midpoint, scale, sub, vec } from '@/lib/geometry/core';
import { type Ellipse, ellipsePoint, ellipsePointToward, gardenerEllipse } from '@/lib/geometry/conics';
import { useBoard } from '../shared/board';
import { INK, SIDES, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { num, units } from './format';

/**
 * The gardener's ellipse: a loop of string round two pins and a pencil. Drag
 * the pencil (the string keeps it taut) or press Play, and the trace builds up.
 */

const VIEW = { xMin: -4.6, xMax: 4.6, yMin: -3.3, yMax: 3.3 };
/** The pencil's track is remembered in this many slices of the parameter. */
const BINS = 360;

type Id = 'F1' | 'F2' | 'P';

/** The ellipse parameter θ of a point on it (P = centre + a cos θ along the major axis + b sin θ across). */
function parameterOf(E: Ellipse, p: Vec): number {
  const q = sub(p, E.centre);
  const m = E.major;
  return Math.atan2(dot(q, vec(-m.y, m.x)) / E.b, dot(q, m) / E.a);
}

const bin = (theta: number) => ((Math.floor(((theta + 2 * Math.PI) % (2 * Math.PI)) / ((2 * Math.PI) / BINS)) % BINS) + BINS) % BINS;

export function GardenerPanel() {
  const [loop, setLoop] = useState(10);
  const [running, setRunning] = useState(false);
  const [showAxes, setShowAxes] = useState(true);
  const trace = useRef<{ key: string; bins: boolean[]; last: number | null }>({ key: '', bins: [], last: null });

  const pencilOn = (E: Ellipse | null, p: Vec): Vec | null => (E ? (ellipsePointToward(E, p) ?? ellipsePoint(E, 0)) : null);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { F1: vec(-1.8, 0), F2: vec(1.8, 0), P: vec(0.6, 2.5) },
    constrain: (id, p, all) => {
      if (id !== 'P') return vec(clamp(p.x, -3.4, 3.4), clamp(p.y, -2.4, 2.4));
      return pencilOn(gardenerEllipse(all.F1, all.F2, loop), p) ?? all.P;
    },
    deps: [loop, showAxes],
    draw: (b, { F1, F2, P }) => {
      b.grid(1);
      const E = gardenerEllipse(F1, F2, loop);
      const pencil = pencilOn(E, P);
      if (E && pencil) {
        // the whole ellipse, as predicted
        const outline: Vec[] = [];
        for (let i = 0; i <= 240; i++) outline.push(ellipsePoint(E, (2 * Math.PI * i) / 240));
        b.path(outline, { colour: INK.exact, width: 1.25, dash: [5, 5] });

        // what the pencil has drawn so far
        const key = `${F1.x},${F1.y},${F2.x},${F2.y},${loop}`;
        const t = trace.current;
        if (t.key !== key) {
          t.key = key;
          t.bins = new Array(BINS).fill(false);
          t.last = null;
        }
        const now = parameterOf(E, pencil);
        const from = t.last ?? now;
        let delta = Math.atan2(Math.sin(now - from), Math.cos(now - from));
        if (Math.abs(delta) > Math.PI / 2) delta = 0; // a jump, not a stroke
        const steps = Math.max(1, Math.ceil(Math.abs(delta) / ((2 * Math.PI) / BINS)) * 2);
        for (let i = 0; i <= steps; i++) t.bins[bin(from + (delta * i) / steps)] = true;
        t.last = now;
        let run: Vec[] = [];
        const runs: Vec[][] = [];
        for (let i = 0; i <= BINS; i++) {
          const k = i % BINS;
          if (t.bins[k]) {
            run.push(ellipsePoint(E, (2 * Math.PI * k) / BINS), ellipsePoint(E, (2 * Math.PI * (k + 1)) / BINS));
          } else if (run.length) {
            runs.push(run);
            run = [];
          }
        }
        if (run.length) runs.push(run);
        for (const r of runs) b.path(r, { colour: INK.result, width: 3.5 });

        if (showAxes) {
          const w = vec(-E.major.y, E.major.x);
          const O = E.centre;
          const B = add(O, scale(w, E.b));
          const C = add(O, scale(E.major, E.c));
          b.segment(O, B, { colour: INK.angle, width: 1.75 });
          b.segment(O, C, { colour: INK.angle, width: 1.75 });
          b.segment(B, C, { colour: INK.angle, width: 1.75, dash: [4, 3] });
          if (E.c > 0.05) b.angle(O, B, C, { colour: INK.angle, radiusPx: 10, right: true });
          b.text(midpoint(O, B), 'b', { colour: INK.angle, dx: -10, dy: 4 });
          b.text(midpoint(O, C), 'c', { colour: INK.angle, align: 'center', dy: 16 });
          b.text(midpoint(B, C), 'a', { colour: INK.angle, dx: 8, dy: -4 });
          b.point(O, INK.angle, 3);
        }

        // the string: pin, pencil, pin, and back along the gap between the pins
        b.segment(F1, F2, { colour: INK.construct, width: 1.5 });
        b.segment(F1, pencil, { colour: SIDES[0], width: 2.5 });
        b.segment(F2, pencil, { colour: SIDES[1], width: 2.5 });
        b.handle(pencil, 'P');
      } else {
        // the loop is too short: it hangs taut along the gap between the pins
        b.segment(F1, F2, { colour: INK.sine, width: 2.5 });
      }
      b.handle(F1, 'F_1', INK.handle);
      b.handle(F2, 'F_2', INK.handle);
    },
  });

  const { F1, F2, P } = points;
  const E = gardenerEllipse(F1, F2, loop);
  const pencil = pencilOn(E, P);
  const gap = dist(F1, F2);
  const pf1 = pencil ? dist(pencil, F1) : null;
  const pf2 = pencil ? dist(pencil, F2) : null;

  useAnimationLoop((dt) => {
    if (!E || !pencil) return;
    const next = ellipsePoint(E, parameterOf(E, pencil) + dt * 1.2);
    setPoints((old) => ({ ...old, P: next }));
  }, running && E !== null);

  const clear = () => {
    trace.current.key = '';
    setPoints((old) => ({ ...old }));
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[320px] w-full touch-none sm:h-[380px]"
          aria-label={`Two pins F1 and F2 ${num(gap, 2)} units apart and a loop of string ${num(loop, 1)} units long. ${E ? `The pencil traces an ellipse with semi-axes ${num(E.a, 2)} and ${num(E.b, 2)}.` : 'The loop is too short to go round the pins with the pencil.'} Drag the pins or the pencil P, or focus the picture and use the arrow keys (Space picks the next point).`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Length of the loop" value={loop} min={3} max={12} step={0.1} onValueChange={setLoop} displayValue={units(loop, 1)} />
          <div className="flex flex-wrap items-end gap-2">
            <ActionButton onClick={() => setRunning((r) => !r)} primary={!running} disabled={!E}>
              {running ? 'Pause' : 'Play'}
            </ActionButton>
            <ActionButton onClick={clear}>Clear the trace</ActionButton>
            <ActionButton onClick={() => setPoints((old) => ({ ...old, F1: vec(0, 0), F2: vec(0, 0) }))}>Pins together</ActionButton>
            <ToggleButton pressed={showAxes} onPressedChange={setShowAxes}>
              Show a, b, c
            </ToggleButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="PF_1, measured" value={units(pf1)} tone="cyan" />
          <DemoStat label="PF_2, measured" value={units(pf2)} tone="rose" />
          <DemoStat label="PF_1 + PF_2, measured" value={units(pf1 !== null && pf2 !== null ? pf1 + pf2 : null)} />
          <DemoStat label="loop minus pin gap = 2a, predicted" value={units(E ? 2 * E.a : null)} tone="teal" />
          <DemoStat label="a, b, c" value={E ? `${num(E.a, 2)}, ${num(E.b, 2)}, ${num(E.c, 2)}` : '—'} tone="violet" />
          <DemoStat label="a^2 and b^2 + c^2" value={E ? `${num(E.a * E.a, 2)} = ${num(E.b * E.b + E.c * E.c, 2)}` : '—'} tone="violet" />
          <DemoStat label="eccentricity e = c / a" value={num(E?.e)} tone="teal" />
          <DemoStat label="the curve" value={!E ? 'none' : E.c < 1e-9 ? 'Circle' : 'Ellipse'} tone="emerald" />
        </div>
        {!E && (
          <DemoCallout tone="amber">
            {`The loop (${num(loop, 1)} units) has to be longer than twice the gap between the pins (${num(2 * gap, 2)} units) to leave the pencil any room: no ellipse. Lengthen the loop or bring the pins closer.`}
          </DemoCallout>
        )}
        {E && E.c < 1e-9 && (
          <DemoCallout tone="blue">The pins are together: the pencil stays one distance from them and draws a circle, an ellipse with e = 0.</DemoCallout>
        )}
        {E && E.e > 0.9 && (
          <DemoCallout tone="blue">The pins are nearly as far apart as the string allows: a long thin ellipse, with e close to 1.</DemoCallout>
        )}
        <Legend>
          <Key colour={SIDES[0]}>PF<sub>1</sub></Key>
          <Key colour={SIDES[1]}>PF<sub>2</sub></Key>
          <Key colour={INK.result}>traced by the pencil</Key>
          <Key colour={INK.exact} dashed>
            the whole ellipse
          </Key>
          {showAxes && <Key colour={INK.angle}>the right triangle with sides a, b, c</Key>}
        </Legend>
        <DemoNote>
          Drag the pencil P round (the string keeps it taut), or press Play; drag the blue pins to change the shape. The loop goes
          round both pins and the pencil, so PF<sub>1</sub> + PF<sub>2</sub> is the loop minus the gap between the pins, whatever P does. Lengths are
          measured from the drawing.
        </DemoNote>
      </DemoControls>
    </>
  );
}
