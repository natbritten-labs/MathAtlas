'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { jones } from '@/lib/knots/bracket';
import { diagramCurves } from '@/lib/knots/curves';
import { componentCount } from '@/lib/knots/diagram';
import { tangledUnknot } from '@/lib/knots/examples';
import { equals, substitutePower } from '@/lib/knots/poly';
import { type Vec3, projectCurves } from '@/lib/knots/project';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { Knot } from '../shared/Knot';
import { formatJones } from '../shared/format';
import { nameDiagram } from '../shared/naming';
import { useProjection } from '../shared/useProjection';

/**
 * The Jones polynomial of whatever the camera sees, by the fast contraction, for a knot you can pull
 * about. Mirror it and V(t) turns into V(1/t): when the two differ, the knot is chiral.
 */

const OPTIONS = ['3_1', '4_1', '5_1', '6_3', '9_42', 'unknot'] as const;
type Option = (typeof OPTIONS)[number];
const MAX = 60;

function curvesFor(o: Option): Vec3[][] {
  return diagramCurves(o === 'unknot' ? tangledUnknot(4, 4) : diagramOf(findKnot(o)!));
}

export function JonesLive() {
  const [option, setOption] = useState<Option>('3_1');
  const [mirrored, setMirrored] = useState(false);
  const [relax, setRelax] = useState(true);
  const curves = useMemo(() => {
    const c = curvesFor(option);
    return mirrored ? c.map((cv) => cv.map(([x, y, z]) => [x, y, -z] as Vec3)) : c;
  }, [option, mirrored]);
  const { projection, update, setProjection } = useProjection(curves);
  useEffect(() => {
    try {
      setProjection(projectCurves(curves));
    } catch {
      // A degenerate view keeps the last diagram.
    }
  }, [curves, setProjection]);
  const d = projection.diagram;
  const n = d.x.length;
  const V = useMemo(() => (componentCount(d) === 1 && n <= MAX ? jones(d) : null), [d, n]);
  const Vm = V ? substitutePower(V, -1) : null;
  const symmetric = V && Vm ? equals(V, Vm) : false;
  const name = useMemo(() => nameDiagram(d), [d]);
  const unknotV = V !== null && V.low === 0 && V.c.length === 1 && V.c[0] === 1;
  const record = option === 'unknot' ? null : findKnot(option)!;
  const amphi = record?.symmetry.includes('amphicheiral') ?? true;

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_18rem]">
        <KnotViewer3D
          curves={curves}
          relax={relax}
          draggable
          onChange={update}
          height={400}
          ariaLabel={`A knotted tube${record ? `, ${mirrored ? 'the mirror image of ' : ''}${prettyName(record.name)}` : ''}. Drag it to pull it or turn it.`}
        />
        <div className="space-y-3 p-4">
          <DemoStat value={n} label="Crossings in this view" />
          <DemoStat value={name.short} label="Named from this view" tone="cyan" />
          <div>
            <div className="break-words font-mono text-sm font-bold tabular-nums text-cyan-300">{V ? formatJones(V) : '–'}</div>
            <div className="text-[10px] leading-tight text-muted-foreground">V(t), live from this view</div>
          </div>
          <div>
            <div className="break-words font-mono text-sm font-bold tabular-nums text-amber-300">{Vm ? formatJones(Vm) : '–'}</div>
            <div className="text-[10px] leading-tight text-muted-foreground">V(1/t): the Jones polynomial of the mirror image</div>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Knot"
            options={OPTIONS.map((o) => ({ value: o, label: o === 'unknot' ? 'Tangled unknot' : <Knot name={o} /> }))}
            value={option}
            onValueChange={setOption}
          />
          <ToggleButton pressed={mirrored} onPressedChange={setMirrored}>
            Mirror image
          </ToggleButton>
          <ToggleButton pressed={relax} onPressedChange={setRelax}>
            Relax
          </ToggleButton>
        </div>
        <DemoCallout>
          {!V ? (
            <>This view has more than {MAX} crossings; turn the knot or let it relax.</>
          ) : unknotV ? (
            <>
              V(t) = 1, the Jones polynomial of the unknot{option === 'unknot' ? ', and this tangle really is the unknot: let it relax and it falls open' : ''}. Nobody knows
              whether a knotted loop can have V(t) = 1: no such knot exists up to 24 crossings.
            </>
          ) : !symmetric ? (
            <>
              V(t) and V(1/t) differ, and mirroring a knot replaces t by 1/t, so this knot and its mirror image are different knots: it is <strong>chiral</strong>.
              {mirrored ? ' You are looking at the mirror image now; its polynomial is the other one.' : ' Press Mirror image and the two lines swap.'} Deform it as
              much as you like; the polynomial will not change.
            </>
          ) : amphi ? (
            <>
              V(t) = V(1/t). That fits: <Knot name={option} /> can be deformed into its own mirror image (it is amphichiral), so its Jones polynomial has to be
              symmetric.
            </>
          ) : (
            <>
              V(t) = V(1/t), yet KnotInfo lists <Knot name={option} /> as chiral: its mirror image is a different knot, proved by other invariants. The Jones
              polynomial detects chirality often, but not always.
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">Computed live by contracting the diagram one crossing at a time (up to {MAX} crossings). Symmetry types: KnotInfo (Livingston and Moore).</p>
      </DemoControls>
    </DemoFrame>
  );
}
