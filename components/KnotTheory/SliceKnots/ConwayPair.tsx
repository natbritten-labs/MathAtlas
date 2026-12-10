'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { alexanderPolynomial, formatAlexander } from '@/lib/knots/alexander';
import { jones } from '@/lib/knots/bracket';
import { diagramCurves } from '@/lib/knots/curves';
import { A5, S5 } from '@/lib/knots/group';
import { countHomomorphisms } from '@/lib/knots/representations';
import { equals } from '@/lib/knots/poly';
import { findRibbonMovie } from '@/lib/knots/ribbon';
import { signature } from '@/lib/knots/signature';
import { type KnotRecord, diagramOf, knotsTo12 } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { STRAND_HEX } from '../shared/palette';
import { Knot } from '../shared/Knot';
import { formatJones, minus } from '../shared/format';

/**
 * The Conway knot 11n34 and the Kinoshita–Terasaka knot 11n42 are mutants: one is the other with a
 * tangle cut out and turned over. Run the tests one by one: almost everything agrees, the band search
 * finds a ribbon disc for one of them, and KnotInfo's genus and four-genus finally differ.
 */

const CONWAY = '11n_34';
const KT = '11n_42';

interface Row {
  label: React.ReactNode;
  conway: React.ReactNode;
  kt: React.ReactNode;
  same: boolean;
  source: 'live' | 'KnotInfo';
  note: React.ReactNode;
  /** Replaces yes/no when the row is evidence rather than an invariant. */
  verdict?: string;
}

