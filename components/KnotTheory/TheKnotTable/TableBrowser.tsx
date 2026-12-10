'use client';

import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { alexanderPolynomial, formatAlexander } from '@/lib/knots/alexander';
import { jones } from '@/lib/knots/bracket';
import { colouringDeterminant } from '@/lib/knots/colourings';
import { diagramCurves } from '@/lib/knots/curves';
import { writhe } from '@/lib/knots/diagram';
import { drawDiagram } from '@/lib/knots/layout';
import { equals } from '@/lib/knots/poly';
import { signature } from '@/lib/knots/signature';
import { type KnotRecord, diagramOf, knotsTo10, knotsTo12, prettyName } from '@/lib/knots/table';
import { relaxedCurves } from '@/lib/knots/views';
import { cn } from '@/lib/utils';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { formatJones, minus, rangeText } from '../shared/format';

/**
 * The KnotInfo table to 12 crossings, each knot drawn from its PD code and relaxed in 3D. The
 * invariants on the left are recomputed in the browser from the PD code and set against the values
 * KnotInfo lists; the rest are KnotInfo's.
 */

function Row({ name, computed, listed, ok }: { name: React.ReactNode; computed: React.ReactNode; listed: React.ReactNode; ok: boolean | null }) {
  return (
    <tr className="border-t border-border/60 align-top">
      <td className="py-1 pr-2 text-muted-foreground">{name}</td>
      <td className="py-1 pr-2 font-mono text-cyan-300">{computed}</td>
      <td className="py-1 pr-2 font-mono text-orange-300">{listed}</td>
      <td className={cn('py-1 text-center font-bold', ok === null ? '' : ok ? 'text-emerald-400' : 'text-rose-400')}>{ok === null ? '' : ok ? '✓' : '✗'}</td>
    </tr>
  );
}

