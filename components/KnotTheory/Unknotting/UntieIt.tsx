'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { switchCrossings } from '@/lib/knots/diagram';
import { drawDiagram } from '@/lib/knots/layout';
import { signature } from '@/lib/knots/signature';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { descendingChanges, fewestChanges, formatU, uHigh, uLow } from '@/lib/knots/unknotting';
import { DiagramView } from '../shared/DiagramView';
import { KnotPicker } from '../shared/KnotPicker';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { COLOURS, INK } from '../shared/palette';
import { nameDiagram } from '../shared/naming';
import { Knot } from '../shared/Knot';

/**
 * Change crossings until the knot falls open. A search tries every set of crossings on this diagram,
 * smallest first, and the signature gives a floor no diagram can beat; KnotInfo's value (sometimes
 * only a range) sits between them.
 */

const SEARCH = COLOURS[1];

export function UntieIt() {
  const [id, setId] = useState('5_1');
  const [flipped, setFlipped] = useState<number[]>([]);
  const [searched, setSearched] = useState(false);
  const record = findKnot(id)!;
  const base = useMemo(() => diagramOf(record), [record]);
  const d = useMemo(() => switchCrossings(base, flipped), [base, flipped]);
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const curves = useMemo(() => diagramCurves(d), [d]);
  const name = useMemo(() => nameDiagram(d), [d]);
  const sigBound = useMemo(() => Math.abs(signature(base)) / 2, [base]);
  const search = useMemo(() => fewestChanges(base), [base]);
  const fewest = search.changes?.length ?? null;
  const u = record.unknotting;
  const ranged = Array.isArray(u);

  const choose = (k: string) => {
    setId(k);
    setFlipped([]);
    setSearched(false);
  };
  const toggle = (i: number) => setFlipped((f) => (f.includes(i) ? f.filter((k) => k !== i) : [...f, i]));

  const marks = [
    ...(searched && search.changes ? search.changes.filter((i) => !flipped.includes(i)).map((i) => ({ index: i, colour: SEARCH })) : []),
    ...flipped.map((i) => ({ index: i, colour: INK.highlight })),
  ];

  const k = flipped.length;
  const searchText =
    fewest === null ? null : (
      <>
        The search tried {search.tried} {search.tried === 1 ? 'set' : 'sets'} of crossings. Every set of fewer than {fewest} fails, and the blue{' '}
        {fewest === 1 ? 'ring marks a crossing' : 'rings mark crossings'} that work, so this diagram needs exactly {fewest}.{' '}
        {fewest > uHigh(u) ? (
          <>
            Yet KnotInfo gives u(<Knot name={id} />) = {formatU(u)}: the fewest changes on this diagram is more than the unknotting number. Bleiler (1984) and
            Nakanishi (1983) showed that every diagram of <Knot name={id} /> with ten crossings needs three changes, while a diagram with more crossings needs only
            two. The unknotting number is a minimum over all diagrams, not just the smallest ones.
          </>
        ) : ranged ? (
          <>
            KnotInfo lists u(<Knot name={id} />) only as {formatU(u)}: the signature and other bounds give at least {uLow(u)}, this diagram needs {fewest}, and
            nobody knows whether some other diagram does it in fewer.
          </>
        ) : sigBound === fewest ? (
          <>
            The signature says no diagram can do better than {sigBound}, so the two bounds meet: u(<Knot name={id} />) = {fewest}, proved right here.
          </>
        ) : (
          <>
            The signature only promises at least {sigBound}. KnotInfo gives u = {formatU(u)}; closing that gap took other methods (see the deep dive).
          </>
        )}
      </>
    );

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            height={300}
            onCrossingClick={toggle}
            marks={marks}
            ariaLabel={`Diagram of ${prettyName(id)} with ${k} crossings changed. Click a crossing to change it.`}
          />
        </div>
        <KnotViewer3D curves={curves} relax relaxSteps={Infinity} draggable height={300} ariaLabel="The diagram as a tube in 3D, relaxing after each change" />
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
        <DemoStat value={k} label="Crossings changed" tone="amber" />
        <DemoStat value={k === 0 ? prettyName(id) : name.short} label="The knot now" tone="cyan" />
        <DemoStat value={sigBound} label="Signature bound |σ|/2" tone="emerald" />
        <DemoStat value={searched && fewest !== null ? fewest : '?'} label="Fewest on this diagram" tone="blue" />
        <DemoStat value={formatU(u)} label="u from KnotInfo" tone="orange" />
      </div>
      <DemoControls>
        <KnotPicker value={id} onChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSearched(true)} disabled={searched}>
            Find the fewest
          </ActionButton>
          <ActionButton onClick={() => setFlipped(descendingChanges(base))}>Make it descending</ActionButton>
          <ActionButton onClick={() => setFlipped([])} disabled={k === 0}>
            Undo all changes
          </ActionButton>
        </div>
        <DemoCallout>
          {k === 0 && !searched ? (
            <>
              Click crossings to change them, and watch the tube. The green number is a floor from the signature: no diagram of <Knot name={id} /> can be untied in
              fewer changes. Try to reach it, or press Find the fewest.
            </>
          ) : name.unknot ? (
            <>
              {k === 1 ? 'One change' : `${k} changes`} untied it: the tube can open into a ring.{' '}
              {searched && fewest !== null && k > fewest ? (
                <>This diagram can be untied in {fewest}; undo and try the blue crossings.</>
              ) : k === sigBound ? (
                <>That matches the signature floor, so it is the best possible on any diagram.</>
              ) : !searched ? (
                <>Press Find the fewest to see whether fewer would do on this diagram.</>
              ) : null}{' '}
              {searched && searchText}
            </>
          ) : k > 0 ? (
            <>
              After {k === 1 ? 'one change' : `${k} changes`}: {name.long} {searched ? searchText : 'Keep going, or press Find the fewest.'}
            </>
          ) : (
            searchText
          )}
        </DemoCallout>
        <DemoNote>
          The search tries every set of crossings of this diagram, smallest sets first; making the diagram descending always works with at most half the crossings,
          so it stops by then. A diagram counts as untied when its Jones polynomial is 1, which for diagrams this small is a proof (no knot up to 24 crossings has
          V(t) = 1). Unknotting numbers: KnotInfo (Livingston and Moore).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
