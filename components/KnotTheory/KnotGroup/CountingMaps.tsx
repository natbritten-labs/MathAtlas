'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { GROUPS, type FiniteGroup, cycleNotation } from '@/lib/knots/group';
import { type HomCount, countHomomorphisms } from '@/lib/knots/representations';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { KnotPicker } from '../shared/KnotPicker';
import { Knot } from '../shared/Knot';
import { Gen } from './WirtingerReader';

/**
 * Two knots side by side, and the number of ways to send each knot group into S₃, A₄, S₄, A₅ and S₅,
 * counted live from the Wirtinger presentations. Equal groups give equal counts, so one differing
 * count proves the knots different. The search has a step budget the reader can lower; a count cut
 * short is shown as a lower bound and never used as proof.
 */

const BUDGETS = [300, 20_000, 2_000_000] as const;
type Budget = (typeof BUDGETS)[number];

/** S₃ written with a real subscript. */
export function GroupName({ G }: { G: FiniteGroup }) {
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const letter = G.name[0];
  const n = [...G.name.slice(1)].map((c) => SUB.indexOf(c)).join('');
  return (
    <span>
      {letter}
      <sub>{n}</sub>
    </span>
  );
}

const PAIRS: { a: string; b: string; label: React.ReactNode; note: string }[] = [
  { a: '5_1', b: '10_132', label: <><Knot name="5_1" /> and <Knot name="10_132" /></>, note: 'same Alexander and Jones polynomials' },
  { a: '8_16', b: '10_156', label: <><Knot name="8_16" /> and <Knot name="10_156" /></>, note: 'same HOMFLY-PT polynomial' },
  { a: '10_25', b: '10_56', label: <><Knot name="10_25" /> and <Knot name="10_56" /></>, note: 'same Alexander and Jones polynomials' },
  { a: '5_2', b: '8_7', label: <><Knot name="5_2" /> and <Knot name="8_7" /></>, note: 'same counts' },
];

function Count({ c }: { c: HomCount }) {
  return (
    <span className={c.complete ? undefined : 'text-violet-300'}>
      {c.complete ? '' : '≥ '}
      {c.homomorphisms}
      <span className="text-muted-foreground"> ({c.complete ? '' : '≥ '}{c.onto} onto)</span>
    </span>
  );
}

