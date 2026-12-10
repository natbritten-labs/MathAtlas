'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { GROUPS } from '@/lib/knots/group';
import { countHomomorphisms } from '@/lib/knots/representations';
import { diagramOf, knotsTo10 } from '@/lib/knots/table';
import { Knot } from '../shared/Knot';
import { GroupName } from './CountingMaps';

/**
 * Sorting the whole table to 10 crossings by invariants. The counts of maps into the five groups are
 * computed live for all 249 knots (in small batches, so the page stays responsive); the determinant,
 * Alexander and Jones polynomials come from KnotInfo. Switch invariants on and off to see how many
 * classes of knots they make, and which knots they still cannot tell apart.
 */

type Key = 'det' | 'alexander' | 'jones' | `g${number}`;

const KNOTS = knotsTo10().filter((k) => k.crossings > 0);

/** The Jones polynomial as a key that is the same for a knot and its mirror image (t ↦ 1/t). */
function jonesKey({ low, c }: { low: number; c: readonly number[] }): string {
  const own = `${low}:${c.join(',')}`;
  const mirror = `${-(low + c.length - 1)}:${[...c].reverse().join(',')}`;
  return own < mirror ? own : mirror;
}
const BATCH = 12;

export function GroupSieve() {
  const [counts, setCounts] = useState<number[][]>([]);
  const [on, setOn] = useState<Record<string, boolean>>({ det: false, alexander: true, jones: true, g0: false, g1: false, g2: false, g3: false, g4: false });

  useEffect(() => {
    let live = true;
    let i = 0;
    const acc: number[][] = [];
    const step = () => {
      if (!live) return;
      for (let k = 0; k < BATCH && i < KNOTS.length; k++, i++) {
        const d = diagramOf(KNOTS[i]);
        acc.push(GROUPS.map((G) => countHomomorphisms(d, G).homomorphisms));
      }
      setCounts(acc.slice());
      if (i < KNOTS.length) setTimeout(step, 0);
    };
    const t = setTimeout(step, 50);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, []);
  const ready = counts.length === KNOTS.length;

  const keyFns: { id: Key; label: React.ReactNode; f: (i: number) => string }[] = [
    { id: 'det', label: 'Determinant', f: (i) => String(KNOTS[i].determinant) },
    { id: 'alexander', label: 'Alexander Δ', f: (i) => KNOTS[i].alexander.join(',') },
    { id: 'jones', label: 'Jones V', f: (i) => jonesKey(KNOTS[i].jones) },
    ...GROUPS.map((G, g) => ({
      id: `g${g}` as Key,
      label: (
        <>
          Maps to <GroupName G={G} />
        </>
      ),
      f: (i: number) => String(counts[i]?.[g] ?? '?'),
    })),
  ];

  const usesGroups = GROUPS.some((_, g) => on[`g${g}`]);
  const classes = useMemo(() => {
    const active = keyFns.filter((k) => on[k.id]);
    const m = new Map<string, number[]>();
    KNOTS.forEach((_, i) => {
      const key = active.map((k) => k.f(i)).join('|');
      m.set(key, [...(m.get(key) ?? []), i]);
    });
    return [...m.values()].sort((a, b) => b.length - a.length);
  }, [on, counts]); // eslint-disable-line react-hooks/exhaustive-deps

  const pending = usesGroups && !ready;
  const alone = classes.filter((c) => c.length === 1).length;
  const shared = classes.filter((c) => c.length > 1);
  const noneOn = !Object.values(on).some(Boolean);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Invariants to sort by">
          {keyFns.map((k) => (
            <ToggleButton key={k.id} pressed={!!on[k.id]} onPressedChange={(v) => setOn((o) => ({ ...o, [k.id]: v }))}>
              {k.label}
            </ToggleButton>
          ))}
        </div>
        <div className="h-3 w-full overflow-hidden rounded bg-muted/40" aria-hidden>
          <div className="h-full bg-emerald-400/80 transition-all" style={{ width: `${(100 * alone) / KNOTS.length}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={KNOTS.length} label="Knots in the table to 10 crossings" />
          <DemoStat value={pending ? '…' : classes.length} label="Classes the chosen invariants make" tone="cyan" />
          <DemoStat value={pending ? '…' : alone} label="Knots told apart from every other" tone="emerald" />
          <DemoStat value={ready ? 'done' : `${counts.length} of ${KNOTS.length}`} label="Knots with their maps counted" />
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            {noneOn ? 'Switch on an invariant.' : shared.length ? `Knots the chosen invariants cannot tell apart (largest groups first${shared.length > 10 ? `, 10 of ${shared.length}` : ''}):` : 'Every knot is told apart from every other.'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {!noneOn &&
              !pending &&
              shared.slice(0, 10).map((c) => (
                <span key={c[0]} className="rounded border border-border/70 px-2 py-0.5 text-xs">
                  {c.slice(0, 8).map((i, j) => (
                    <React.Fragment key={i}>
                      {j ? ', ' : ''}
                      <Knot name={KNOTS[i].name} />
                    </React.Fragment>
                  ))}
                  {c.length > 8 ? ` and ${c.length - 8} more` : ''}
                </span>
              ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <DemoCallout>
          {pending ? (
            <>Counting maps for every knot in the table: {counts.length} of {KNOTS.length} done.</>
          ) : noneOn ? (
            <>With nothing to sort by, all {KNOTS.length} knots sit in one class.</>
          ) : shared.length === 0 ? (
            <>
              All {KNOTS.length} knots are told apart. {usesGroups && (on.alexander || on.jones) ? 'The polynomials and the counts of maps see different things, and together they leave no pair unseparated in this table.' : ''}
            </>
          ) : usesGroups && !on.alexander && !on.jones && !on.det ? (
            <>
              The counts alone make {classes.length} classes. Maps into small groups only see part of the knot group: knots whose groups map into these five groups
              the same way stay together. Add a polynomial and see how the two kinds of invariant work together.
            </>
          ) : (
            <>
              The chosen invariants make {classes.length} classes, and {KNOTS.length - alone} knots still share all of them with another knot.{' '}
              {on.alexander && on.jones && !usesGroups ? 'Switch on the counts of maps into the groups and see which pairs they split.' : ''}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Maps counted live from KnotInfo&rsquo;s PD codes; determinants and polynomials from KnotInfo (Livingston and Moore). A knot and its mirror image count as one
          knot here, as in the table.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
