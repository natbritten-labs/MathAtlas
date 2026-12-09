'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { jones } from '@/lib/knots/bracket';
import { writhe } from '@/lib/knots/diagram';
import { drawDiagram, normalise } from '@/lib/knots/layout';
import { perkoPath } from '@/lib/knots/perko';
import { equals } from '@/lib/knots/poly';
import { findKnot } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { INK } from '../shared/palette';
import { signed } from '../shared/format';
import { signLabels } from '../KnotDiagrams/signLabels';

/**
 * Two 10-crossing diagrams of one knot with different writhes. The left is KnotInfo's diagram of
 * 10_161; the right is reached from it by Reidemeister moves, so it is the same knot by construction.
 * Scrub through the moves in the middle.
 */

const MOVE_TEXT: Record<string, string> = {
  start: 'KnotInfo’s diagram',
  R1: 'kink removed',
  R2: 'bigon removed',
  R3: 'triangle slide',
  'R1 (add)': 'kink added',
  'R2 (add)': 'finger move',
};

function Panel({ title, d, tone }: { title: React.ReactNode; d: ReturnType<typeof perkoPath>[number]['diagram']; tone: string }) {
  const drawing = useMemo(() => normalise(drawDiagram(d)), [d]);
  return (
    <div className="p-2">
      <div className="px-2 pb-1 text-xs" style={{ color: tone }}>
        {title}
      </div>
      <DiagramView drawing={drawing} raw height={250} overlay={signLabels(drawing, d.sign)} ariaLabel={`A ${d.x.length}-crossing diagram with writhe ${writhe(d)}`} />
    </div>
  );
}

export function PerkoPair() {
  const path = useMemo(() => perkoPath(), []);
  const [step, setStep] = useState(0);
  const at = Math.min(step, path.length - 1);
  const first = path[0].diagram, last = path[path.length - 1].diagram, cur = path[at].diagram;
  const knot = findKnot('10_161')!;
  const sameJones = useMemo(() => equals(jones(cur), knot.jones), [cur, knot]);
  const peak = Math.max(...path.map((s) => s.diagram.x.length));

  return (
    <DemoFrame>
      <div className="grid gap-0 sm:grid-cols-3">
        <Panel title={<>KnotInfo’s <Knot name="10_161" />: writhe {signed(writhe(first))}</>} d={first} tone={INK.data} />
        <Panel title={<>Move {at} of {path.length - 1}: {MOVE_TEXT[path[at].move]}</>} d={cur} tone={INK.text} />
        <Panel title={<>Where the moves end: writhe {signed(writhe(last))}</>} d={last} tone={INK.knot} />
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={cur.x.length} label="Crossings now" />
        <DemoStat value={signed(writhe(cur))} label="Writhe now" />
        <DemoStat value={peak} label="Most crossings on the way" tone="amber" />
        <DemoStat value={sameJones ? 'same' : 'different'} label={<>Jones polynomial vs <Knot name="10_161" /></>} tone={sameJones ? 'emerald' : 'rose'} />
      </div>
      <DemoControls>
        <LabeledSlider label="Step through the moves" value={at} min={0} max={path.length - 1} onValueChange={setStep} displayValue={`${at} / ${path.length - 1}`} />
        <DemoCallout>
          {at === 0 ? (
            <>
              On the left, KnotInfo’s diagram of <Knot name="10_161" />, with {first.x.length} crossings and writhe {signed(writhe(first))}. On the right, another
              diagram with {last.x.length} crossings and writhe {signed(writhe(last))}. Both have the fewest crossings this knot can have. Drag the slider to see the
              moves that connect them.
            </>
          ) : at === path.length - 1 ? (
            <>
              Done: {path.length - 1} moves, up to {peak} crossings and back down to {last.x.length}. Every move keeps the knot, so the two outer diagrams show the
              same knot, yet one has writhe {signed(writhe(first))} and the other {signed(writhe(last))}. Before Perko, it was believed this could not happen.
            </>
          ) : (
            <>
              Move {at}: {MOVE_TEXT[path[at].move]}, {cur.x.length} crossings, writhe {signed(writhe(cur))}. The Jones polynomial, recomputed at each step, is
              still that of <Knot name="10_161" />.
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          The right-hand diagram was found by this module’s simplifier, not copied from Perko’s paper; it shows the same phenomenon with KnotInfo’s diagram as one
          partner.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