export function TableBrowser() {
  const [table, setTable] = useState<KnotRecord[]>(() => knotsTo10());
  const [loading, setLoading] = useState(false);
  const [n, setN] = useState(7);
  const [index, setIndex] = useState(3);
  const [relax, setRelax] = useState(false);
  const big = table.length > 300;

  const load = () => {
    if (big || loading) return;
    setLoading(true);
    knotsTo12()
      .then((t) => setTable(t))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    if (n > 10) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const ofN = useMemo(() => table.filter((k) => k.crossings === n), [table, n]);
  // Deferred, so dragging the slider through the 12-crossing knots stays smooth: the drawing, the 3D
  // shape and the invariants catch up when the reader pauses.
  const knot = useDeferredValue(ofN[Math.min(index, ofN.length - 1)] ?? table.find((k) => k.name === '3_1')!);
  const d = useMemo(() => diagramOf(knot), [knot]);
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const curves = useMemo(() => relaxedCurves(diagramCurves(d), 300), [d]);
  const live = useMemo(
    () => ({ V: jones(d), A: alexanderPolynomial(d), det: colouringDeterminant(d), sig: signature(d), w: writhe(d) }),
    [d],
  );
  const okV = equals(live.V, knot.jones);
  const okA = live.A.length === knot.alexander.length && live.A.every((c, i) => c === knot.alexander[i]);
  const okD = live.det === knot.determinant;
  const okS = live.sig === knot.signature;
  const allOk = okV && okA && okD && okS;

  const chooseN = (c: number) => {
    setN(c);
    setIndex(0);
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <KnotViewer3D curves={curves} relax={relax} draggable height={330} ariaLabel={`The knot ${prettyName(knot.name)} as a tube in 3D`} />
        <div className="p-2">
          <DiagramView drawing={drawing} height={314} ariaLabel={`Diagram of ${prettyName(knot.name)} drawn from its KnotInfo PD code`} />
        </div>
      </div>
      <div className="grid gap-4 border-t p-4 lg:grid-cols-[3fr_2fr]">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                <th className="pb-1 font-normal">
                  <span className="text-base font-bold normal-case text-foreground">
                    <Knot name={knot.name} />
                  </span>
                </th>
                <th className="pb-1 font-normal">Computed here</th>
                <th className="pb-1 font-normal">KnotInfo</th>
                <th className="pb-1 font-normal" />
              </tr>
            </thead>
            <tbody>
              <Row name="Crossings" computed={d.x.length} listed={knot.crossings} ok={d.x.length === knot.crossings} />
              <Row name="Jones V(t)" computed={formatJones(live.V)} listed={formatJones(knot.jones)} ok={okV} />
              <Row name="Alexander Δ(t)" computed={formatAlexander(live.A)} listed={formatAlexander(knot.alexander)} ok={okA} />
              <Row name="Determinant" computed={live.det} listed={knot.determinant} ok={okD} />
              <Row name="Signature" computed={minus(live.sig)} listed={minus(knot.signature)} ok={okS} />
            </tbody>
          </table>
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Writhe of this diagram</dt>
          <dd className="font-mono">{minus(live.w)}</dd>
          <dt className="text-muted-foreground">Alternating</dt>
          <dd className="font-mono text-orange-300">{knot.alternating ? 'yes' : 'no'}</dd>
          <dt className="text-muted-foreground">Genus</dt>
          <dd className="font-mono text-orange-300">{knot.genus}</dd>
          <dt className="text-muted-foreground">Unknotting number</dt>
          <dd className="font-mono text-orange-300">{rangeText(knot.unknotting)}</dd>
          <dt className="text-muted-foreground">Braid index</dt>
          <dd className="font-mono text-orange-300">{knot.braidIndex}</dd>
          <dt className="text-muted-foreground">Hyperbolic volume</dt>
          <dd className="font-mono text-orange-300">{knot.volume ? knot.volume.toFixed(6) : 'none (torus knot)'}</dd>
          <dt className="text-muted-foreground">Symmetry</dt>
          <dd className="font-mono text-orange-300">{knot.symmetry}</dd>
        </dl>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <span className="mr-1">Crossings:</span>
          {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => chooseN(c)}
              aria-pressed={n === c}
              className={cn('h-7 min-w-7 rounded border px-1.5 font-mono tabular-nums', n === c ? 'border-primary text-foreground ring-1 ring-primary' : 'hover:bg-accent')}
            >
              {c}
            </button>
          ))}
        </div>
        {n > 10 && !big ? (
          <p className="text-xs text-muted-foreground">Loading the 2,728 knots with 11 and 12 crossings…</p>
        ) : ofN.length > 1 ? (
          <LabeledSlider
            label={`Knot ${Math.min(index, ofN.length - 1) + 1} of ${ofN.length} with ${n} crossings`}
            value={Math.min(index, ofN.length - 1)}
            min={0}
            max={ofN.length - 1}
            onValueChange={setIndex}
            displayValue={prettyName(knot.name)}
          />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setIndex((i) => Math.max(0, Math.min(i, ofN.length - 1) - 1))}>Previous</ActionButton>
          <ActionButton onClick={() => setIndex((i) => Math.min(ofN.length - 1, i + 1))}>Next</ActionButton>
          <ActionButton onClick={() => setIndex(Math.floor(Math.random() * ofN.length))}>Random</ActionButton>
          <ToggleButton pressed={relax} onPressedChange={setRelax}>
            Keep relaxing
          </ToggleButton>
        </div>
        <DemoCallout>
          {!allOk ? (
            <>A recomputed value disagrees with KnotInfo for this knot. That should not happen; the module’s tests check every knot.</>
          ) : n <= 3 ? (
            <>
              The trefoil, the only knot with three crossings. Its Jones polynomial, Alexander polynomial, determinant and signature were all just computed from
              the PD code, and all four agree with KnotInfo.
            </>
          ) : (
            <>
              <Knot name={knot.name} />: all four invariants recomputed from its PD code agree with KnotInfo. {knot.alternating ? 'It is alternating: over and under alternate all the way round, and the drawing has exactly ' + knot.crossings + ' crossings, the fewest possible.' : 'It is not alternating: no diagram of it alternates over and under all the way round.'}{' '}
              {n > 10 ? 'Knots beyond 10 crossings are named by the Hoste–Thistlethwaite scheme: a for alternating, n for non-alternating.' : ''}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">Data: C. Livingston and A. H. Moore, <em>KnotInfo: Table of Knot Invariants</em>, knotinfo.org, accessed 9 December 2026. Orange values are KnotInfo’s; cyan values are computed on this page.</p>
      </DemoControls>
    </DemoFrame>
  );
}
