'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { connectedSum, mirror, switchCrossings } from '@/lib/knots/diagram';
import { drawDiagram } from '@/lib/knots/layout';
import { signature } from '@/lib/knots/signature';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { type ChangeSearch, fewestChanges, isUnknotDiagram } from '@/lib/knots/unknotting';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { COLOURS, INK } from '../shared/palette';
import { Knot } from '../shared/Knot';
import { minus } from '../shared/format';

/**
 * 7₁ joined to itself, or to its mirror image, built live with connectedSum. The signatures add, so
 * for the same-handed sum the signature forces six changes; for the opposite-handed sum they cancel,
 * and Brittenham and Hermiller (2025) showed five changes are enough.
 */

type Pair = 'same' | 'mirror';
const SUMMAND = '7_1';

export function NotAdditive() {
  const [pair, setPair] = useState<Pair>('mirror');
  const [flipped, setFlipped] = useState<number[]>([]);
  const [search, setSearch] = useState<ChangeSearch | null>(null);
  const [searching, setSearching] = useState(false);
  // The search takes a noticeable moment on a phone: show that it has started before it runs.
  const runSearch = () => {
    setSearching(true);
    window.setTimeout(() => {
      setSearch(fewestChanges(base, { budget: 20000 }));
      setSearching(false);
    }, 30);
  };
  const a = useMemo(() => diagramOf(findKnot(SUMMAND)!), []);
  const n = a.x.length;
  // The mirror-image sum is the same picture with the second half's crossings all switched, so both sums are drawn alike.
  const base = useMemo(() => {
    const s = connectedSum(a, a);
    return pair === 'same' ? s : switchCrossings(s, Array.from({ length: n }, (_, i) => n + i));
  }, [a, n, pair]);
  const d = useMemo(() => switchCrossings(base, flipped), [base, flipped]);
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const curves = useMemo(() => diagramCurves(d), [d]);
  const sigma = useMemo(() => signature(base), [base]);
  const untied = useMemo(() => isUnknotDiagram(d), [d]);
  const left = useMemo(() => isUnknotDiagram(switchCrossings(a, flipped.filter((i) => i < n))), [a, flipped, n]);
  const rightBase = useMemo(() => (pair === 'same' ? a : mirror(a)), [a, pair]);
  const right = useMemo(
    () =>
      isUnknotDiagram(
        switchCrossings(
          rightBase,
          flipped.filter((i) => i >= n).map((i) => i - n),
        ),
      ),
    [rightBase, flipped, n],
  );
  const u = findKnot(SUMMAND)!.unknotting as number;

  const choose = (p: Pair) => {
    setPair(p);
    setFlipped([]);
    setSearch(null);
  };
  const toggle = (i: number) => setFlipped((f) => (f.includes(i) ? f.filter((k) => k !== i) : [...f, i]));
  const k = flipped.length;

  const marks = flipped.map((i) => ({ index: i, colour: INK.highlight }));

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            height={380}
            onCrossingClick={toggle}
            marks={marks}
            pieceColour={(piece) => (piece.after >= 0 && piece.after < n ? COLOURS[1] : COLOURS[0])}
            ariaLabel={`Connected sum of 7_1 with ${pair === 'same' ? 'itself' : 'its mirror image'}, ${k} crossings changed. Click a crossing to change it.`}
          />
        </div>
        <KnotViewer3D curves={curves} relax relaxSteps={300} draggable height={380} beads={180} ariaLabel="The connected sum as a tube in 3D" />
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
        <DemoStat value={k} label="Crossings changed" tone="amber" />
        <DemoStat value={untied ? 'unknot' : 'knotted'} label="The sum now" tone="cyan" />
        <DemoStat value={minus(sigma)} label="Signature of the sum" tone="emerald" />
        <DemoStat value={`${u} + ${u} = ${2 * u}`} label={<>u(<Knot name={SUMMAND} />) twice, KnotInfo</>} tone="orange" />
        <DemoStat value={search ? search.changes?.length ?? '–' : '?'} label="Fewest on this diagram" tone="blue" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Join</span>
          <OptionGroup
            aria-label="Pair"
            options={[
              { value: 'same' as Pair, label: <><Knot name={SUMMAND} /> # <Knot name={SUMMAND} /></> },
              { value: 'mirror' as Pair, label: <><Knot name={SUMMAND} /> # mirror <Knot name={SUMMAND} /></> },
            ]}
            value={pair}
            onValueChange={choose}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={runSearch} disabled={search !== null || searching}>
            {searching ? 'Searching…' : 'Search this diagram'}
          </ActionButton>
          <ActionButton onClick={() => setFlipped([])} disabled={k === 0}>
            Undo all changes
          </ActionButton>
        </div>
        <DemoCallout>
          {search && search.changes ? (
            <>
              The search tried {search.tried} sets of crossings: none of {search.changes.length - 1} or fewer unties this diagram, and {search.changes.length} do.{' '}
              {pair === 'same' ? (
                <>
                  The signature is {minus(sigma)}, so every diagram needs at least {Math.abs(sigma) / 2}. Floor and search meet: u(<Knot name={SUMMAND} /> #{' '}
                  <Knot name={SUMMAND} />) = 6 = 3 + 3. Here the unknotting numbers do add.
                </>
              ) : (
                <>
                  But the signature is 0, so it puts no floor under the sum, and six is only what this diagram needs. In June 2025 Mark Brittenham and Susan Hermiller
                  showed that the sum can be untied in five changes, on a different diagram of the same knot: u(<Knot name={SUMMAND} /> # mirror{' '}
                  <Knot name={SUMMAND} />) ≤ 5, less than 3 + 3. Unknotting numbers do not simply add.
                </>
              )}
            </>
          ) : untied ? (
            <>
              Untied in {k} changes. On this diagram the two halves have to be untied separately (a sum is the unknot only when both pieces are), so each half needed
              at least its own three. Press Search this diagram to check every smaller set.
            </>
          ) : k > 0 ? (
            <>
              {left && right ? null : (
                <>
                  The blue half (the first <Knot name={SUMMAND} />) is {left ? 'untied' : 'still knotted'}; the red half is {right ? 'untied' : 'still knotted'}.{' '}
                </>
              )}
              The signature of the sum as drawn is {minus(sigma)}
              {pair === 'mirror' ? ': the two halves cancel, so it gives no floor at all.' : `, so at least ${Math.abs(sigma) / 2} changes are needed.`}
            </>
          ) : (
            <>
              Each <Knot name={SUMMAND} /> has unknotting number 3, so it is natural to guess the joined knot needs 3 + 3 = 6 changes. In the diagram the first copy is drawn blue and the
              second red. Click crossings to untie both halves, then search this diagram.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The sum is built from KnotInfo’s diagram of <Knot name={SUMMAND} /> by connectedSum; for the mirror-image sum, every crossing of the second half is switched. The search tries every set
          of crossings up to the size that works, testing each result with the Jones polynomial. Unknotting number of <Knot name={SUMMAND} />: KnotInfo (Livingston and Moore).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
