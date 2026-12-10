'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { alexanderPolynomial, formatAlexander } from '@/lib/knots/alexander';
import { jones } from '@/lib/knots/bracket';
import { diagramCurves, figureEightCurve, trefoilCurve, whiteheadDouble } from '@/lib/knots/curves';
import { type Diagram } from '@/lib/knots/diagram';
import { tangledUnknot } from '@/lib/knots/examples';
import { HARD_UNKNOTS, fromGauss } from '@/lib/knots/hard';
import { simplify } from '@/lib/knots/moves';
import { format } from '@/lib/knots/poly';
import { projectCurves, viewRotation } from '@/lib/knots/project';
import { signature } from '@/lib/knots/signature';
import { diagramOf, findKnot, knotsTo12 } from '@/lib/knots/table';
import { UNKNOT_TEST_LIMIT } from '@/lib/knots/unknotting';
import type { Vec3 } from '@/lib/knots/project';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';
import { Knot } from '../shared/Knot';

/**
 * Runs the unknot detectors that can be computed here on a chosen diagram: greedy simplification
 * (a certificate when it reaches no crossings), the Alexander polynomial, the signature and the Jones
 * polynomial. Each row also states, as of December 2026, whether that test is known to detect the
 * unknot. Khovanov and knot Floer homology are listed with their theorems but not computed.
 */

type Case = 'tangled' | 'culprit' | 'goeritz' | 'kt' | 'conway' | 'wd3' | 'wd4';
const MAX_MOVES = 14;

const CASES: { value: Case; label: string }[] = [
  { value: 'tangled', label: 'Tangled unknot' },
  { value: 'culprit', label: 'The Culprit' },
  { value: 'goeritz', label: 'Goeritz’s unknot' },
  { value: 'kt', label: 'Kinoshita–Terasaka' },
  { value: 'conway', label: 'Conway knot' },
  { value: 'wd3', label: 'Double of the trefoil' },
  { value: 'wd4', label: 'Double of the figure-eight' },
];

interface Built {
  diagram: Diagram;
  curves: Vec3[][];
  /** Whether the knot is in fact trivial (known for every case here). */
  trivial: boolean;
  /** Genus where it is known: KnotInfo for table knots, 1 for Whitehead doubles, 0 for unknots. */
  genus: number;
}

function build(c: Case, moves: number): Built {
  if (c === 'tangled') {
    const d = tangledUnknot(moves, 7);
    return { diagram: d, curves: diagramCurves(d), trivial: true, genus: 0 };
  }
  if (c === 'culprit' || c === 'goeritz') {
    const d = fromGauss(HARD_UNKNOTS.find((h) => h.id === c)!.gauss)!;
    return { diagram: d, curves: diagramCurves(d), trivial: true, genus: 0 };
  }
  if (c === 'kt' || c === 'conway') {
    const k = findKnot(c === 'kt' ? '11n_42' : '11n_34')!;
    const d = diagramOf(k);
    return { diagram: d, curves: diagramCurves(d), trivial: false, genus: k.genus };
  }
  const curve = whiteheadDouble(c === 'wd3' ? trefoilCurve(240) : figureEightCurve(240));
  return { diagram: projectCurves([curve], viewRotation(0.3, 0.4)).diagram, curves: [curve], trivial: false, genus: 1 };
}

type Verdict = 'knotted' | 'unknot' | 'silent' | 'open';
const VERDICT_INK: Record<Verdict, string> = { knotted: INK.positive, unknot: INK.knot, silent: INK.muted, open: INK.open };

interface Row {
  test: string;
  result: React.ReactNode;
  verdict: Verdict;
  verdictText: string;
  status: React.ReactNode;
  statusOpen: boolean;
  computed: boolean;
}

