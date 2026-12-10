'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { alexanderPolynomial, formatAlexander } from '@/lib/knots/alexander';
import { cableCurve, diagramCurves, figureEightCurve, torusCurve, trefoilCurve, whiteheadDouble } from '@/lib/knots/curves';
import { componentCount } from '@/lib/knots/diagram';
import { type Vec3, projectCurves } from '@/lib/knots/project';
import { cableAlexander, sameAlexander, torusAlexander } from '@/lib/knots/satellite';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { KnotPicker } from '../shared/KnotPicker';
import { KnotViewer3D, type KnotViewerHandle } from '../shared/KnotViewer3D';
import { Knot } from '../shared/Knot';
import { nameDiagram } from '../shared/naming';
import { useProjection } from '../shared/useProjection';

/**
 * Thurston's three kinds of knot, built live: a torus knot drawn on its torus, a satellite drawn
 * inside the tube round its companion knot, and a hyperbolic knot from the table. The Alexander
 * polynomial of whatever the camera sees is checked against the formula for its kind.
 */

type Kind = 'torus' | 'satellite' | 'hyperbolic';
type Companion = '3_1' | '4_1';
type Pattern = 'cable' | 'double';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const COMPANION_CURVE: Record<Companion, () => Vec3[]> = { '3_1': () => trefoilCurve(240), '4_1': () => figureEightCurve(240) };
const TUBE = 0.22;
/** The torus knots in the table (KnotInfo), by (p, q). */
const TORUS_NAMES: Record<string, string> = { '2,3': '3_1', '2,5': '5_1', '2,7': '7_1', '3,4': '8_19', '2,9': '9_1', '3,5': '10_124', '2,11': '11a_367' };

function surfaceMaterial() {
  return new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.16, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false });
}

