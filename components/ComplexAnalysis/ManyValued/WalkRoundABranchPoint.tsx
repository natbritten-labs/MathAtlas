'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { abs, arg, cx, formatComplex, isFinite2, polar, sub, TAU, type Complex } from '@/lib/complex/arithmetic';
import { densify, Follower } from '@/lib/complex/continuation';
import type { Formula } from '@/lib/complex/formula';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, Legend, PortraitKey, tidyZero, useFormula, useLoop, within } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Carry one value of a many-valued function along with you, by continuity, and see what comes home. */

const VIEW = { re: 0, im: 0, half: 2.4 };
const START = cx(1.2, 0);
const PRESETS = [
  { label: '√z', value: 'sqrt(z)' },
  { label: 'log z', value: 'log(z)' },
  { label: 'z^(1/3)', value: 'z^(1/3)' },
  { label: '√(z² − 1)', value: 'sqrt(z^2 - 1)' },
  { label: 'log(z)/2 + √z', value: 'log(z)/2 + sqrt(z)' },
];
const KEEP = 1500;

interface Walk {
  z: Complex;
  /** Where it began: `path` forgets its oldest points on a long walk. */
  start: { z: Complex; value: Complex };
  path: Complex[];
  values: Complex[];
}
const begin = (follower: Follower, z: Complex): Walk => {
  const value = follower.moveTo(z);
  return { z, start: { z, value }, path: [z], values: [value] };
};

export function WalkRoundABranchPoint() {
  const [f, setF] = useFormula('sqrt(z)');
  const follower = useRef<Follower | null>(null);
  const [walk, setWalk] = useState<Walk>(() => begin(new Follower(f), START));
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const restart = useCallback((g: Formula, z: Complex) => {
    follower.current = new Follower(g);
    setWalk(begin(follower.current, z));
  }, []);
  useEffect(() => restart(f, START), [f, restart]);

  const here = useRef(walk.z);
  here.current = walk.z;
  const go = (to: Complex) => {
    const g = (follower.current ??= new Follower(f));
    const steps = densify([here.current, to], 0.01).slice(1);
    const values = steps.map((z) => g.moveTo(z));
    here.current = to;
    if (!isFinite2(values[values.length - 1] ?? cx(0))) return restart(f, abs(to) < 1e-6 ? START : to);
    setWalk((w) => ({ ...w, z: to, path: [...w.path, ...steps].slice(-KEEP), values: [...w.values, ...values].slice(-KEEP) }));
  };

  const left = useRef(0);
  useLoop(box, running, (dt) => {
    const by = Math.min(left.current, dt * 2.2);
    left.current -= by;
    const z = here.current;
    go(polar(Math.max(0.3, abs(z)), arg(z) + by));
    if (left.current <= 0) setRunning(false);
  });

  const { z, start, path, values } = walk;
  const value = values[values.length - 1];
  const principal = f.at(z.re, z.im);
  const gap = isFinite2(value) && isFinite2(principal) ? abs(sub(value, principal)) : 0;
  const changed = gap > 1e-6;
  const reach = Math.max(1.6, Math.min(40, 1.15 * Math.max(...values.map((v) => (isFinite2(v) ? abs(v) : 0)))));
  const back = path.length > 60 && abs(sub(z, start.z)) < 0.12;

  return (
    <DemoFrame>
      <div ref={box} className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text}, with the path walked`}
          caption="Your walk, over the principal value"
          handles={[{ id: 'z', label: 'The walker z', z, tag: 'z', onMove: (to) => {
            setRunning(false);
            go(within(to, 2.35));
          } }]}
          overlay={(pen) => {
            pen.line(path, INK.white, { width: 2.5, halo: true });
            pen.dot(start.z, INK.white, 4);
          }}
        />
        <Plane
          view={{ re: 0, im: 0, half: reach }}
          label="The value carried along"
          caption="The value you carry, w"
          overlay={(pen) => {
            pen.line(values, INK.output, { width: 2 });
            pen.dot(start.value, INK.white, 4);
            if (changed) pen.dot(principal, INK.other, 5);
            pen.arrow(cx(0), value, INK.output, 2.5);
            pen.text(value, 'w', INK.output);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={running} onClick={() => {
            left.current = TAU;
            setRunning(true);
          }}>Walk once round 0</ActionButton>
          <ActionButton onClick={() => {
            setRunning(false);
            restart(f, START);
          }}>Start again</ActionButton>
        </div>
        <Legend items={[[INK.output, 'the value carried by continuity'], [INK.other, 'the principal value, when it differs'], [INK.white, 'where you began']]} />
        <PortraitKey />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={formatComplex(tidyZero(value, 1e-6), 3)} label="value carried" />
          <DemoStat value={formatComplex(tidyZero(principal, 1e-6), 3)} label="principal value at the same z" />
        </div>
        <DemoCallout tone={changed ? 'rose' : undefined}>
          {changed
            ? `${back ? 'You are back where you began, with a different value' : 'You have crossed the line where the colours jump, and the value you carry did not jump with them'}. It differs from the principal one by ${formatComplex(tidyZero(sub(value, principal), 1e-6), 3)}. Both are true values of ${f.text}.`
            : path.length < 40
              ? 'Take z for a walk. The value in the second picture moves smoothly, never jumping, whatever the colours underfoot do.'
              : 'The value you carry agrees with the principal one here. Now go right round a point where all the colours crowd together.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