export function CountingMaps() {
  const [a, setA] = useState('8_16');
  const [b, setB] = useState('10_156');
  const [budget, setBudget] = useState<Budget>(2_000_000);
  const da = useMemo(() => diagramOf(findKnot(a)!), [a]);
  const db = useMemo(() => diagramOf(findKnot(b)!), [b]);
  const ca = useMemo(() => GROUPS.map((G) => countHomomorphisms(da, G, budget)), [da, budget]);
  const cb = useMemo(() => GROUPS.map((G) => countHomomorphisms(db, G, budget)), [db, budget]);

  const rows = GROUPS.map((G, i) => {
    const x = ca[i], y = cb[i];
    const known = x.complete && y.complete;
    const differ = known && (x.homomorphisms !== y.homomorphisms || x.onto !== y.onto);
    // A lower bound above a complete count also proves a difference.
    const boundDiffer = !known && ((x.complete && y.homomorphisms > x.homomorphisms) || (y.complete && x.homomorphisms > y.homomorphisms));
    return { G, x, y, known, differ: differ || boundDiffer };
  });
  const first = rows.find((r) => r.differ);
  const incomplete = rows.some((r) => !r.known);
  const same = a === b;
  const pairNote = PAIRS.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a))?.note;
  // One onto map for the first knot, into the smallest group that has one.
  const ontoRow = rows.find((r) => r.x.example);
  const wa = ontoRow?.x.example ?? null;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-cyan-300">
            First knot: <Knot name={a} />
          </div>
          <KnotPicker value={a} onChange={setA} />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-semibold text-amber-300">
            Second knot: <Knot name={b} />
          </div>
          <KnotPicker value={b} onChange={setB} />
        </div>
      </div>
      <div className="overflow-x-auto px-4">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-1 pr-3 font-normal">Group (order)</th>
              <th className="py-1 pr-3 font-normal text-cyan-300">
                Maps from <Knot name={a} />
              </th>
              <th className="py-1 pr-3 font-normal text-amber-300">
                Maps from <Knot name={b} />
              </th>
              <th className="py-1 font-normal" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.G.name} className="border-t border-border/50">
                <td className="py-1.5 pr-3">
                  <GroupName G={r.G} /> <span className="text-xs text-muted-foreground">({r.G.elements.length})</span>
                </td>
                <td className="py-1.5 pr-3 font-mono">
                  <Count c={r.x} />
                </td>
                <td className="py-1.5 pr-3 font-mono">
                  <Count c={r.y} />
                </td>
                <td className={`py-1.5 text-xs ${r.differ ? 'text-emerald-400' : r.known ? 'text-muted-foreground' : 'text-violet-300'}`}>
                  {r.differ ? 'differ' : r.known ? 'equal' : 'cut short'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Try:</span>
          {PAIRS.map((p) => (
            <button
              key={p.a + p.b}
              type="button"
              onClick={() => {
                setA(p.a);
                setB(p.b);
              }}
              aria-pressed={(a === p.a && b === p.b) || (a === p.b && b === p.a)}
              className="h-7 rounded border px-2 text-xs hover:bg-accent aria-pressed:border-primary aria-pressed:bg-primary/20"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Search budget, in steps per group:</span>
          <OptionGroup
            aria-label="Search budget"
            options={BUDGETS.map((v) => ({ value: v, label: v.toLocaleString('en-GB') }))}
            value={budget}
            onValueChange={setBudget}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={ca.reduce((s, c) => s + c.work, 0).toLocaleString('en-GB')} label="Search steps, first knot" />
          <DemoStat value={cb.reduce((s, c) => s + c.work, 0).toLocaleString('en-GB')} label="Search steps, second knot" />
          <DemoStat value={first ? 'different' : incomplete ? 'not settled' : 'no verdict'} label="Verdict from the counts" tone={first ? 'emerald' : incomplete ? 'violet' : undefined} />
        </div>
        <DemoCallout>
          {same ? (
            <>Both sides show the same knot; pick a different second knot.</>
          ) : first ? (
            <>
              The counts into <GroupName G={first.G} /> differ, so the two knot groups are not isomorphic and <Knot name={a} /> and <Knot name={b} /> are different
              knots{pairNote && pairNote !== 'same counts' ? `, even though they have the ${pairNote}` : ''}.
              {!first.known ? ' One count was cut short, but even its lower bound is bigger than the other, complete, count.' : ''}
            </>
          ) : incomplete ? (
            <>
              Some searches ran out of budget, and a cut-short count is only a lower bound, so it proves nothing. Raise the budget to finish them; at 2,000,000
              steps every knot here finishes.
            </>
          ) : (
            <>
              Every count agrees, so these five groups cannot tell <Knot name={a} /> from <Knot name={b} />. That is not a proof they are the same knot: other
              invariants still might{findKnot(a)!.alexander.join() !== findKnot(b)!.alexander.join() ? ', and here the Alexander polynomial does' : ''}.
            </>
          )}
        </DemoCallout>
        {wa && ontoRow && (
          <p className="text-xs text-muted-foreground">
            One map from <Knot name={a} /> onto <GroupName G={ontoRow.G} />:{' '}
            {wa.slice(0, 6).map((g, i) => (
              <React.Fragment key={i}>
                {i ? ', ' : ''}
                <Gen arc={i} /> ↦ <span className="font-mono">{cycleNotation(ontoRow.G.elements[g])}</span>
              </React.Fragment>
            ))}
            {wa.length > 6 ? ', …' : ''}. Every arc goes to a permutation, and every crossing&rsquo;s relation holds.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Counted live from KnotInfo&rsquo;s PD codes: each count includes the |G| maps that send every arc to the same element. Data: KnotInfo (Livingston and
          Moore).
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
