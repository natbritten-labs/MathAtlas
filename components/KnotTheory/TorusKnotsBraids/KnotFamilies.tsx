'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { torusCurve } from '@/lib/knots/curves';
import { componentCount } from '@/lib/knots/diagram';
import { pretzelCurve, pretzelDeterminant, torusComponents, torusCrossingNumber, torusGenus } from '@/lib/knots/families';
import { identify } from '@/lib/knots/identify';
import { type Vec3, projectCurves } from '@/lib/knots/project';
import { type KnotRecord, knotsTo10, knotsTo12, prettyName } from '@/lib/knots/table';
import { KnotViewer3D, type KnotViewerHandle } from '../shared/KnotViewer3D';
import { Knot } from '../shared/Knot';
import { useProjection } from '../shared/useProjection';

/**
 * Three families of knots with a dial for each parameter: torus knots T(p, q) wound on a see-through
 * torus, twist knots, and pretzel knots P(a, b, c). The curve is built in space, flattened to a
 * diagram from the current view, and named by its invariants against the KnotInfo table to 12
 * crossings; the family's formulas are shown beside what the diagram gives.
 */

type Family = 'torus' | 'twist' | 'pretzel';
const PRETZEL_VALUES = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
const MAX_VIEW = 60;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

function torusMaterial() {
  return new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.18, roughness: 0.55, side: THREE.DoubleSide, depthWrite: false });
}

/** |Δ(−1)|, the determinant. */
const determinantOf = (delta: readonly number[]) => Math.abs(delta.reduce((s, c, i) => s + (i % 2 ? -c : c), 0));

function TorusWord({ p, q }: { p: number; q: number }) {
  if (p < 2) return <>no crossings: one strand</>;
  const inner =
    p === 2 ? (
      <>
        σ<sub>1</sub>
      </>
    ) : (
      <>
        σ<sub>1</sub>
        {p > 3 ? '…' : ''}σ<sub>{p - 1}</sub>
      </>
    );
  return (
    <>
      {p === 2 ? inner : <>({inner})</>}
      {q > 1 && <sup>{q}</sup>}
    </>
  );
}

