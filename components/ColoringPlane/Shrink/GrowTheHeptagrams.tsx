'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { graphOfCyc, HeptagramGrowth } from '@/lib/coloring-plane/heptagrams';
import { Board, GraphView, Key, plural, whole } from '../shared/Kit';
import { PAINTS } from '../shared/palette';

const LAST = 27;
interface Stage { size: number; joined: number }

/** Heule and Przybocki's rule: add whichever new points would touch the most points already there. */
export function GrowTheHeptagrams() {
  const [step, setStep] = useState(4);
  const [grower] = useState(() => ({ growth: new HeptagramGrowth(), stages: [{ size: 14, joined: 0 }] as Stage[] }));
  const { g, born, stage } = useMemo(() => {
    const { growth, stages } = grower;
    while (growth.step < step) {
      const joined = growth.grow();
      stages.push({ size: growth.points.length, joined });
    }
    const s = stages[step];
    return { g: graphOfCyc(growth.points.slice(0, s.size)), born: growth.born, stage: s };
  }, [grower, step]);
  const fresh = Array.from({ length: g.n }, (_, i) => (step > 0 && born[i] === step ? 1 : 0));
  const added = fresh.filter((c) => c === 1).length;
  return (
    <DemoFrame>
      <Board>
        <GraphView g={g} colors={fresh} height={380} dimEdges radius={g.n > 300 ? 2.4 : g.n > 60 ? 4 : 6} label={`${g.n} points after ${step} steps, with sevenfold symmetry`} />
        <Key items={[[PAINTS[1], 'points added in this step'], [PAINTS[0], 'points already there']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Step" value={step} min={0} max={LAST} onValueChange={setStep} />
        <ActionButton primary disabled={step >= LAST} onClick={() => setStep(step + 1)}>Grow once more</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(g.n)} label="points" />
          <DemoStat value={whole(g.edges.length)} label="edges" />
          <DemoStat value={((2 * g.edges.length) / g.n).toFixed(1)} label="neighbors on average" />
        </div>
        <DemoCallout>
          {step === 0
            ? <>Two seven-pointed stars with sides of one unit, from a graph of Jan Kristian Haugland. No lattice, no spindle, and three colors are plenty for each star.</>
            : <>Step {step} added {plural(added, 'point')}{added > 1 ? ' at once. Each' : '. It'} touches {stage.joined} points of the picture before it, more than any other candidate would. {step >= LAST ? 'Heule and Przybocki went on from a graph of this kind and trimmed it with a SAT solver to 449 points. The refutation took their solver 73 million dead ends, so it is not repeated here.' : 'A point with many neighbors has few colors left.'}</>}
        </DemoCallout>
        <DemoNote>Grown here in exact arithmetic from the rule in arXiv 2611.28518. The point and edge counts agree with their Table 1. No data of theirs is used.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