export function ThreeKinds() {
  const [kind, setKind] = useState<Kind>('torus');
  const [p, setP] = useState(2);
  const [q, setQ] = useState(5);
  const [companion, setCompanion] = useState<Companion>('3_1');
  const [pattern, setPattern] = useState<Pattern>('cable');
  const [cq, setCq] = useState(3);
  const [hyp, setHyp] = useState('5_2');

  const companionCurve = useMemo(() => COMPANION_CURVE[companion](), [companion]);
  const curves = useMemo<Vec3[][]>(() => {
    if (kind === 'torus') return torusCurve(p, q, 360);
    if (kind === 'satellite') return pattern === 'cable' ? cableCurve(companionCurve, 2, cq, TUBE, 700) : [whiteheadDouble(companionCurve, 0, 1, 0.12, 800)];
    return diagramCurves(diagramOf(findKnot(hyp)!));
  }, [kind, p, q, pattern, cq, companionCurve, hyp]);

  const viewer = useRef<KnotViewerHandle>(null);
  const { projection, update, setProjection } = useProjection(curves);
  // A new curve is projected from the camera's current direction straight away.
  useEffect(() => {
    try {
      setProjection(projectCurves(curves, viewer.current?.view()));
    } catch {
      // Strands exactly on top of each other in this view: keep the last diagram.
    }
  }, [curves, setProjection]);

  const d = projection.diagram;
  const isKnot = componentCount(d) === 1;
  const live = useMemo(() => (isKnot && d.x.length <= 60 ? alexanderPolynomial(d) : null), [d, isKnot]);
  const expected = useMemo(() => {
    if (kind === 'torus') return gcd(p, q) === 1 ? torusAlexander(p, q) : null;
    if (kind === 'satellite') return pattern === 'cable' ? cableAlexander(findKnot(companion)!.alexander, 2, cq) : [1];
    return findKnot(hyp)!.alexander;
  }, [kind, p, q, pattern, cq, companion, hyp]);
  const matches = live && expected ? sameAlexander(live, expected) : false;
  const name = useMemo(() => (kind === 'hyperbolic' && isKnot && d.x.length <= 30 ? nameDiagram(d) : null), [kind, isKnot, d]);
  const torusName = kind === 'torus' ? TORUS_NAMES[`${Math.min(p, q)},${Math.max(p, q)}`] ?? null : null;
  const record = kind === 'hyperbolic' ? findKnot(hyp)! : null;
  const torusFromTable = record !== null && record.volume === 0;
  const kindLabel = kind === 'hyperbolic' ? (torusFromTable ? 'torus' : 'hyperbolic') : kind;

  const extra = useMemo(() => {
    if (kind === 'torus') return () => new THREE.Mesh(new THREE.TorusGeometry(2, 0.9, 24, 72), surfaceMaterial());
    if (kind === 'satellite') {
      const pts = companionCurve.map((v) => new THREE.Vector3(...v));
      return () => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, pattern === 'cable' ? TUBE * 1.35 : 0.38, 16, true), surfaceMaterial());
    }
    return undefined;
  }, [kind, companionCurve, pattern]);

  const links = kind === 'torus' && gcd(p, q) > 1;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
        <KnotViewer3D
          ref={viewer}
          curves={curves}
          draggable={false}
          relax={kind === 'hyperbolic'}
          height={360}
          tube={0.07}
          beads={kind === 'satellite' ? 420 : 240}
          extra={extra}
          extraKey={`${kind}-${companion}-${pattern}`}
          extraFollowsKnot
          onChange={update}
          ariaLabel={kind === 'torus' ? `The torus knot T(${p}, ${q}) on its torus` : kind === 'satellite' ? 'A satellite knot inside the tube round its companion' : `The knot ${prettyName(hyp)}`}
        />
        <div className="grid grid-cols-2 content-start gap-3 p-4">
          <DemoStat value={d.x.length} label="Crossings in view" />
          <DemoStat
            value={kindLabel}
            label="Kind"
            tone={kindLabel === 'hyperbolic' ? 'cyan' : kindLabel === 'torus' ? 'amber' : 'rose'}
          />
          <DemoStat value={live ? formatAlexander(live) : links ? 'link' : '–'} label="Δ(t) of the view" className="col-span-2" />
          <DemoStat value={expected ? formatAlexander(expected) : '–'} label={kind === 'hyperbolic' ? 'Δ(t) from KnotInfo' : 'Δ(t) from the formula'} className="col-span-2" tone={matches ? 'emerald' : undefined} />
          <DemoStat value={record ? record.volume.toFixed(4) : kind === 'torus' ? '0' : '–'} label={record ? 'Volume (KnotInfo)' : 'Hyperbolic volume'} tone="orange" />
          <DemoStat value={torusName ? prettyName(torusName) : name ? name.short : kind === 'hyperbolic' ? '–' : 'not in it'} label="Table name" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Kind of knot"
          options={[
            { value: 'torus' as Kind, label: 'Torus' },
            { value: 'satellite' as Kind, label: 'Satellite' },
            { value: 'hyperbolic' as Kind, label: 'Hyperbolic' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        {kind === 'torus' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="p (times round the central axis)" value={p} min={2} max={7} onValueChange={setP} />
            <LabeledSlider label="q (times through the hole)" value={q} min={2} max={9} onValueChange={setQ} />
          </div>
        )}
        {kind === 'satellite' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-muted-foreground">Companion</span>
            <OptionGroup
              aria-label="Companion"
              options={[
                { value: '3_1' as Companion, label: <Knot name="3_1" /> },
                { value: '4_1' as Companion, label: <Knot name="4_1" /> },
              ]}
              value={companion}
              onValueChange={setCompanion}
            />
            <span className="text-xs text-muted-foreground">Pattern</span>
            <OptionGroup
              aria-label="Pattern"
              options={[
                { value: 'cable' as Pattern, label: 'Cable' },
                { value: 'double' as Pattern, label: 'Whitehead double' },
              ]}
              value={pattern}
              onValueChange={setPattern}
            />
            {pattern === 'cable' && (
              <LabeledSlider className="min-w-48 flex-1" label="Twists round the tube (q)" value={cq} min={1} max={9} step={2} onValueChange={setCq} />
            )}
          </div>
        )}
        {kind === 'hyperbolic' && <KnotPicker value={hyp} onChange={setHyp} />}
        <DemoCallout>
          {kind === 'torus' ? (
            links ? (
              <>
                p = {p} and q = {q} share a factor, so the curve closes up after going round only part of the way and the result is a link of {gcd(p, q)} torus knots.
                Make them coprime to get a knot.
              </>
            ) : (
              <>
                T({p}, {q}) lies on the grey torus, going {p} times round its hole and {q} times through it. Turn it and the crossings change, but the Alexander polynomial
                of the view always equals the torus-knot formula{matches ? '' : ' (the view is still settling)'}. A torus knot has no hyperbolic structure: its
                complement is made of circles, and its volume is 0.
                {torusName ? (
                  <>
                    {' '}
                    It is <Knot name={torusName} /> in the table.
                  </>
                ) : (
                  ' It has more than 12 crossings, so it is beyond the table here.'
                )}
              </>
            )
          ) : kind === 'satellite' ? (
            <>
              {pattern === 'cable' ? (
                <>
                  The knot runs twice along a <Knot name={companion} /> and {cq} times round inside the grey tube. Its Alexander polynomial is the companion’s, with t
                  replaced by t², times that of T(2, {cq}){matches ? ': the polynomial of the view matches.' : '.'}
                </>
              ) : (
                <>
                  The Whitehead double runs along <Knot name={companion} /> and back, with a clasp. Its Alexander polynomial is 1{live && live.length === 1 ? ', as computed from the view' : ''},
                  although it is certainly knotted.
                </>
              )}{' '}
              The grey tube’s surface is a torus in the knot’s complement that cannot be squashed or pushed off, which is what makes it a satellite. Its complement is not hyperbolic, so it has no hyperbolic volume.
            </>
          ) : torusFromTable ? (
            <>
              <Knot name={hyp} /> has volume 0 in KnotInfo: it is a torus knot, with no hyperbolic structure. Switch to Torus to see it on its torus.
            </>
          ) : (
            <>
              <Knot name={hyp} /> is hyperbolic: the space around it carries a geometry of constant negative curvature, and its volume, {record!.volume.toFixed(4)}, is an
              invariant. In the KnotInfo table to 12 crossings only seven prime knots have volume 0, all torus knots: every other one is hyperbolic, and none is a satellite.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The diagram, and its Alexander polynomial, are read live from what the camera sees. Volumes and the table’s polynomials: KnotInfo (Livingston and Moore).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