export function ConwayPair() {
  const [pair, setPair] = useState<{ conway: KnotRecord; kt: KnotRecord } | null>(null);
  const [shown, setShown] = useState(1);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => {
      if (live) setPair({ conway: t.find((k) => k.name === CONWAY)!, kt: t.find((k) => k.name === KT)! });
    });
    return () => {
      live = false;
    };
  }, []);

  const data = useMemo(() => {
    if (!pair) return null;
    const dc = diagramOf(pair.conway);
    const dk = diagramOf(pair.kt);
    const ac = alexanderPolynomial(dc), ak = alexanderPolynomial(dk);
    const jc = jones(dc), jk = jones(dk);
    const sc = signature(dc), sk = signature(dk);
    const a5c = countHomomorphisms(dc, A5), a5k = countHomomorphisms(dk, A5);
    const s5c = countHomomorphisms(dc, S5), s5k = countHomomorphisms(dk, S5);
    const rc = findRibbonMovie(dc), rk = findRibbonMovie(dk);
    const rows: Row[] = [
      {
        label: 'Alexander polynomial',
        conway: formatAlexander(ac),
        kt: formatAlexander(ak),
        same: ac.length === ak.length && ac.every((c, i) => c === ak[i]),
        source: 'live',
        note: <>Both are 1, the value of the unknot. Mutants always share their Alexander polynomial, and these two share it with the unknot.</>,
      },
      {
        label: 'Jones polynomial',
        conway: formatJones(jc),
        kt: formatJones(jk),
        same: equals(jc, jk),
        source: 'live',
        note: <>The same polynomial for both. Mutation never changes the Jones polynomial, or HOMFLY-PT.</>,
      },
      {
        label: 'Signature',
        conway: minus(sc),
        kt: minus(sk),
        same: sc === sk,
        source: 'live',
        note: <>Both 0, so the signature cannot rule out a disc for either knot. Their determinants are both 1, a perfect square, so Fox and Milnor’s test passes too.</>,
      },
      {
        label: (
          <>
            Maps to A<sub>5</sub> and S<sub>5</sub>
          </>
        ),
        conway: `${a5c.homomorphisms}, ${s5c.homomorphisms}`,
        kt: `${a5k.homomorphisms}, ${s5k.homomorphisms}`,
        same: a5c.homomorphisms === a5k.homomorphisms && s5c.homomorphisms === s5k.homomorphisms,
        source: 'live',
        note: <>Counting homomorphisms from each knot group into two groups of permutations of five things gives the same numbers.</>,
      },
      {
        label: 'τ and s',
        conway: `${minus(pair.conway.tau)}, ${minus(pair.conway.rasmussen)}`,
        kt: `${minus(pair.kt.tau)}, ${minus(pair.kt.rasmussen)}`,
        same: pair.conway.tau === pair.kt.tau && pair.conway.rasmussen === pair.kt.rasmussen,
        source: 'KnotInfo',
        note: <>The four-dimensional invariants from Floer and Khovanov homology are 0 for both, as they must be for a slice knot. They cannot see a difference.</>,
      },
      {
        label: 'One-band ribbon disc on this diagram',
        conway: rc ? 'found' : 'none found',
        kt: rk ? 'found' : 'none found',
        same: !!rc === !!rk,
        verdict: rk && !rc ? 'one proved slice' : undefined,
        source: 'live',
        note: (
          <>
            One band across a region of the Kinoshita–Terasaka knot’s diagram splits it into two unlinked circles, so it bounds a ribbon disc: it is slice. Drag
            the slider to play its film. For the Conway knot no band works, which proves nothing by itself.
          </>
        ),
      },
      {
        label: 'Genus',
        conway: pair.conway.genus,
        kt: pair.kt.genus,
        same: pair.conway.genus === pair.kt.genus,
        source: 'KnotInfo',
        note: <>The Seifert genus finally tells them apart: 3 for the Conway knot and 2 for the other, as David Gabai proved using foliations. So they are different knots.</>,
      },
      {
        label: 'Four-genus',
        conway: String(pair.conway.fourGenus),
        kt: String(pair.kt.fourGenus),
        same: pair.conway.fourGenus === pair.kt.fourGenus,
        source: 'KnotInfo',
        note: (
          <>
            The Kinoshita–Terasaka knot is slice; the Conway knot is not. That last entry was unknown until 2020, when Lisa Piccirillo proved it in the Annals of
            Mathematics.
          </>
        ),
      },
    ];
    return { rows, dc, dk, film: rk?.frames ?? null };
  }, [pair]);

  const conwayCurves = useMemo(() => (data ? diagramCurves(data.dc) : null), [data]);
  const ribbonShown = data && shown >= 6 && data.film;
  const ktCurves = useMemo(() => {
    if (!data) return null;
    if (ribbonShown && data.film) return diagramCurves(data.film[Math.min(frame, data.film.length - 1)].diagram);
    return diagramCurves(data.dk);
  }, [data, ribbonShown, frame]);

  if (!data || !conwayCurves || !ktCurves) return <div className="p-6 text-sm text-muted-foreground">Loading the 11-crossing knots…</div>;
  const rows = data.rows.slice(0, shown);
  const last = rows[rows.length - 1];

  return (
    <DemoFrame>
      <div className="grid gap-0 sm:grid-cols-2">
        <div>
          <KnotViewer3D curves={conwayCurves} relax draggable height={260} ariaLabel="The Conway knot 11n34 in 3D" />
          <div className="py-1 text-center text-xs text-muted-foreground">
            Conway knot <Knot name={CONWAY} />
          </div>
        </div>
        <div>
          <KnotViewer3D curves={ktCurves} relax draggable height={260} colours={[STRAND_HEX[1], STRAND_HEX[2]]} ariaLabel="The Kinoshita–Terasaka knot 11n42 in 3D" />
          <div className="py-1 text-center text-xs text-muted-foreground">
            Kinoshita–Terasaka knot <Knot name={KT} />
            {ribbonShown && frame > 0 ? `, film frame ${frame + 1}` : ''}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto px-4 pb-2">
        <table className="w-full text-left text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-2 font-normal">Test</th>
              <th className="py-1 pr-2 font-normal">
                <Knot name={CONWAY} />
              </th>
              <th className="py-1 pr-2 font-normal">
                <Knot name={KT} />
              </th>
              <th className="py-1 font-normal">Differ?</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-border align-top">
                <td className="py-1 pr-2">
                  {r.label}
                  {r.source === 'KnotInfo' && <span className="ml-1 text-orange-400">(KnotInfo)</span>}
                </td>
                <td className="py-1 pr-2 font-mono">{r.conway}</td>
                <td className="py-1 pr-2 font-mono">{r.kt}</td>
                <td className={`py-1 font-semibold ${r.same ? 'text-muted-foreground' : 'text-emerald-400'}`}>{r.verdict ?? (r.same ? 'no' : 'yes')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setShown((s) => Math.min(s + 1, data.rows.length))} disabled={shown >= data.rows.length}>
            Next test
          </ActionButton>
          <ActionButton onClick={() => (setShown(1), setFrame(0))} disabled={shown === 1}>
            Start again
          </ActionButton>
        </div>
        {ribbonShown && data.film && (
          <LabeledSlider
            label="Ribbon film of the Kinoshita–Terasaka knot"
            value={frame}
            min={0}
            max={data.film.length - 1}
            onValueChange={setFrame}
            displayValue={`${frame + 1} / ${data.film.length}`}
          />
        )}
        <DemoCallout>{last.note}</DemoCallout>
        <DemoNote>
          Rows marked live are computed here from the knots’ KnotInfo diagrams; the others are KnotInfo’s values (Livingston and Moore).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
