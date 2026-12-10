'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { alexanderPolynomial, determinantOf, formatAlexander } from '@/lib/knots/alexander';
import { jones } from '@/lib/knots/bracket';
import { diagramCurves, fitCurves, trefoilCurve, whiteheadDouble } from '@/lib/knots/curves';
import { componentCount } from '@/lib/knots/diagram';
import { type Vec3, projectCurves } from '@/lib/knots/project';
import { type KnotRecord, diagramOf, knotsTo12 } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { Knot } from '../shared/Knot';
import { formatJones } from '../shared/format';
import { useProjection } from '../shared/useProjection';

/**
 * Knots the Alexander polynomial cannot see: the Kinoshita–Terasaka and Conway knots from the table,
 * and Whitehead doubles of the trefoil. Δ(t) and V(t) are computed live from the view on screen.
 */

type Choice = 'whitehead' | '11n_34' | '11n_42';
const MAX = 40;

function doubleCurves(twists: number): Vec3[][] {
  return fitCurves([whiteheadDouble(trefoilCurve(), twists, 1)]);
}

export function AlexanderBlindSpots() {
  const [choice, setChoice] = useState<Choice>('whitehead');
  const [twists, setTwists] = useState(0);
  const [relax, setRelax] = useState(false);
  const [table, setTable] = useState<KnotRecord[] | null>(null);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t));
    return () => {
      live = false;
    };
  }, []);
  const record = choice === 'whitehead' ? null : table?.find((k) => k.name === choice) ?? null;
  const curves = useMemo(() => {
    if (choice === 'whitehead') return doubleCurves(twists);
    return record ? diagramCurves(diagramOf(record)) : doubleCurves(0);
  }, [choice, twists, record]);
  const { projection, update, setProjection } = useProjection(curves);
  // A new curve starts from the straight-on view, even before the viewer reports one.
  useEffect(() => {
    try {
      setProjection(projectCurves(curves));
    } catch {
      // Degenerate view: keep the last diagram until the viewer reports a new one.
    }
  }, [curves, setProjection]);
  const d = projection.diagram;
  const n = d.x.length;
  const inv = useMemo(() => {
    if (componentCount(d) !== 1 || n > MAX) return null;
    const A = alexanderPolynomial(d);
    return { A, V: jones(d), det: determinantOf(A) };
  }, [d, n]);
  const trivialA = inv !== null && inv.A.length === 1;
  const trivialV = inv !== null && inv.V.low === 0 && inv.V.c.length === 1 && inv.V.c[0] === 1;

  const label = choice === 'whitehead' ? 'Whitehead double of the trefoil' : choice === '11n_34' ? 'the Conway knot' : 'the Kinoshita–Terasaka knot';
  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_18rem]">
        <div onPointerDown={() => setMoved(true)}>
          <KnotViewer3D
            curves={curves}
            relax={relax}
            draggable
            onChange={update}
            beads={choice === 'whitehead' ? 220 : 160}
            tube={0.07}
            height={400}
            ariaLabel={`A tube in 3D: ${label}. Drag it to pull it or turn the view.`}
          />
        </div>
        <div className="space-y-3 p-4">
          <DemoStat value={n} label="Crossings in this view" />
          <DemoStat value={inv ? formatAlexander(inv.A) : '–'} label="Alexander polynomial Δ(t), live" tone="cyan" />
          <DemoStat value={inv ? inv.det : '–'} label="Determinant |Δ(−1)|" />
          <div>
            <div className="break-words font-mono text-sm font-bold tabular-nums text-violet-300">{inv ? formatJones(inv.V) : '–'}</div>
            <div className="text-[10px] leading-tight text-muted-foreground">Jones polynomial V(t), live</div>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Knot"
            options={[
              { value: 'whitehead', label: 'Whitehead double' },
              { value: '11n_34', label: <>Conway <Knot name="11n_34" /></> },
              { value: '11n_42', label: <>Kinoshita–Terasaka <Knot name="11n_42" /></> },
            ]}
            value={choice}
            onValueChange={(c) => {
              setChoice(c);
              setMoved(false);
            }}
          />
          <ToggleButton pressed={relax} onPressedChange={setRelax}>
            Relax
          </ToggleButton>
        </div>
        {choice === 'whitehead' && (
          <LabeledSlider
            label="Full twists in the doubled strands"
            value={twists}
            min={-3}
            max={3}
            step={1}
            displayValue={twists}
            onValueChange={(v) => {
              setTwists(v);
              setMoved(false);
            }}
          />
        )}
        <DemoCallout>
          {!inv ? (
            <>
              {choice !== 'whitehead' && !table ? 'Loading the 11- and 12-crossing table…' : 'This view has too many crossings to compute quickly; turn the knot to a simpler view.'}
            </>
          ) : trivialA && !trivialV ? (
            <>
              Δ(t) = 1, exactly the Alexander polynomial of the unknot, so it cannot tell this knot from a plain loop. The Jones polynomial is not 1, so the knot is
              really knotted.{' '}
              {choice === 'whitehead'
                ? 'Take two parallel copies of the trefoil with no twisting between them and hook their ends together with a clasp: every such untwisted double has Δ = 1.'
                : 'The Conway and Kinoshita–Terasaka knots are mutants of each other: cut out a disc meeting the knot in four points, turn it over and glue it back. Δ, V and many other invariants cannot see that move.'}
              {moved ? ' Pulling the tube changes the view and the crossing count, never Δ.' : ''}
            </>
          ) : choice === 'whitehead' ? (
            <>
              With {Math.abs(twists)} full {Math.abs(twists) === 1 ? 'twist' : 'twists'} between the strands, Δ(t) = {formatAlexander(inv.A)}. The twists change Δ;
              only the untwisted double hides behind Δ = 1. Set the slider back to 0.
            </>
          ) : (
            <>Δ(t) = {formatAlexander(inv.A)}. Compare it with the value KnotInfo lists.</>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Conway and Kinoshita–Terasaka knots: PD codes from KnotInfo (Livingston and Moore). The Whitehead double is built as a curve and its invariants computed from
          the projection on screen.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
