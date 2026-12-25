'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { cn } from '@/lib/utils';
import { resolve, summary, type Stage } from '@/lib/algebraic-geometry/blowup';
import { recentre } from '@/lib/algebraic-geometry/intersect';
import { coefficient, degree, text, type Poly } from '@/lib/algebraic-geometry/poly';
import { q, qnum, qtext, qzero, type Q } from '@/lib/algebraic-geometry/rational';
import { DemoCallout, Examples, INK, Key, Legend, PolyInput, plural, usePoly, words } from '../shared/kit';
import { inkCurve, mark, Plane, throughLine } from '../shared/Plane';
import { hasRepeats, REPEATED, useCurve } from '../shared/curves';

const LIST = [
  { name: 'Clover', value: '(x^2 + y^2)^3 - 4x^2*y^2' },
  { name: 'Two cusps’ worth', value: '(y^2 - x^3)^2 - 4x^5*y - x^7' },
  { name: 'Four that touch', value: '(y - x^2)*(y - 2x^2)*(y + x^2)*(y + 2x^2)' },
  { name: 'Beak', value: 'y^3 - x^4' },
  { name: 'Long contact', value: 'y^2 - x^8' },
  { name: 'Heart', value: '(x^2 + y^2 - 1)^3 - x^2*y^3' },
];
interface Row {
  stage: Stage;
  depth: number;
}
const flatten = (s: Stage, depth = 0): Row[] => [{ stage: s, depth }, ...s.children.flatMap((c) => flatten(c, depth + 1))];

/** A nearby fraction where the curve really passes, or null. */
function exactly(f: Poly, x: number, y: number): [Q, Q] | null {
  for (let d = 1; d <= 24; d++) {
    const [a, b] = [q(Math.round(x * d), d), q(Math.round(y * d), d)];
    if (Math.hypot(qnum(a) - x, qnum(b) - y) < 1e-6 && qzero(coefficient(recentre(f, a, b), [0, 0]))) return [a, b];
  }
  return null;
}

export function SingularityBench() {
  const state = usePoly(LIST[0].value, 'xy', { maxDegree: 8, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : null) });
  const whole = useCurve(state.poly);
  const f = whole.c?.reduced ?? state.poly;
  const places = useMemo(() => (whole.c?.singular ?? []).map((s) => exactly(f, s.x, s.y)).filter((p) => !!p).slice(0, 6), [whole.c, f]);
  const hidden = (whole.c?.singular.length ?? 0) - places.length;
  const [place, setPlace] = useState(0);
  const [row, setRow] = useState(0);
  const p = places[Math.min(place, places.length - 1)] ?? null;
  const tree = useMemo(() => (p ? resolve(recentre(f, p[0], p[1])) : null), [f, p]);
  const rows = useMemo(() => (tree ? flatten(tree).slice(0, 24) : []), [tree]);
  const total = useMemo(() => (tree ? summary(tree) : null), [tree]);
  const at = Math.min(row, Math.max(0, rows.length - 1));
  const shown = rows[at]?.stage ?? null;
  const near = useCurve(shown?.curve ?? f);
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0, span: 1.5 }}
        label={shown ? `The curve near the point after ${words(rows[at].depth, 'blow-up')}` : 'The curve'}
        className="aspect-square sm:aspect-[8/5]"
        deps={[near.c, shown]}
        draw={(ctx, fr) => {
          if (shown?.chart === 'x') throughLine(ctx, fr, [0, 0], [0, 1], INK.other, 3);
          if (shown?.chart === 'y') throughLine(ctx, fr, [0, 0], [1, 0], INK.other, 3);
          inkCurve(ctx, fr, near.c, INK.curve);
          if (shown) mark(ctx, fr.x(0), fr.y(0), shown.multiplicity > 1 ? 'ring' : 'disc', shown.multiplicity > 1 ? INK.singular : INK.found, 8);
        }}
      />
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples items={LIST} onPick={(v) => { state.setText(v); setPlace(0); setRow(0); }} />
        {places.length > 1 && (
          <OptionGroup aria-label="Singular point" options={places.map((v, i) => ({ value: i, label: `(${qtext(v[0])}, ${qtext(v[1])})` }))} value={Math.min(place, places.length - 1)} onValueChange={(v) => { setPlace(v); setRow(0); }} />
        )}
        {rows.length > 0 && (
          <ol className="space-y-1.5" aria-label="Steps">
            {rows.map((r, i) => (
              <li key={i} style={{ paddingLeft: Math.min(r.depth, 6) * 14 }}>
                <button
                  type="button"
                  aria-pressed={i === at}
                  onClick={() => setRow(i)}
                  className={cn('flex w-full items-baseline gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs hover:border-primary/50', i === at && 'border-primary bg-primary/10')}
                >
                  <span className="shrink-0 font-bold tabular-nums text-module">×{r.stage.multiplicity}</span>
                  <span className="min-w-0 truncate font-mono"><MathText>{`${text(r.stage.curve, 'xy', { max: 10 })} = 0`}</MathText></span>
                  <span className="ml-auto shrink-0 text-muted-foreground">{r.stage.multiplicity === 1 ? 'smooth' : r.stage.children.length ? 'blow up' : 'comes apart next'}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        {total && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={total.blowups} label="blow-ups needed" />
            <DemoStat value={total.exact ? total.branches : '—'} label="branches, complex ones included" />
            <DemoStat value={total.exact ? total.delta : `${total.delta} or more`} label="cost to the genus: the sum of m(m − 1)/2" />
            <DemoStat value={total.exact ? 2 * total.delta - total.branches + 1 : '—'} label="Milnor number" />
          </div>
        )}
        <Legend>
          <Key colour={INK.curve}>the curve at this step</Key>
          {shown?.chart && <Key colour={INK.other}>the line put in by the last blow-up</Key>}
          <Key colour={INK.singular} dot>still singular (ring)</Key>
        </Legend>
        <DemoCallout>
          {!whole.c ? (
            <p>{whole.message}</p>
          ) : !tree || !total ? (
            <p>
              <strong>{hidden > 0 ? 'Only awkward points.' : 'Nothing to repair.'}</strong>{' '}
              {hidden > 0 ? 'The singular points of this curve have coordinates that are not simple fractions, and the bench works with exact fractions only.' : 'This curve has no real singular point. It may still have complex ones, which this bench does not follow.'}
            </p>
          ) : (
            <>
              <p>
                <strong>{total.blowups === 1 ? 'One blow-up is enough.' : `${plural(total.blowups, 'blow-up')} in all.`}</strong> The point at the start is counted {shown === tree ? 'here' : 'there'} as {tree.multiplicity} branches meeting. At each step the lowest-degree terms are taken, and their factors are the directions to follow. A direction that appears once is smooth at once; a repeated one
                becomes a new row.
              </p>
              {!total.exact && <p className="mt-2">Some directions here are repeated and are not fractions, so they were not followed. The cost shown is a lower bound.</p>}
              {hidden > 0 && <p className="mt-2">The curve also has {words(hidden, 'singular point')} whose coordinates are not simple fractions.</p>}
            </>
          )}
          {hasRepeats(state.poly, whole.c) && <p className="mt-2">{REPEATED}</p>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
