'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { FLAG, largestGap, TARGETS } from '@/lib/functions/targets';
import { applySteps, transformed, transformText, type Step } from '@/lib/functions/transforms';
import { INK } from '../shared/palette';
import { Curve, Label, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const MOVES: { label: string; step: Step }[] = [
  { label: 'Left 1', step: { kind: 'right', by: -1 } },
  { label: 'Right 1', step: { kind: 'right', by: 1 } },
  { label: 'Up 1', step: { kind: 'up', by: 1 } },
  { label: 'Down 1', step: { kind: 'up', by: -1 } },
  { label: 'Twice as wide', step: { kind: 'wide', by: 2 } },
  { label: 'Half as wide', step: { kind: 'wide', by: 0.5 } },
  { label: 'Twice as tall', step: { kind: 'tall', by: 2 } },
  { label: 'Half as tall', step: { kind: 'tall', by: 0.5 } },
  { label: 'Flip left–right', step: { kind: 'flipX', by: 0 } },
  { label: 'Flip upside down', step: { kind: 'flipY', by: 0 } },
];
const name = (step: Step) => MOVES.find((m) => m.step.kind === step.kind && m.step.by === step.by)?.label.toLowerCase() ?? '';
const MOST = 14;

/** Build a transformation one move at a time until the graph lies on the target. */
export function MatchTheGraph() {
  const [which, setWhich] = useState(0);
  const [steps, setSteps] = useState<Step[]>([]);
  const target = TARGETS[which];
  const now = useMemo(() => applySteps(steps), [steps]);
  const f = useMemo(() => transformed(FLAG, now), [now]);
  const goal = useMemo(() => transformed(FLAG, target), [target]);
  const gap = largestGap(FLAG, now, target);
  const done = gap < 1e-9;
  const swapped = steps.length >= 2 ? applySteps([...steps.slice(0, -2), steps[steps.length - 1], steps[steps.length - 2]]) : null;
  // Compare the moves themselves: far off the chart two different graphs would look alike.
  const matters = swapped && (['a', 'b', 'h', 'k'] as const).some((key) => swapped[key] !== now[key]);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-8, 8]} y={[-5, 5]} label="A target graph and your graph">
          {(s) => (
            <>
              <Curve f={goal} s={s} colour={INK.g} width={6} opacity={0.4} />
              <Curve f={f} s={s} width={2.6} />
              <Label x={s.box.right - 4} y={s.box.top + 12} anchor="end" colour={INK.f} size={13}>
                y = {transformText(now)}
              </Label>
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.g, label: 'target' },
            { colour: INK.f, label: 'yours' },
          ]}
        />
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {MOVES.map((m) => (
            <ActionButton key={m.label} onClick={() => setSteps([...steps, m.step])} disabled={steps.length >= MOST}>
              {m.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <ActionButton onClick={() => setSteps(steps.slice(0, -1))} disabled={!steps.length}>
            Undo
          </ActionButton>
          <ActionButton onClick={() => setSteps([])} disabled={!steps.length}>
            Start over
          </ActionButton>
          <ActionButton
            primary={done}
            onClick={() => {
              setWhich((which + 1) % TARGETS.length);
              setSteps([]);
            }}
          >
            Another target
          </ActionButton>
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          {done
            ? `Matched: the target is y = ${transformText(target)}${steps.length ? `, reached with ${steps.length === 1 ? 'one move' : `${steps.length} moves`}` : ''}.`
            : steps.length === 0
              ? 'Press the moves below the chart to carry the orange graph onto the wide cyan one.'
              : `So far: ${steps.map(name).join(', ')}. The farthest the two graphs are apart is ${show(gap, 3)}.`}
          {swapped &&
            (matters
              ? ` Your last two moves do not swap: doing them the other way round would give y = ${transformText(swapped)}.`
              : ' Your last two moves could be done in either order.')}
          {steps.length >= MOST && ` That is ${MOST} moves, the most this demo keeps. Undo some to go on.`}
        </DemoCallout>
        <DemoNote>Stretches and squashes work outwards from the axes, so a graph that has already been shifted moves as well as changing size.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
