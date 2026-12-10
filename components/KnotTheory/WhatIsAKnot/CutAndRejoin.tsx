'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { switchCrossings } from '@/lib/knots/diagram';
import { drawDiagram } from '@/lib/knots/layout';
import { simplify } from '@/lib/knots/moves';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';
import { nameDiagram } from '../shared/naming';
import { Knot } from '../shared/Knot';

/**
 * Cutting is the one thing deformation forbids. Click a crossing to cut the strand on top, pass it
 * underneath and glue it back: the knot type can change, and the 3D tube shows the result relaxing.
 */

const KNOTS = ['3_1', '4_1', '5_1', '5_2', '6_1', '7_1'] as const;
type KnotId = (typeof KNOTS)[number];

export function CutAndRejoin() {
  const [id, setId] = useState<KnotId>('3_1');
  const [flipped, setFlipped] = useState<number[]>([]);
  const base = useMemo(() => diagramOf(findKnot(id)!), [id]);
  const d = useMemo(() => switchCrossings(base, flipped), [base, flipped]);
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const curves = useMemo(() => diagramCurves(d), [d]);
  const name = useMemo(() => nameDiagram(d), [d]);
  const left = useMemo(() => simplify(d).diagram.x.length, [d]);

  const toggle = (i: number) => setFlipped((f) => (f.includes(i) ? f.filter((k) => k !== i) : [...f, i]));
  const choose = (k: KnotId) => {
    setId(k);
    setFlipped([]);
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            height={300}
            onCrossingClick={toggle}
            marks={flipped.map((i) => ({ index: i, colour: INK.highlight }))}
            ariaLabel={`Diagram of ${prettyName(id)} with ${flipped.length} crossings changed. Click a crossing to change which strand is on top.`}
          />
        </div>
        <KnotViewer3D curves={curves} relax relaxSteps={Infinity} draggable height={300} ariaLabel="The same diagram as a tube in 3D, relaxing" />
      </div>
      <div className="grid grid-cols-3 gap-3 p-4">
        <DemoStat value={flipped.length} label="Crossings changed" tone="amber" />
        <DemoStat value={name.short} label="The knot now" tone="cyan" />
        <DemoStat value={left} label="Crossings left after simplifying" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from</span>
          <OptionGroup aria-label="Knot" options={KNOTS.map((k) => ({ value: k, label: <Knot name={k} /> }))} value={id} onValueChange={choose} />
        </div>
        <ActionButton onClick={() => setFlipped([])}>Undo all cuts</ActionButton>
        <DemoCallout>
          {flipped.length === 0 ? (
            <>
              Click any crossing in the diagram. That cuts the strand on top, passes it under the other one and glues it back, a move no deformation can make. The
              ringed crossings are the ones you have changed.
            </>
          ) : name.unknot ? (
            <>
              {flipped.length === 1 ? 'One cut' : `${flipped.length} cuts`} turned <Knot name={id} /> into the unknot: the tube on the right can now open into a plain
              ring. Knots are only knots as long as you are not allowed to cut.
            </>
          ) : (
            <>
              After {flipped.length === 1 ? 'one cut' : `${flipped.length} cuts`}: {name.long} Changing a crossing can produce a
              different knot, or the same one again; try other crossings.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
