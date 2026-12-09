'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { writhe } from '@/lib/knots/diagram';
import { tangledUnknot } from '@/lib/knots/examples';
import { type Rotation, type Vec3, projectCurves } from '@/lib/knots/project';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { cameraRotation, relaxedCurves, scanViews } from '@/lib/knots/views';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { KnotViewer3D, type KnotViewerHandle } from '../shared/KnotViewer3D';
import { nameDiagram } from '../shared/naming';
import { normalise } from '@/lib/knots/layout';
import { signLabels } from './signLabels';
import { signed } from '../shared/format';

/**
 * Turn a knot in space and watch its shadow. The diagram on the right is the projection of exactly
 * what the camera sees, with over and under read from depth; the crossing count and writhe change
 * with the view, while the knot named from the diagram does not.
 */

const KNOTS = ['3_1', '4_1', '5_1', '5_2', '6_2', '7_4', '8_19', 'unknot'] as const;
type KnotId = (typeof KNOTS)[number];

function curvesFor(id: KnotId): Vec3[][] {
  const flat = id === 'unknot' ? diagramCurves(tangledUnknot(3, 4)) : diagramCurves(diagramOf(findKnot(id)!));
  // Relaxing first gives a genuinely three-dimensional shape to turn.
  return relaxedCurves(flat, id === 'unknot' ? 120 : 400);
}

export function TurnTheKnot() {
  const viewer = useRef<KnotViewerHandle>(null);
  const [id, setId] = useState<KnotId>('3_1');
  const [curves, setCurves] = useState(() => curvesFor('3_1'));
  const [projection, setProjection] = useState(() => projectCurves(curves));
  const [signs, setSigns] = useState(true);
  const [seen, setSeen] = useState(() => new Set([projection.diagram.x.length]));
  const [searched, setSearched] = useState<null | 'fewest' | 'most'>(null);
  const name = useMemo(() => nameDiagram(projection.diagram), [projection]);
  const n = projection.diagram.x.length;
  const w = writhe(projection.diagram);
  const minSeen = Math.min(...seen), maxSeen = Math.max(...seen);

  const choose = (next: KnotId) => {
    const cv = curvesFor(next);
    const p = projectCurves(cv, viewer.current?.view());
    setId(next);
    setCurves(cv);
    setProjection(p);
    setSeen(new Set([p.diagram.x.length]));
    setSearched(null);
  };

  const onChange = (cv: Vec3[][], view: Rotation) => {
    try {
      const p = projectCurves(cv, view);
      setProjection(p);
      setSeen((s) => (s.has(p.diagram.x.length) ? s : new Set([...s, p.diagram.x.length])));
    } catch {
      // Strands exactly on top of each other in this view: keep the last diagram.
    }
  };

  const search = (kind: 'fewest' | 'most') => {
    const cv = viewer.current?.curves() ?? curves;
    const views = scanViews(cv, 200);
    if (!views.length) return;
    const best = views.reduce((a, b) => ((kind === 'fewest' ? b.crossings < a.crossings : b.crossings > a.crossings) ? b : a));
    viewer.current?.setView(best.yaw, best.pitch);
    onChange(cv, cameraRotation(best.yaw, best.pitch));
    setSearched(kind);
  };

  const target = id === 'unknot' ? 'the unknot' : prettyName(id);
  const drawing = useMemo(() => normalise(projection.drawing), [projection]);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div onPointerDown={() => setSearched(null)}>
          <KnotViewer3D
            ref={viewer}
            curves={curves}
            draggable={false}
            height={340}
            onChange={onChange}
            ariaLabel={`${target} in 3D. Drag to turn it; the diagram beside it is what the camera sees.`}
          />
        </div>
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={324}
            arrows
            overlay={signs ? signLabels(drawing, projection.diagram.sign) : undefined}
            ariaLabel={`The diagram seen from the current view: ${n} crossings, writhe ${w}.`}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={name.short} label="Named from this view" tone="cyan" />
        <DemoStat value={n} label="Crossings in this view" />
        <DemoStat value={signed(w)} label="Writhe (sum of signs)" tone={w > 0 ? 'emerald' : w < 0 ? 'rose' : undefined} />
        <DemoStat value={minSeen === maxSeen ? minSeen : `${minSeen}–${maxSeen}`} label="Crossing counts seen" />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Knot"
          options={KNOTS.map((k) => ({ value: k, label: k === 'unknot' ? 'Tangled unknot' : <Knot name={k} /> }))}
          value={id}
          onValueChange={choose}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => search('fewest')}>Find the fewest crossings</ActionButton>
          <ActionButton onClick={() => search('most')}>Find the most</ActionButton>
          <ToggleButton pressed={signs} onPressedChange={setSigns}>
            Show crossing signs
          </ToggleButton>
        </div>
        <DemoCallout>
          {searched === 'fewest' ? (
            <>
              Out of 200 directions, this one shows the fewest crossings: {n}.{' '}
              {id !== 'unknot' && findKnot(id) && n === findKnot(id)!.crossings ? (
                <>
                  That is the crossing number of <Knot name={id} />, the least any diagram of it can have.
                </>
              ) : id === 'unknot' ? (
                n === 0 ? (
                  <>No crossings at all, so this tangle is the unknot, and the view proves it.</>
                ) : (
                  <>This tangle is the unknot, but none of these views shows it without crossings; to get there the shape has to be moved, not just turned.</>
                )
              ) : (
                <>
                  The table diagram of <Knot name={id} /> has {findKnot(id)!.crossings}. A view of one fixed shape need not reach the minimum; deforming the
                  knot can do better.
                </>
              )}
            </>
          ) : searched === 'most' ? (
            <>
              The busiest of 200 directions shows {n} crossings, with writhe {signed(w)}. {name.long}
            </>
          ) : maxSeen > minSeen ? (
            <>
              You have seen {minSeen === maxSeen - 1 ? `${minSeen} and ${maxSeen}` : `from ${minSeen} to ${maxSeen}`} crossings, and the writhe changes too. The
              name read from each picture stays the same: {name.long} Crossings belong to the view, the knot to the shape.
            </>
          ) : (
            <>
              Drag the 3D knot to turn it. The diagram on the right is its shadow, with a gap wherever a strand passes behind another. Emerald plus signs mark
              right-handed crossings and rose minus signs left-handed ones; their sum is the writhe.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
