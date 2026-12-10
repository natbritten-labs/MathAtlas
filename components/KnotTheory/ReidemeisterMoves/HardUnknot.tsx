'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { jones } from '@/lib/knots/bracket';
import { diagramCurves } from '@/lib/knots/curves';
import { drawDiagram } from '@/lib/knots/layout';
import { HARD_UNKNOTS, fromGauss, greedyPath, untangle } from '@/lib/knots/hard';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';
import { formatJones } from '../shared/format';

/**
 * Two published unknot diagrams on which no Reidemeister move lowers the crossing count. The greedy
 * simplifier stalls; a search that allows one extra crossing finds the way down. Scrub through the
 * sequence of moves, with the crossing count charted, while the 3D tube relaxes the same diagram.
 */

const W = 320;
const H = 110;

function CountChart({ counts, at, start }: { counts: number[]; at: number; start: number }) {
  const max = Math.max(...counts, 1);
  const x = (k: number) => 26 + ((W - 34) * k) / Math.max(counts.length - 1, 1);
  const y = (c: number) => H - 16 - ((H - 28) * c) / max;
  const path = counts.map((c, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(c).toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full" role="img" aria-label="Crossings at each step of the untangling">
      <line x1={26} x2={W - 8} y1={y(start)} y2={y(start)} stroke={INK.muted} strokeDasharray="3 3" />
      <text x={W - 8} y={y(start) - 3} fontSize={8.5} fill={INK.dim} textAnchor="end">
        start: {start}
      </text>
      <line x1={26} x2={W - 8} y1={y(0)} y2={y(0)} stroke={INK.grid} />
      <text x={20} y={y(0) + 3} fontSize={9} fill={INK.dim} textAnchor="end">
        0
      </text>
      <text x={20} y={y(max) + 3} fontSize={9} fill={INK.dim} textAnchor="end">
        {max}
      </text>
      <text x={W - 8} y={H - 3} fontSize={8.5} fill={INK.dim} textAnchor="end">
        moves
      </text>
      <path d={path} fill="none" stroke={INK.knot} strokeWidth={2} />
      {counts.map((c, k) => (c > start ? <circle key={k} cx={x(k)} cy={y(c)} r={3} fill={INK.highlight} /> : null))}
      <circle cx={x(at)} cy={y(counts[at])} r={5} fill="none" stroke={INK.text} strokeWidth={1.5} />
    </svg>
  );
}

const MOVE_TEXT: Record<string, string> = {
  start: 'the starting diagram',
  R1: 'a kink removed (I)',
  R2: 'a bigon removed (II)',
  R3: 'a strand slid across a crossing (III)',
  'R1 (add)': 'a kink added (I), a step uphill',
  'R2 (add)': 'a finger pushed across (II), uphill',
};

export function HardUnknot() {
  const [id, setId] = useState<string>(HARD_UNKNOTS[0].id);
  const [step, setStep] = useState(0);
  const [greedyTried, setGreedyTried] = useState(false);
  const hard = HARD_UNKNOTS.find((h) => h.id === id)!;
  const start = useMemo(() => fromGauss(hard.gauss)!, [hard]);
  const V = useMemo(() => jones(start), [start]);
  const greedy = useMemo(() => greedyPath(start), [start]);
  const detour = useMemo(() => untangle(start), [start]);
  const steps = detour?.steps ?? [{ diagram: start, move: 'start' as const }];
  const at = Math.min(step, steps.length - 1);
  const current = steps[at];
  const drawing = useMemo(() => drawDiagram(current.diagram), [current]);
  const curves = useMemo(() => diagramCurves(start), [start]);
  const counts = steps.map((s) => s.diagram.x.length);
  const n = start.x.length;
  const greedyRemovals = greedy.filter((s) => s.move === 'R1' || s.move === 'R2').length;
  const maxSoFar = Math.max(...counts.slice(0, at + 1));

  const choose = (next: string) => {
    setId(next);
    setStep(0);
    setGreedyTried(false);
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView drawing={drawing} height={320} ariaLabel={`Step ${at} of ${steps.length - 1}: a diagram of the unknot with ${current.diagram.x.length} crossings.`} />
        </div>
        <div className="flex flex-col">
          <KnotViewer3D curves={curves} relax relaxSteps={Infinity} draggable height={220} ariaLabel={`${hard.name} as a tube in 3D, relaxing`} />
          <div className="px-3 pt-2">
            <CountChart counts={counts} at={at} start={n} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={current.diagram.x.length} label="Crossings now" />
        <DemoStat value={maxSoFar} label="Most so far" tone={maxSoFar > n ? 'amber' : undefined} />
        <DemoStat value={`${at} / ${steps.length - 1}`} label="Move" />
        <DemoStat value={formatJones(V)} label="Jones polynomial V(t)" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Diagram" options={HARD_UNKNOTS.map((h) => ({ value: h.id, label: h.name }))} value={id} onValueChange={choose} />
        <LabeledSlider label="Step through the untangling" value={at} min={0} max={steps.length - 1} onValueChange={setStep} displayValue={MOVE_TEXT[current.move]} />
        <ToggleButton pressed={greedyTried} onPressedChange={setGreedyTried}>
          Try the greedy simplifier
        </ToggleButton>
        <DemoCallout>
          {greedyTried ? (
            <>
              The greedy simplifier removes kinks and bigons and slides triangles looking for more. On {hard.name} it found {greedyRemovals} crossings to remove and
              stopped at {greedy[greedy.length - 1].diagram.x.length}: no single move lowers the count, and it never allows the count to rise. The detour on the
              slider allows one extra crossing.
            </>
          ) : at === 0 ? (
            <>
              {hard.name} ({hard.source}) has {n} crossings and its Jones polynomial is {formatJones(V)}, the value for the unknot. Yet there is no kink and no
              removable bigon anywhere in it. Drag the slider to follow a way down that the program found by searching.
            </>
          ) : current.move === 'R1 (add)' || current.move === 'R2 (add)' ? (
            <>
              Uphill: {MOVE_TEXT[current.move]}, taking the diagram to {current.diagram.x.length} crossings.{' '}
              {current.diagram.x.length > n
                ? 'This is the extra crossing that the descent needs; yellow dots on the chart mark the steps above the starting count.'
                : 'The descent stalled again lower down and needed another crossing, though now it stays below the starting count.'}
            </>
          ) : current.diagram.x.length === 0 ? (
            <>
              A round circle after {at} moves, never more than {Math.max(...counts)} crossings, {Math.max(...counts) - n} more than the start.{' '}
              {id === 'goeritz'
                ? 'The tube on the right, relaxing the starting diagram in 3D, opens into a ring after a few thousand steps.'
                : 'The tube on the right relaxes the starting diagram in 3D, and it gets trapped in a tangled shape: relaxation can stall too, and proves nothing either.'}
            </>
          ) : (
            <>
              Move {at}: {MOVE_TEXT[current.move]}. {current.diagram.x.length} crossings now.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
