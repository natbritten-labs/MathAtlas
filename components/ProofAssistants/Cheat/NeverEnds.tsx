'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { HURKENS } from '@/lib/proof-assistants/cheats';
import { run } from '@/lib/proof-assistants/reduce';
import { arithmeticKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { Axes, Board, Box, Code, PixelSvg, linear, niceTicks, pathThrough, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';
import { StepButtons, TraceView, useSteps } from '../shared/TraceView';

const PARADOX = HURKENS.split('\ntheorem')[0];
const LIMIT = 240;
const HONEST = '3 * 4 + 5';
const LINES = [
  ['Pow S', 'the collections of things of type S'],
  ['U', 'a type so general that it can hold a picture of its own collections'],
  ['Delta', 'the things that are not among their own members, in a roundabout form'],
  ['Omega', 'a member of U built to be caught by Delta'],
  ['loop', 'the argument that Omega both is and is not in Delta'],
] as const;

export function NeverEnds() {
  const [id, setId] = useState<'loop' | 'sum'>('loop');
  const [floors, setFloors] = useState(false);
  const { trace, sizes, rounds, refused } = useMemo(() => {
    const refused = checkFile(PARADOX, arithmeticKernel()).lines.find((l) => !l.ok)!;
    const { kernel } = checkFile(PARADOX, arithmeticKernel(), { universes: false });
    const trace = run(readTerm(id === 'loop' ? 'loop' : HONEST, kernel).term, kernel, LIMIT);
    const text = trace.frames.map((f) => f.before + f.part + f.after);
    return { trace, refused, sizes: text.map((t) => t.length), rounds: text.map((t) => Math.max(0, ...[...t.matchAll(/(?:tau \(sigma \(?)+Omega/g)].map((m) => m[0].split('tau').length - 1))) };
  }, [id]);
  const steps = useSteps(trace, id, id === 'loop' ? 45 : 6);
  const blocked = id === 'loop' && floors;
  return (
    <DemoFrame>
      <Board>
        {blocked ? (
          <Box tone={INK.good} title="✕ Refused, so there is nothing to run">
            <Code text={PARADOX.split('\n')[1]} small />
            <p className="mt-2 text-xs" style={{ color: INK.dim }}>{sentence(refused.message!)}</p>
          </Box>
        ) : (
          <>
            <TraceView trace={trace} steps={steps} title={id === 'loop' ? 'Running the paradox' : `Running ${HONEST}`} />
            <PixelSvg height={200} label={`Length of the term at each step. ${trace.finished ? 'It ends.' : 'It keeps growing.'}`}>
              {(w, h) => {
                const box = { left: 44, right: w - 12, top: 28, bottom: h - 34 };
                const top = Math.max(...sizes) * 1.05;
                const x = linear(0, sizes.length - 1, box.left, box.right);
                const y = linear(0, top, box.bottom, box.top);
                const path = (n: number) => pathThrough(sizes.slice(0, n).map((s, i) => [x(i), y(s)] as const));
                return (
                  <>
                    <Axes box={box} x={x} y={y} xTicks={niceTicks(0, sizes.length - 1, 4)} yTicks={niceTicks(0, top, 3)} xLabel="steps of computation" yLabel="length of the term, in characters" />
                    <path d={path(sizes.length)} fill="none" stroke={INK.slate} strokeWidth={1.2} opacity={0.6} />
                    <path d={path(steps.at + 1)} fill="none" stroke={trace.finished ? INK.good : INK.bad} strokeWidth={2} />
                    <circle cx={x(steps.at)} cy={y(sizes[steps.at])} r={4} fill={INK.picked} />
                  </>
                );
              }}
            </PixelSvg>
          </>
        )}
        {id === 'loop' && (
          <dl className="grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-1 text-xs">
            {LINES.map(([name, what]) => <React.Fragment key={name}><dt className="font-mono" style={{ color: INK.type }}>{name}</dt><dd style={{ color: INK.dim }}>{what}</dd></React.Fragment>)}
          </dl>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="What to run" options={[{ value: 'loop', label: 'Girard’s paradox' }, { value: 'sum', label: `An honest term: ${HONEST}` }]} value={id} onValueChange={setId} />
        <OptionGroup aria-label="Universes" options={[{ value: 'off', label: 'Type is in Type' }, { value: 'on', label: 'Each Type is in the next' }]} value={floors ? 'on' : 'off'} onValueChange={(v) => setFloors(v === 'on')} />
        {!blocked && <StepButtons steps={steps} />}
        <DemoCallout tone={blocked || trace.finished ? 'emerald' : 'rose'}>
          {blocked ? 'With universes in floors, the second line of the paradox already fails. The type U cannot be large enough to contain a picture of itself.'
            : trace.finished ? `It ends after ${trace.steps} steps. In a kernel with its safeguards on, every term like this one comes to an end.`
              : `At this step the thing being argued about is ${rounds[steps.at] ? `Omega wrapped ${rounds[steps.at] === 1 ? 'once' : `${rounds[steps.at]} times`}` : 'still being set up'}. Each round wraps it once more and starts again. A proof of False has no answer to give, so it can only run forever.`}
        </DemoCallout>
        <DemoNote>We stop at {LIMIT} steps. That it never ends is a theorem about this term, and no finite run could show it. The descriptions in words are loose. The exact definitions are in Hurkens’ paper of 1995 and in the lab above.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