export function UnknotDetectors() {
  const [which, setWhich] = useState<Case>('goeritz');
  const [moves, setMoves] = useState(6);
  // The two 11-crossing knots live in the lazily loaded part of the table.
  const [tableReady, setTableReady] = useState(() => findKnot('11n_34') !== undefined);
  useEffect(() => {
    let live = true;
    knotsTo12().then(() => live && setTableReady(true));
    return () => {
      live = false;
    };
  }, []);
  const waiting = (which === 'kt' || which === 'conway') && !tableReady;
  const shown = waiting ? 'goeritz' : which;
  const built = useMemo(() => build(shown, moves), [shown, moves]);
  const d = built.diagram;
  const n = d.x.length;

  const results = useMemo(() => {
    const s = simplify(d);
    return { left: s.diagram.x.length, delta: alexanderPolynomial(d), sigma: signature(d), V: jones(d) };
  }, [d]);
  const jonesTrivial = results.V.low === 0 && results.V.c.length === 1 && results.V.c[0] === 1;
  const alexTrivial = results.delta.length === 1;

  const rows: Row[] = [
    {
      test: 'Simplify by Reidemeister moves',
      result: results.left === 0 ? `reaches 0 crossings` : `stuck at ${results.left} crossings`,
      verdict: results.left === 0 ? 'unknot' : 'silent',
      verdictText: results.left === 0 ? 'unknot, with a certificate' : 'says nothing',
      status: 'Every unknot diagram simplifies in polynomially many moves (Lackenby 2015), so a move sequence is a quick certificate; unknot recognition was shown to be in NP in 1999',
      statusOpen: false,
      computed: true,
    },
    {
      test: 'Alexander polynomial',
      result: `Δ(t) = ${formatAlexander(results.delta)}`,
      verdict: alexTrivial ? 'silent' : 'knotted',
      verdictText: alexTrivial ? 'Δ = 1, says nothing' : 'knotted',
      status: 'Does not detect the unknot: knotted knots can have Δ = 1',
      statusOpen: false,
      computed: true,
    },
    {
      test: 'Signature',
      result: `σ = ${results.sigma}`,
      verdict: results.sigma === 0 ? 'silent' : 'knotted',
      verdictText: results.sigma === 0 ? 'σ = 0, says nothing' : 'knotted',
      status: 'Does not detect the unknot: every amphicheiral knot has σ = 0',
      statusOpen: false,
      computed: true,
    },
    {
      test: 'Jones polynomial',
      result: `V(t) = ${format(results.V)}`,
      verdict: !jonesTrivial ? 'knotted' : n <= UNKNOT_TEST_LIMIT ? 'unknot' : 'open',
      verdictText: !jonesTrivial
        ? 'knotted'
        : n <= UNKNOT_TEST_LIMIT
          ? `V = 1 on ≤ ${UNKNOT_TEST_LIMIT} crossings: unknot`
          : `V = 1 on ${n} crossings: proof only if Jones detects the unknot`,
      status: `Open whether it detects the unknot; no counterexample with up to ${UNKNOT_TEST_LIMIT} crossings`,
      statusOpen: true,
      computed: true,
    },
    {
      test: 'Khovanov homology',
      result: 'not computed here',
      verdict: built.trivial ? 'unknot' : 'knotted',
      verdictText: built.trivial ? 'unknot' : 'knotted',
      status: 'Detects the unknot (Kronheimer and Mrowka, 2011)',
      statusOpen: false,
      computed: false,
    },
    {
      test: 'Knot Floer homology',
      result: `genus ${built.genus}`,
      verdict: built.genus === 0 ? 'unknot' : 'knotted',
      verdictText: built.genus === 0 ? 'genus 0: unknot' : `genus ${built.genus}: knotted`,
      status: 'Detects the genus (Ozsváth and Szabó, 2004), so detects the unknot',
      statusOpen: false,
      computed: false,
    },
  ];

  const computedKnotted = rows.filter((r) => r.computed && r.verdict === 'knotted').map((r) => r.test);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[2fr_3fr]">
        <div>
          <KnotViewer3D curves={built.curves} relaxSteps={Infinity} relax={which !== 'wd3' && which !== 'wd4'} draggable height={300} ariaLabel="The chosen knot diagram in 3D" />
          <div className="grid grid-cols-2 gap-3 p-3">
            <DemoStat value={n} label="Crossings in the diagram" tone="cyan" />
            <DemoStat value={built.trivial ? 'unknot' : 'knotted'} label="What it really is" tone={built.trivial ? 'cyan' : 'emerald'} />
          </div>
        </div>
        <div className="space-y-2 p-3">
          {rows.map((r) => (
            <div key={r.test} className="rounded-lg border border-border/60 p-2 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="font-semibold text-foreground">{r.test}</span>
                <span className="font-medium" style={{ color: r.computed ? VERDICT_INK[r.verdict] : INK.data }}>
                  {r.computed ? r.verdictText : `${r.verdictText} (by theorem)`}
                </span>
              </div>
              <div className="mt-0.5 break-words font-mono text-[11px] text-muted-foreground">{r.result}</div>
              <div className="mt-0.5 text-[11px]" style={{ color: r.statusOpen ? INK.open : INK.dim }}>
                {r.status}
              </div>
            </div>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Diagram" options={CASES} value={which} onValueChange={setWhich} />
        {which === 'tangled' && (
          <LabeledSlider
            label="Scrambling moves"
            value={moves}
            displayValue={`${moves} (${n} crossings)`}
            min={2}
            max={MAX_MOVES}
            onValueChange={setMoves}
          />
        )}
        <DemoCallout>
          {waiting ? (
            <>Loading the 11- and 12-crossing knots from the table…</>
          ) : built.trivial ? (
            results.left > 0 && jonesTrivial && n <= UNKNOT_TEST_LIMIT ? (
              <>
                Greedy simplification gets stuck at {results.left} crossings, so it proves nothing here, but the Jones polynomial is 1 on a diagram of {n} crossings,
                and Tuzun and Sikora checked that no knotted knot of up to {UNKNOT_TEST_LIMIT} crossings has V = 1. So this is the unknot.
              </>
            ) : jonesTrivial && n > UNKNOT_TEST_LIMIT ? (
              <>
                This diagram has {n} crossings, more than the {UNKNOT_TEST_LIMIT} that has been checked, so V = 1 alone would not prove it unknotted: that is
                exactly the open question. Here simplification {results.left === 0 ? 'finds the certificate anyway' : 'gets stuck too'}.
              </>
            ) : (
              <>Simplification reaches a diagram with no crossings, a certificate anyone can check, and every computed invariant is consistent with the unknot.</>
            )
          ) : alexTrivial ? (
            <>
              This knot has Alexander polynomial 1 and signature {results.sigma}, so {results.sigma === 0 ? 'both' : 'the Alexander polynomial'} say{results.sigma === 0 ? '' : 's'}{' '}
              nothing, but the Jones polynomial is not 1, so it is knotted. {which === 'wd3' || which === 'wd4' ? 'Every untwisted Whitehead double has Δ = 1.' : null}
              {which === 'kt' || which === 'conway' ? (
                <>
                  {' '}
                  The same holds for its mutant partner, <Knot name={which === 'kt' ? '11n_34' : '11n_42'} />.
                </>
              ) : null}
            </>
          ) : (
            <>Knotted, and detected by {computedKnotted.join(', ').toLowerCase()}.</>
          )}
        </DemoCallout>
        <DemoNote>
          Simplification, Δ, σ and V are computed live from the diagram; simplification is greedy and never adds crossings, so it can get stuck on an unknot. The
          tangled unknot is capped at {MAX_MOVES} scrambling moves. Khovanov and knot Floer homology are not computed: their rows state what the theorems give, and the
          genus of the table knots is from KnotInfo (Livingston and Moore). Whitehead doubles have genus 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
