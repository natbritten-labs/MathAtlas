'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { tangledUnknot } from '@/lib/knots/examples';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { type Rotation, type Vec3, projectCurves } from '@/lib/knots/project';
import { KnotPicker } from '../shared/KnotPicker';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { nameDiagram } from '../shared/naming';
import { Knot } from '../shared/Knot';
import { formatJones } from '../shared/format';
import { jones } from '@/lib/knots/bracket';

/**
 * Grab the tube and pull. The knot is named live from whatever diagram the camera sees, by looking
 * its invariants up in the table, so the name stays put however the curve is deformed.
 */

const EXTRA = [{ id: 'unknot', label: 'Tangled unknot' }];

function curvesFor(id: string): Vec3[][] {
  if (id === 'unknot') return diagramCurves(tangledUnknot(4, 4));
  return diagramCurves(diagramOf(findKnot(id)!));
}

export function GrabAKnot() {
  const [id, setId] = useState('3_1');
  const [curves, setCurves] = useState(() => curvesFor('3_1'));
  const [projection, setProjection] = useState(() => projectCurves(curves));
  const [relax, setRelax] = useState(true);
  const [pulls, setPulls] = useState(0);
  const [range, setRange] = useState<[number, number]>(() => [projection.diagram.x.length, projection.diagram.x.length]);
  const name = useMemo(() => nameDiagram(projection.diagram), [projection]);
  const V = useMemo(() => (projection.diagram.x.length <= 40 ? jones(projection.diagram) : null), [projection]);
  const crossings = projection.diagram.x.length;
  const [minSeen, maxSeen] = range;

  const choose = (next: string) => {
    const cv = curvesFor(next);
    const p = projectCurves(cv);
    setId(next);
    setCurves(cv);
    setProjection(p);
    setPulls(0);
    setRange([p.diagram.x.length, p.diagram.x.length]);
  };

  const onChange = (cv: Vec3[][], view: Rotation) => {
    try {
      const p = projectCurves(cv, view);
      const n = p.diagram.x.length;
      setProjection(p);
      setRange(([lo, hi]) => [Math.min(lo, n), Math.max(hi, n)]);
    } catch {
      // Strands exactly on top of each other in this view: keep the last diagram.
    }
  };

  const target = id === 'unknot' ? 'the unknot' : prettyName(id);
  const targetNode = id === 'unknot' ? 'the unknot' : <Knot name={id} />;
  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_15rem]">
        <div onPointerDown={() => setPulls((p) => p + 1)}>
          <KnotViewer3D
            curves={curves}
            relax={relax}
            relaxSteps={Infinity}
            draggable
            onChange={onChange}
            ariaLabel={`A knotted tube in 3D, currently ${target}. Drag the tube to pull it; drag the background to turn the view.`}
          />
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 lg:grid-cols-1">
          <DemoStat value={name.short} label="Named from this view" tone="cyan" />
          <DemoStat value={crossings} label="Crossings in this view" />
          <DemoStat value={minSeen === maxSeen ? minSeen : `${minSeen}–${maxSeen}`} label="Range of crossings seen" />
          <DemoStat value={V ? formatJones(V) : '–'} label="Jones polynomial V(t)" />
        </div>
      </div>
      <DemoControls>
        <KnotPicker value={id} onChange={choose} max={8} extra={EXTRA} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={relax} onPressedChange={setRelax}>
            Relax
          </ToggleButton>
          <ActionButton onClick={() => choose(id)}>Start again</ActionButton>
        </div>
        <DemoCallout>
          {pulls === 0 ? (
            <>
              Drag the tube to pull a strand, or drag the dark background to turn the knot. The tube cannot pass through itself, so every shape you make is the same
              knot, {targetNode}. The panel names the knot from the picture the camera sees.
            </>
          ) : name.unknot && id !== 'unknot' ? (
            <>The picture reads as the unknot. That cannot happen by pulling alone, so the view is probably degenerate for a moment; turn the camera slightly.</>
          ) : maxSeen > minSeen ? (
            <>
              You have seen between {minSeen} and {maxSeen} crossings, yet the name has not changed: {name.long} The crossing count belongs to the picture; the
              knot is what survives every picture.
            </>
          ) : (
            <>{name.long} Pull harder, or turn the view, and watch the crossing count change while the name stays.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
