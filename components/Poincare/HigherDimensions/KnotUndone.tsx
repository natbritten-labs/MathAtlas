'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  crossingChange,
  crossingChangePhase,
  crossingChangeTrace,
  crossings as findCrossings,
  foxColourings,
  knotDeterminant,
  knotPolygon,
  straighten,
  straighteningTrace,
  type HomotopyTrace,
  type KnotName,
} from '@/lib/poincare/knots4d';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, curvatureColour, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { KnotScene } from './KnotScene';

/**
 * A knot comes undone in four dimensions. Stage 1 (u from 0 to 1) changes the chosen crossing by lifting
 * the under strand into w > 0, moving it up through the over strand's shadow and lowering it; stage 2
 * (u from 1 to 2) pulls the result round into a circle. The closest approach of separate strands is
 * measured in ℝ⁴ and in the ℝ³ shadow, from traces computed once per knot and crossing.
 */

const HEIGHT = 400;
const SAMPLES = 160;
const LIFT = 1.5;
/** Seconds for each stage when playing. */
const STAGE_SECONDS = 6;
/** The ℝ³ tubes are drawn with radius 0.13, so closer than this they look as if they touch. */
const TOUCH = 0.26;
/** Where Step stops: the ends of the three phases of the crossing change, then the straightening. */
const STOPS = [1 / 3, 2 / 3, 1, 1.5, 2];

const KNOTS: { value: KnotName; label: string }[] = [
  { value: 'trefoil', label: 'Trefoil' },
  { value: 'figureEight', label: 'Figure eight' },
];

/** Linear interpolation in a trace sampled evenly over [0, 1]. */
function sample(values: number[], t: number): number {
  if (values.length === 0) return Number.NaN;
  const x = Math.max(0, Math.min(1, t)) * (values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(x));
  if (i < 0) return values[0];
  return values[i] + (x - i) * (values[i + 1] - values[i]);
}

const fmt = (d: number) => (Number.isFinite(d) ? d.toFixed(2) : '—');

