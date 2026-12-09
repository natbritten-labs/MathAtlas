'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { jones } from '@/lib/knots/bracket';
import { diagramCurves, torusCurve } from '@/lib/knots/curves';
import { mirror } from '@/lib/knots/diagram';
import { equals, substitutePower } from '@/lib/knots/poly';
import type { Vec3 } from '@/lib/knots/project';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { STRAND_HEX } from '../shared/palette';
import { Knot } from '../shared/Knot';
import { formatJones } from '../shared/format';

/**
 * Knots found in nature or tied on purpose, each shown as its knot type with invariants computed from
 * the table diagram: molecules made by chemists, knotted proteins, and a knotted vortex in water.
 * Flip to the mirror image to see which of them come in two hands.
 */

interface Entry {
  id: string;
  knot: string;
  label: React.ReactNode;
  /** Plain-text name for screen readers. */
  text: string;
  where: React.ReactNode;
  status: 'experiment' | 'prediction';
  /** Draw as this torus knot instead of the table diagram (a cleaner picture of the same knot). */
  torus?: [number, number];
}

const ENTRIES: Entry[] = [
  {
    id: 'sauvage',
    knot: '3_1',
    label: 'First molecular trefoil',
    text: 'First molecular trefoil',
    where: (
      <>
        Christiane Dietrich-Buchecker and Jean-Pierre Sauvage made the first synthetic molecular trefoil in 1989, threading strands round copper ions and then
        closing the loop.
      </>
    ),
    status: 'experiment',
    torus: [2, 3],
  },
  {
    id: 'vortex',
    knot: '3_1',
    label: 'Vortex in water',
    text: 'Vortex in water',
    where: (
      <>
        Dustin Kleckner and William Irvine (Nature Physics, 2013) made trefoil-shaped vortex loops in water with 3D-printed hydrofoils. They untied themselves by
        reconnecting, as in the first demo.
      </>
    ),
    status: 'experiment',
  },
  {
    id: 'plant',
    knot: '4_1',
    label: 'Plant protein',
    text: 'Plant protein',
    where: <>William Taylor reported a figure-eight knot in the folded chain of a plant protein (Nature, 2000).</>,
    status: 'experiment',
  },
  {
    id: 'dehi',
    knot: '6_1',
    label: 'Enzyme DehI',
    text: 'Enzyme DehI',
    where: <>The <Knot name="6_1" /> knot in the enzyme DehI, reported in 2010, is the most complex knot yet found in a protein structure determined by experiment.</>,
    status: 'experiment',
  },
  {
    id: 'alphafold',
    knot: '7_1',
    label: 'AlphaFold prediction',
    text: 'AlphaFold prediction',
    where: (
      <>
        Brems and colleagues (2022) found a <Knot name="7_1" /> knot among protein structures predicted by AlphaFold. It is a prediction, not yet confirmed by experiment.
      </>
    ),
    status: 'prediction',
  },
  {
    id: 'leigh2020',
    knot: '7_4',
    label: (
      <>
        Synthetic <Knot name="7_4" />
      </>
    ),
    text: 'Synthetic 7 4 knot',
    where: <>David Leigh’s group tied a <Knot name="7_4" /> molecular knot in 2020.</>,
    status: 'experiment',
  },
  {
    id: 'leigh2017',
    knot: '8_19',
    label: (
      <>
        Synthetic <Knot name="8_19" />
      </>
    ),
    text: 'Synthetic 8 19 knot',
    where: (
      <>
        Danon and colleagues in Leigh’s group (Science, January 2017) tied an <Knot name="8_19" /> knot, the torus knot T(3, 4), in a closed loop of 192 atoms: three strands
        braided round metal ions, then joined.
      </>
    ),
    status: 'experiment',
    torus: [3, 4],
  },
];

export function KnotGallery() {
  const [id, setId] = useState('leigh2017');
  const [mirrored, setMirrored] = useState(false);
  const e = ENTRIES.find((x) => x.id === id)!;
  const record = findKnot(e.knot)!;
  const base = useMemo(() => diagramOf(record), [record]);
  const d = useMemo(() => (mirrored ? mirror(base) : base), [base, mirrored]);
  const V = useMemo(() => jones(d), [d]);
  const chiral = useMemo(() => !equals(V, substitutePower(V, -1)), [V]);
  const curves = useMemo<Vec3[][]>(() => {
    if (e.torus) {
      const c = torusCurve(e.torus[0], e.torus[1], 300);
      return mirrored ? c.map((cv) => cv.map(([x, y, z]) => [x, y, -z] as Vec3)) : c;
    }
    return diagramCurves(d);
  }, [e, d, mirrored]);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
        <KnotViewer3D
          curves={curves}
          relax={!e.torus}
          draggable
          autoRotate
          height={340}
          colours={[e.status === 'prediction' ? STRAND_HEX[3] : STRAND_HEX[0]]}
          ariaLabel={`The knot type of the example: ${e.text}`}
        />
        <div className="grid grid-cols-2 content-start gap-3 p-4">
          <DemoStat value={<Knot name={e.knot} mirror={mirrored && chiral} />} label="Knot type" tone={e.status === 'prediction' ? 'violet' : 'cyan'} />
          <DemoStat value={record.crossings} label="Crossing number" />
          <DemoStat value={formatJones(V)} label="Jones polynomial" className="col-span-2" />
          <DemoStat value={chiral ? 'chiral' : 'amphicheiral'} label="Mirror image" tone={chiral ? 'rose' : 'emerald'} />
          <DemoStat value={e.status === 'prediction' ? 'predicted' : 'observed'} label="Status" tone={e.status === 'prediction' ? 'violet' : 'orange'} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Example" options={ENTRIES.map((x) => ({ value: x.id, label: x.label, tone: x.status === 'prediction' ? 'violet' : undefined }))} value={id} onValueChange={setId} />
        <ToggleButton pressed={mirrored} onPressedChange={setMirrored}>
          Mirror image
        </ToggleButton>
        <DemoCallout tone={e.status === 'prediction' ? 'violet' : undefined}>
          {e.where}{' '}
          {mirrored ? (
            chiral ? (
              <>
                In the mirror the Jones polynomial changes (t becomes 1/t), so this is a different knot: a molecule with this shape comes in two hands, like a pair of
                gloves.
              </>
            ) : (
              <>The mirror image has the same Jones polynomial, and in fact the figure-eight knot can be deformed into its mirror image: it has no handedness.</>
            )
          ) : (
            <>Turn on the mirror image to see whether this knot has a handedness.</>
          )}
        </DemoCallout>
        <DemoNote>
          Each example is drawn as its knot type, not as the real molecule or protein chain. Invariants are computed here from KnotInfo’s diagram (Livingston and
          Moore). Violet marks a prediction that has not been confirmed by experiment.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
