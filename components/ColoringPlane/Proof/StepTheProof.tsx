'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { traceSearch } from '@/lib/coloring-plane/exhaustive';
import { neighbors } from '@/lib/coloring-plane/graph';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { symmetryBreak } from '@/lib/coloring-plane/solver';
import { Board, Caption, GraphView, PaintKey, Panels } from '../shared/Kit';
import { INK, paintName } from '../shared/palette';

/** Every step of a complete proof that three colors are not enough, in the order a machine takes them. */
export function StepTheProof() {
  const [name, setName] = useState<'spindle' | 'golomb'>('spindle');
  const [free, setFree] = useState(false);
  const [at, setAt] = useState(3);
  const g = namedGraph(name);
  const { start, trace } = useMemo(() => {
    const first = free ? symmetryBreak({ n: g.n, edges: g.edges, k: 3 }) : [];
    return { start: first, trace: traceSearch(g, 3, first, 2000) };
  }, [g, free]);
  const { steps, dead } = trace;
  const now = Math.min(at, steps.length);
  const step = now ? steps[now - 1] : null;
  const colors = step ? step.colors : Array.from({ length: g.n }, (_, v) => start.find(([w]) => w === v)?.[1] ?? -1);
  const text = (i: number): string => {
    const s = steps[i];
    if (s.kind === 'guess') return `Guess: point ${s.vertex + 1} is ${s.color + 1}`;
    if (s.kind === 'forced') return `Forced: point ${s.vertex + 1} is ${s.color + 1}`;
    if (s.kind === 'stuck') return `Stuck: point ${s.vertex + 1} has no color left`;
    if (s.kind === 'back') return `Undo the guess that point ${s.vertex + 1} is ${s.color + 1}`;
    return 'Colored';
  };
  const over = now === steps.length;
  const from = Math.max(0, Math.min(now - 5, steps.length - 9));
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <GraphView g={g} colors={colors} height={290} ringed={step && step.vertex >= 0 ? [step.vertex] : []} bold={step?.kind === 'stuck' ? neighbors(g)[step.vertex].map((w) => [step.vertex, w] as [number, number]) : []} label={step ? text(now - 1) : 'The graph before the first step'} />
          <div>
            <Caption>The proof, line by line</Caption>
            <ol className="mt-1 space-y-0.5 font-mono text-[12.5px]">
              {start.length > 0 && from === 0 && <li style={{ color: INK.good }}>For free: {start.map(([v, c]) => `${v + 1} is ${c + 1}`).join(', ')}</li>}
              {steps.slice(from, from + 9).map((s, j) => {
                const i = from + j;
                return <li key={i} style={{ paddingLeft: 10 * Math.min(6, s.depth), color: i === now - 1 ? INK.picked : INK.dim, opacity: i < now ? 1 : 0.3, fontWeight: i === now - 1 ? 700 : 400 }}>{s.kind === 'stuck' ? <span style={{ color: INK.bad }}>{text(i)}</span> : text(i)}</li>;
              })}
            </ol>
          </div>
        </Panels>
        <PaintKey count={3} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={(n) => { setName(n); setAt(3); }} options={[{ value: 'spindle', label: 'Spindle' }, { value: 'golomb', label: 'Golomb’s graph' }]} />
        <LabeledSlider label="Step" value={now} min={0} max={steps.length} displayValue={`${now} of ${steps.length}`} onValueChange={setAt} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={over} onClick={() => setAt(now + 1)}>Next step</ActionButton>
          <ActionButton disabled={over} onClick={() => setAt(steps.length)}>To the end</ActionButton>
          <ToggleButton pressed={free} onPressedChange={(on) => { setFree(on); setAt(0); }}>Color one triangle for free</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={steps.length} label="steps in the whole proof" />
          <DemoStat value={dead} label="dead ends" />
        </div>
        <DemoCallout tone={step?.kind === 'stuck' ? 'rose' : undefined}>
          {over
            ? <>Every guess has been undone, so there is no coloring with three colors. That is the whole proof: {steps.length} lines. {free ? 'Without the free triangle it is several times longer.' : 'Now color one triangle for free and compare.'}</>
            : !step
              ? free
                ? <>The corners of a triangle always get three different colors, and which is which makes no difference, so they may be named at once. That is what “without loss of generality” means to a solver.</>
                : <>Nothing is colored yet.</>
              : step.kind === 'guess'
                ? <>Point {step.vertex + 1} could be more than one color. Try {paintName(step.color)} and see where it leads.</>
                : step.kind === 'forced'
                  ? <>The neighbors of point {step.vertex + 1} have used the two other colors, so it must be {paintName(step.color)}.</>
                  : step.kind === 'stuck'
                    ? <>Point {step.vertex + 1} has neighbors of all three colors. Something guessed so far is wrong.</>
                    : <>That guess failed, so it is taken back, with everything that followed from it.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
