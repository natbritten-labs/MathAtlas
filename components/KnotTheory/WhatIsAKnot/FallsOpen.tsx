'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { scramble, tangledUnknot } from '@/lib/knots/examples';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { type Rotation, type Vec3, projectCurves } from '@/lib/knots/project';
import { roundness } from '@/lib/knots/relax';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';

/**
 * Let go of a tangle and watch it settle. A tangled unknot opens into a ring and its crossings
 * disappear; a knot of the same messiness keeps a floor of crossings it cannot get below.
 */

const CHOICES = [
  { value: 'unknot-a', label: 'Tangle A', make: () => diagramCurves(tangledUnknot(4, 10)) },
  { value: 'trefoil', label: 'Tangle B', make: () => diagramCurves(scramble(diagramOf(findKnot('3_1')!), 3, 5)) },
  { value: 'unknot-b', label: 'Tangle C', make: () => diagramCurves(tangledUnknot(4, 3)) },
  { value: 'figure-eight', label: 'Tangle D', make: () => diagramCurves(scramble(diagramOf(findKnot('4_1')!), 2, 3)) },
] as const;

type Choice = (typeof CHOICES)[number]['value'];

interface Sample {
  steps: number;
  crossings: number;
  round: number;
}

const W = 300;
/** Steps without a new lowest crossing count before the tube counts as settled. */
const PLATEAU = 2500;
const H = 110;

function Trace({ samples }: { samples: Sample[] }) {
  const maxSteps = Math.max(2000, ...samples.map((s) => s.steps));
  const maxC = Math.max(4, ...samples.map((s) => s.crossings));
  const x = (s: number) => 28 + ((W - 36) * s) / maxSteps;
  const y = (c: number) => H - 18 - ((H - 30) * c) / maxC;
  const path = samples.map((s, i) => `${i ? 'L' : 'M'}${x(s.steps).toFixed(1)},${y(s.crossings).toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full" role="img" aria-label="Crossings seen from the camera against relaxation steps">
      <line x1={28} x2={W - 8} y1={y(0)} y2={y(0)} stroke={INK.grid} />
      <line x1={28} x2={28} y1={y(maxC)} y2={y(0)} stroke={INK.grid} />
      <text x={22} y={y(0) + 3} fontSize={9} fill={INK.dim} textAnchor="end">
        0
      </text>
      <text x={22} y={y(maxC) + 3} fontSize={9} fill={INK.dim} textAnchor="end">
        {maxC}
      </text>
      <text x={W - 8} y={H - 4} fontSize={9} fill={INK.dim} textAnchor="end">
        steps
      </text>
      <text x={32} y={10} fontSize={9} fill={INK.dim}>
        crossings in view
      </text>
      {samples.length > 1 && <path d={path} fill="none" stroke={INK.knot} strokeWidth={2} />}
    </svg>
  );
}

export function FallsOpen() {
  const [choice, setChoice] = useState<Choice>('unknot-a');
  const [curves, setCurves] = useState<Vec3[][]>(() => CHOICES[0].make());
  const [running, setRunning] = useState(false);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [steps, setSteps] = useState(0);
  const start = useMemo(() => projectCurves(curves).diagram.x.length, [curves]);

  const reset = (next: Choice) => {
    const c = CHOICES.find((o) => o.value === next)!;
    setChoice(next);
    setCurves(c.make());
    setRunning(false);
    setSamples([]);
    setSteps(0);
  };

  const onChange = (cv: Vec3[][], view: Rotation) => {
    if (!running) return;
    try {
      const n = projectCurves(cv, view).diagram.x.length;
      setSamples((s) => (s.length > 400 ? s : [...s, { steps, crossings: n, round: roundness(cv[0]) }]));
    } catch {
      // A degenerate view for an instant: skip this sample.
    }
  };

  const last = samples[samples.length - 1];
  const lowest = samples.length ? Math.min(...samples.map((s) => s.crossings)) : start;
  const isUnknot = choice.startsWith('unknot');
  // A knotted tube never stops jiggling completely, so "settled" means the fewest crossings seen has
  // not improved for a good while.
  const lowestSince = samples.find((s) => s.crossings === lowest)?.steps ?? 0;
  const settled = steps > PLATEAU && steps - lowestSince > PLATEAU;

  return (
    <DemoFrame>
      <KnotViewer3D
        curves={curves}
        relax={running}
        relaxSteps={Infinity}
        draggable={false}
        onChange={onChange}
        onStep={(info) => {
          setSteps(info.steps);
        }}
        ariaLabel="A tangled closed tube that relaxes under repulsion between its parts"
      />
      <div className="grid gap-3 p-4 sm:grid-cols-[1fr_auto]">
        <Trace samples={samples} />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-1">
          <DemoStat value={start} label="Crossings at the start" />
          <DemoStat value={last ? last.crossings : start} label="Crossings now" tone="cyan" />
          <DemoStat value={steps} label="Steps" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Tangle</span>
          <OptionGroup aria-label="Tangle" options={CHOICES.map((c) => ({ value: c.value, label: c.label }))} value={choice} onValueChange={reset} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : steps ? 'Carry on' : 'Let go'}
          </ActionButton>
          <ActionButton onClick={() => reset(choice)}>Tie it again</ActionButton>
        </div>
        <DemoCallout>
          {!steps ? (
            <>
              Four tangles, each with {start} or so crossings as drawn. Press Let go: every part of the tube pushes every other part away, while the tube keeps its
              length and never passes through itself. Watch which tangles fall open and which keep some crossings.
            </>
          ) : lowest === 0 ? (
            <>
              The crossings went from {start} to none: this tangle was an unknot all along, a loop that only looked knotted. Nothing was cut; the repulsion simply
              pushed the folds apart until a plain ring was left.
            </>
          ) : settled && !isUnknot ? (
            <>
              The fewest crossings has not changed for {PLATEAU.toLocaleString('en-GB')} steps, and the tube still shows {last?.crossings ?? lowest} crossings, never fewer than {lowest}. This one is knotted: no amount of pushing
              removes its last crossings. Turning the camera changes the count, but never to zero.
            </>
          ) : settled ? (
            <>
              The count has stopped falling with {last?.crossings ?? lowest} crossings left in view. Turn the camera: from some angle the ring shows none, or press Carry on
              to let it settle further.
            </>
          ) : (
            <>The tube is still moving. The fewest crossings seen so far: {lowest}.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