export function KnotUndone() {
  const [knot, setKnot] = useState<KnotName>('trefoil');
  const [crossing, setCrossing] = useState(0);
  const [u, setU] = useState(0);
  const [running, setRunning] = useState(false);

  const base = useMemo(() => knotPolygon(knot, SAMPLES), [knot]);
  const before = useMemo(() => findCrossings(base), [base]);
  const chosen = before[Math.min(crossing, before.length - 1)];
  const plan = useMemo(() => {
    if (!chosen) return null;
    const after = crossingChange(base, chosen, 1, { lift: LIFT });
    const afterCrossings = findCrossings(after);
    const change: HomotopyTrace = crossingChangeTrace(base, chosen, 90, { lift: LIFT });
    const pull: HomotopyTrace = straighteningTrace(after, 48, LIFT);
    return { after, afterCrossings, change, pull };
  }, [base, chosen]);

  const uRef = useRef(u);
  uRef.current = u;
  useAnimationLoop((dt) => {
    const next = Math.min(2, uRef.current + dt / STAGE_SECONDS);
    uRef.current = next;
    setU(next);
    if (next >= 2) setRunning(false);
  }, running);

  const reset = () => {
    setRunning(false);
    setU(0);
  };
  const changeKnot = (k: KnotName) => {
    setKnot(k);
    setCrossing(0);
    reset();
  };
  const pickCrossing = (k: number) => {
    setCrossing(k);
    reset();
  };
  const step = () => {
    setRunning(false);
    setU((v) => STOPS.find((s) => s > v + 1e-9) ?? 2);
  };
  const toggle = () => {
    if (u >= 2) setU(0);
    setRunning((r) => !r);
  };

  if (!chosen || !plan) return null;

  const points = u <= 1 ? crossingChange(base, chosen, u, { lift: LIFT }) : straighten(plan.after, u - 1, LIFT);
  const d4 = u <= 1 ? sample(plan.change.d4, u) : sample(plan.pull.d4, u - 1);
  const d3 = u <= 1 ? sample(plan.change.d3, u) : sample(plan.pull.d3, u - 1);
  const maxW = Math.max(...points.map((p) => Math.abs(p[3])));

  const colouringsBefore = foxColourings(before);
  const detBefore = knotDeterminant(before);
  const changed = u >= 1;
  const colouringsAfter = foxColourings(plan.afterCrossings);
  const detAfter = knotDeterminant(plan.afterCrossings);
  const name = knot === 'trefoil' ? 'trefoil' : 'figure eight';

  let message: string;
  if (u === 0) {
    message = `Crossing ${crossing + 1} is chosen: its lower strand will be lifted into the fourth direction, w. Every strand is slate grey because w = 0 everywhere: the knot sits in ordinary space.`;
  } else if (u < 1) {
    const phase = crossingChangePhase(u);
    message =
      phase === 'lift'
        ? 'Lifting: a short arc of the lower strand rises to w = 1.5 and turns orange. In ℝ³ nothing moves; only the colour, the fourth coordinate, changes.'
        : phase === 'pass'
          ? `Passing through: the orange arc rises straight through the other strand. In the ℝ³ picture the tubes overlap (distance ${fmt(d3)} in ℝ³), but in ℝ⁴ they are ${fmt(d4)} apart, because one is at w = 1.5 and the other at w = 0.`
          : 'Lowering: the arc comes back down to w = 0, now on the other side. The crossing has changed, and nothing ever touched.';
  } else if (u < 2) {
    message = `The ${name} with crossing ${crossing + 1} changed is an unknot. Now it is pulled round into a circle. In four dimensions this needs no care: wherever two strands would meet in the shadow they are apart in w (the colours), and the closest approach in ℝ⁴ never drops below ${fmt(Math.min(...plan.pull.d4))}.`;
  } else {
    message = `A round circle with w = 0 again: the ${name} has come undone without the string ever passing through itself. In ℝ⁴ every knotted circle can be undone like this.`;
  }

  return (
    <DemoFrame>
      <div className="relative">
        <KnotScene points={points} wScale={LIFT} crossings={before} selected={u < 1 ? crossing : null} showNumbers={u === 0} height={HEIGHT} />
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">Drag to turn; the shadow below is the knot diagram</div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Knot" options={KNOTS} value={knot} onValueChange={changeKnot} />
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Crossing to change">
            <span className="mr-1 text-xs text-muted-foreground">Crossing</span>
            {before.map((_, k) => (
              <ActionButton key={k} size="sm" primary={k === crossing} onClick={() => pickCrossing(k)} title={`Change crossing ${k + 1}`}>
                {k + 1}
              </ActionButton>
            ))}
          </div>
        </div>
        <SimButtons running={running} onToggle={toggle} onStep={step} onReset={reset} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(d4)} label="closest approach of two strands in ℝ⁴" tone="emerald" />
          <DemoStat value={fmt(d3)} label="the same in the ℝ³ picture" alarming={d3 < TOUCH} />
          <DemoStat value={changed ? `${colouringsBefore} → ${colouringsAfter}` : colouringsBefore} label={changed ? '3-colourings: before → after the change' : `3-colourings of the ${name}`} />
          <DemoStat value={changed ? `${detBefore} → ${detAfter}` : detBefore} label={changed ? 'determinant: before → after' : `determinant of the ${name}`} />
          <DemoStat value={fmt(maxW)} label="largest |w| on the knot" />
          <DemoStat value={u < 1 ? 'knotted' : u < 2 ? 'unknotted' : 'round circle'} label={u < 1 ? `the ${name}` : 'after the change'} tone={u >= 1 ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <Legend>
          <Key colour={curvatureColour(-LIFT, LIFT)}>w &lt; 0</Key>
          <Key colour={INK.flat}>w = 0 (ordinary space)</Key>
          <Key colour={curvatureColour(LIFT, LIFT)}>w &gt; 0</Key>
          <Key colour={INK.accent}>chosen crossing</Key>
        </Legend>
        <DemoNote>
          The tube shows x, y, z; its colour is the fourth coordinate w. Distances are between points of the knot at least a tenth of the way round from each other. A
          Fox 3-colouring gives each arc of the diagram one of three colours so that the three arcs at every crossing are all alike or all different; the unknot has only
          the 3 one-colour ones, the trefoil has 9. The figure eight has only 3 as well, but its determinant, 5, still tells it from the unknot’s 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