export function KnotFamilies() {
  const [family, setFamily] = useState<Family>('torus');
  const [p, setP] = useState(3);
  const [q, setQ] = useState(4);
  const [twists, setTwists] = useState(3);
  const [abc, setAbc] = useState([4, 9, 11]); // indices into PRETZEL_VALUES: (−3, 3, 5)
  const [showTorus, setShowTorus] = useState(true);
  const [table, setTable] = useState<readonly KnotRecord[]>(() => knotsTo10());
  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t));
    return () => {
      live = false;
    };
  }, []);

  const pretzel = abc.map((i) => PRETZEL_VALUES[i]);
  const curves = useMemo<Vec3[][]>(() => {
    if (family === 'torus') return torusCurve(p, q, Math.max(240, 40 * Math.max(p, q)));
    if (family === 'twist') return pretzelCurve([twists, 1, 1]);
    return pretzelCurve(pretzel);
  }, [family, p, q, twists, pretzel.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const viewer = useRef<KnotViewerHandle>(null);
  const { projection, update, setProjection } = useProjection(curves);
  useEffect(() => {
    try {
      setProjection(projectCurves(curves, viewer.current?.view()));
    } catch {
      // Strands exactly on top of each other in this view: keep the last diagram.
    }
  }, [curves, setProjection]);

  const d = projection.diagram;
  const comps = componentCount(d);
  const isKnot = comps === 1;
  const n = d.x.length;
  const id = useMemo(() => {
    if (!projection.clean || !isKnot || n === 0 || n > MAX_VIEW) return null;
    try {
      return identify(d, table);
    } catch {
      // A view the projection could not resolve cleanly: wait for the next one.
      return null;
    }
  }, [projection.clean, d, isKnot, n, table]);
  const least = id && id.matches.length ? Math.min(...id.matches.map((m) => m.knot.crossings)) : 0;
  const matches = id ? id.matches.filter((m) => m.knot.crossings === least) : [];
  const liveDet = id ? determinantOf(id.alexander) : null;
  const unknot = isKnot && (n === 0 || (id !== null && id.unknotCandidate && id.alexander.length === 1));

  const extra = useMemo(() => (family === 'torus' && showTorus ? () => new THREE.Mesh(new THREE.TorusGeometry(2, 0.9, 32, 96), torusMaterial()) : undefined), [family, showTorus]);

  const torusKnot = family === 'torus' && gcd(p, q) === 1;
  const expectedComps = family === 'torus' ? torusComponents(p, q) : null;
  const formulaDet = family === 'twist' ? 2 * twists + 1 : family === 'pretzel' ? pretzelDeterminant(pretzel[0], pretzel[1], pretzel[2]) : null;

  const nameNode =
    !isKnot ? (
      `link, ${comps} components`
    ) : unknot ? (
      'unknot'
    ) : matches.length ? (
      matches.map((m, i) => (
        <React.Fragment key={m.knot.name}>
          {i ? ' / ' : ''}
          {(m.mirror && !m.knot.symmetry.includes('amphicheiral') ? 'mirror ' : '') + prettyName(m.knot.name)}
        </React.Fragment>
      ))
    ) : id ? (
      'beyond the table'
    ) : (
      '–'
    );

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[3fr_2fr]">
        <KnotViewer3D
          ref={viewer}
          curves={curves}
          draggable={false}
          relax={false}
          height={380}
          tube={0.075}
          beads={family === 'torus' ? Math.min(420, 60 * Math.max(p, q)) : 220}
          extra={extra}
          extraKey={`${family}-${showTorus}`}
          extraFollowsKnot
          onChange={update}
          ariaLabel={
            family === 'torus'
              ? `The torus ${isKnot ? 'knot' : 'link'} T(${p}, ${q})${showTorus ? ' on a see-through torus' : ''}. Drag to turn it.`
              : family === 'twist'
                ? `A twist knot with ${twists} half twists. Drag to turn it.`
                : `The pretzel ${isKnot ? 'knot' : 'link'} P(${pretzel.join(', ')}). Drag to turn it.`
          }
        />
        <div className="grid grid-cols-2 content-start gap-3 p-4">
          <DemoStat value={n} label="Crossings in this view" />
          <DemoStat value={nameNode} label="Named from this view" tone="cyan" />
          {family === 'torus' ? (
            <>
              <DemoStat value={torusKnot ? torusCrossingNumber(p, q) : '–'} label="Fewest crossings: min(p(q − 1), q(p − 1))" tone="orange" />
              <DemoStat value={torusKnot ? torusGenus(p, q) : '–'} label="Genus and unknotting number: (p − 1)(q − 1)/2" tone="orange" />
              <DemoStat value={expectedComps} label="Components: gcd(p, q)" />
              <div>
                <div className="truncate font-mono text-lg font-bold text-module">
                  <TorusWord p={p} q={q} />
                </div>
                <div className="text-[10px] leading-tight text-muted-foreground">As a braid on {p} strands</div>
              </div>
            </>
          ) : (
            <>
              <DemoStat value={formulaDet ?? '–'} label={family === 'twist' ? 'Determinant formula: 2n + 1' : 'Determinant formula: |ab + bc + ca|'} tone="orange" />
              <DemoStat
                value={liveDet ?? '–'}
                label="Determinant |Δ(−1)| from this view"
                tone={liveDet !== null && liveDet === formulaDet ? 'emerald' : undefined}
              />
            </>
          )}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Family"
            options={[
              { value: 'torus' as Family, label: 'Torus knots' },
              { value: 'twist' as Family, label: 'Twist knots' },
              { value: 'pretzel' as Family, label: 'Pretzel knots' },
            ]}
            value={family}
            onValueChange={setFamily}
          />
          {family === 'torus' && (
            <ToggleButton pressed={showTorus} onPressedChange={setShowTorus}>
              Show the torus
            </ToggleButton>
          )}
        </div>
        {family === 'torus' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="p: times round the central axis" value={p} min={1} max={7} onValueChange={setP} />
            <LabeledSlider label="q: times through the hole" value={q} min={1} max={9} onValueChange={setQ} />
          </div>
        )}
        {family === 'twist' && <LabeledSlider label="n: half twists" value={twists} min={1} max={8} onValueChange={setTwists} />}
        {family === 'pretzel' && (
          <div className="grid gap-3 sm:grid-cols-3">
            {(['a', 'b', 'c'] as const).map((label, k) => (
              <LabeledSlider
                key={label}
                label={`${label}: half twists in column ${k + 1}`}
                value={abc[k]}
                displayValue={PRETZEL_VALUES[abc[k]]}
                min={0}
                max={PRETZEL_VALUES.length - 1}
                onValueChange={(v) => setAbc((cur) => cur.map((x, j) => (j === k ? v : x)))}
              />
            ))}
          </div>
        )}
        <DemoCallout>
          {family === 'torus' ? (
            !torusKnot ? (
              <>
                p and q share the factor {gcd(p, q)}, so the curve closes up after going only part of the way, and {gcd(p, q)} parallel copies are needed to use
                up the winding: T({p}, {q}) is a link of {gcd(p, q)} components.
              </>
            ) : Math.min(p, q) === 1 ? (
              <>
                With {p === 1 ? 'p' : 'q'} = 1 the curve goes round only once that way, and it can be slid off the torus and untangled: T({p}, {q}) is the unknot,
                however many crossings this view shows.
              </>
            ) : (
              <>
                The curve winds {p} times round the axis and {q} times through the hole, and closes up because gcd(p, q) = 1. T({p}, {q}) needs exactly{' '}
                {torusCrossingNumber(p, q)} crossings
                {matches.length ? (
                  <>
                    , and the table knows it as{' '}
                    {matches.map((m, i) => (
                      <React.Fragment key={m.knot.name}>
                        {i ? ' or ' : ''}
                        <Knot name={m.knot.name} />
                      </React.Fragment>
                    ))}
                    {matches.length > 1 ? ' (the Jones and Alexander polynomials cannot separate these two)' : ''}
                  </>
                ) : (
                  ', more than the table to 12 crossings goes'
                )}
                . Swap p and q and you get the same knot, wound the other way round the torus.
              </>
            )
          ) : family === 'twist' ? (
            <>
              A twist knot is {twists} half twist{twists === 1 ? '' : 's'} in a pair of strands, closed off with a clasp of two single crossings.{' '}
              {matches.length === 1 ? (
                <>
                  With {twists} it is <Knot name={matches[0].knot.name} />.
                </>
              ) : null}{' '}
              Changing one clasp crossing unties any twist knot, so every one of them has unknotting number 1.
            </>
          ) : !isKnot ? (
            <>
              P({pretzel.join(', ')}) is a link of {comps} components. A pretzel P(a, b, c) is a knot when at most one of a, b, c is even; with two or three
              even columns the strands close up separately.
            </>
          ) : (
            <>
              Three twisted columns joined at the top and bottom. The determinant |ab + bc + ca| = {formulaDet}
              {liveDet === formulaDet ? ' matches the value computed from this view.' : '.'}{' '}
              {unknot ? 'This choice unknots completely.' : matches.length ? <>This one is {matches.length > 1 ? 'one of ' : ''}{matches.map((m, i) => <React.Fragment key={m.knot.name}>{i ? ', ' : ''}<Knot name={m.knot.name} mirror={m.mirror && !m.knot.symmetry.includes('amphicheiral')} /></React.Fragment>)}.</> : 'This one is beyond the table to 12 crossings.'}{' '}
              {pretzel.join(',') === '-2,3,7' ? '' : <>Try (−2, 3, 7): it is <Knot name="12n_242" />.</>}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Named live from the Jones and Alexander polynomials of this view against the table to 12 crossings{table.length < 1000 ? ' (loading the 11- and 12-crossing knots)' : ''}. Data: KnotInfo (Livingston and Moore).
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
