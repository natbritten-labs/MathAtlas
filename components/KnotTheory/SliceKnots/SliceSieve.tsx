'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { type KnotRecord, diagramOf, knotsTo10, knotsTo12, prettyName } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';
import { Knot } from '../shared/Knot';
import { minus } from '../shared/format';

/**
 * A sieve for slice knots. Each obstruction is a quick test that, when it fails, proves a knot bounds
 * no disc in four dimensions: signature ≠ 0, determinant not a perfect square (Fox–Milnor), τ ≠ 0,
 * s ≠ 0. Pour the table through and see what is left: the slice knots, and the non-slice knots that
 * slip through every test.
 */

type Test = 'signature' | 'determinant' | 'tau' | 's';

const TESTS: { id: Test; label: string; fails: (k: KnotRecord) => boolean; colour: string }[] = [
  { id: 'signature', label: 'Signature σ ≠ 0', fails: (k) => k.signature !== 0, colour: '#34d399' },
  { id: 'determinant', label: 'Determinant not a square', fails: (k) => !Number.isInteger(Math.sqrt(k.determinant)), colour: '#38bdf8' },
  { id: 'tau', label: 'τ ≠ 0', fails: (k) => k.tau !== 0, colour: '#facc15' },
  { id: 's', label: 's ≠ 0', fails: (k) => k.rasmussen !== 0, colour: '#f472b6' },
];

const isSlice = (k: KnotRecord) => k.fourGenus === 0;

export function SliceSieve() {
  const [table, setTable] = useState<KnotRecord[]>(() => knotsTo10());
  const [maxN, setMaxN] = useState(10);
  const [on, setOn] = useState<Record<Test, boolean>>({ signature: true, determinant: true, tau: false, s: false });
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t));
    return () => {
      live = false;
    };
  }, []);
  const loaded12 = table.length > 300;

  const knots = useMemo(() => table.filter((k) => k.crossings >= 3 && k.crossings <= maxN), [table, maxN]);

  const sieve = useMemo(() => {
    let left = knots;
    const stages: { id: Test; label: string; colour: string; caught: number }[] = [];
    for (const t of TESTS) {
      if (!on[t.id]) continue;
      const caught = left.filter(t.fails);
      stages.push({ id: t.id, label: t.label, colour: t.colour, caught: caught.length });
      left = left.filter((k) => !t.fails(k));
    }
    const slice = left.filter(isSlice);
    const slipped = left.filter((k) => !isSlice(k));
    return { stages, slice, slipped };
  }, [knots, on]);

  // A test must never catch a slice knot; check it on the data shown.
  const contradictions = useMemo(() => knots.filter((k) => isSlice(k) && TESTS.some((t) => t.fails(k))).length, [knots]);

  const pickedKnot = picked ? table.find((k) => k.name === picked) ?? null : null;
  const curves = useMemo(() => (pickedKnot ? diagramCurves(diagramOf(pickedKnot)) : null), [pickedKnot]);
  const total = knots.length;
  const pct = (n: number) => `${total ? (100 * n) / total : 0}%`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-40 shrink-0 sm:w-48">All prime knots, 3 to {maxN} crossings</span>
          <div className="h-5 flex-1 rounded" style={{ background: INK.knot, opacity: 0.8 }} />
          <span className="w-12 shrink-0 text-right font-mono">{total}</span>
        </div>
        {sieve.stages.map((s) => (
          <div key={s.id} className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-40 shrink-0 sm:w-48">Caught by: {s.label}</span>
            <div className="h-5 flex-1">
              <div className="h-full rounded" style={{ width: pct(s.caught), background: s.colour, opacity: 0.85, minWidth: s.caught ? 2 : 0 }} />
            </div>
            <span className="w-12 shrink-0 text-right font-mono">{s.caught}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-40 shrink-0 sm:w-48">Slice (KnotInfo four-genus 0)</span>
          <div className="h-5 flex-1">
            <div className="h-full rounded" style={{ width: pct(sieve.slice.length), background: INK.data, opacity: 0.85, minWidth: 2 }} />
          </div>
          <span className="w-12 shrink-0 text-right font-mono">{sieve.slice.length}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-40 shrink-0 sm:w-48">Not slice, but slipped through</span>
          <div className="h-5 flex-1">
            <div className="h-full rounded" style={{ width: pct(sieve.slipped.length), background: INK.open, opacity: 0.85, minWidth: sieve.slipped.length ? 2 : 0 }} />
          </div>
          <span className="w-12 shrink-0 text-right font-mono">{sieve.slipped.length}</span>
        </div>
      </div>
      {sieve.slipped.length > 0 && (
        <div className="px-4 pb-2">
          <div className="mb-1 text-xs text-muted-foreground">Slipped through (click one to see it):</div>
          <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
            {sieve.slipped.slice(0, 80).map((k) => (
              <button
                key={k.name}
                type="button"
                onClick={() => setPicked(k.name)}
                aria-pressed={picked === k.name}
                className="rounded border border-border px-1.5 py-0.5 text-xs hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/20"
              >
                <Knot name={k.name} />
              </button>
            ))}
            {sieve.slipped.length > 80 && <span className="text-xs text-muted-foreground">and {sieve.slipped.length - 80} more</span>}
          </div>
        </div>
      )}
      {pickedKnot && curves && (
        <div className="grid gap-0 md:grid-cols-[1fr_auto]">
          <KnotViewer3D curves={curves} relax draggable height={260} ariaLabel={`The knot ${prettyName(pickedKnot.name)} in 3D`} />
          <div className="grid grid-cols-3 gap-3 p-4 md:grid-cols-1">
            <DemoStat value={minus(pickedKnot.signature)} label="Signature" />
            <DemoStat value={pickedKnot.determinant} label="Determinant" />
            <DemoStat value={`${minus(pickedKnot.tau)}, ${minus(pickedKnot.rasmussen)}`} label="τ, s" />
            <DemoStat value={String(pickedKnot.fourGenus)} label="Four-genus (KnotInfo)" tone="orange" />
            <DemoStat value={pickedKnot.genus} label="Genus (KnotInfo)" tone="orange" />
          </div>
        </div>
      )}
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Tests, in order</span>
          {TESTS.map((t) => (
            <ToggleButton key={t.id} pressed={on[t.id]} onPressedChange={(v) => setOn((o) => ({ ...o, [t.id]: v }))}>
              {t.label}
            </ToggleButton>
          ))}
        </div>
        <LabeledSlider label="Largest crossing number" value={maxN} min={6} max={loaded12 ? 12 : 10} onValueChange={setMaxN} />
        <DemoCallout>
          {!sieve.stages.length ? (
            <>
              With no tests switched on, nothing is caught: {sieve.slipped.length} of the {total} knots are not slice, and nothing here proves it. Switch on the
              signature.
            </>
          ) : sieve.slipped.length === 0 ? (
            <>
              Every non-slice knot up to {maxN} crossings is caught by these tests, and the {sieve.slice.length} that pass are exactly the slice ones.
            </>
          ) : (
            <>
              {sieve.stages.map((s) => `${s.caught} caught by ${s.label.toLowerCase()}`).join(', ')}. Of the {sieve.slice.length + sieve.slipped.length} knots that
              pass, {sieve.slice.length} are slice and {sieve.slipped.length} are not, though no test here can tell.{' '}
              {!on.tau || !on.s
                ? 'Switch on τ and s, the four-dimensional invariants from Floer and Khovanov homology.'
                : 'Proving that these last ones are not slice needed tools beyond this sieve.'}
              {sieve.slipped.some((k) => k.name === '11n_34') && (
                <>
                  {' '}
                  One of them is the Conway knot, <Knot name="11n_34" />, which passes every classical test; Lisa Piccirillo proved it is not slice in 2020.
                </>
              )}
            </>
          )}
          {contradictions > 0 ? ` (${contradictions} slice knots failed a test, which would be a contradiction in the data.)` : null}
        </DemoCallout>
        <DemoNote>
          Each test is a theorem: a slice knot has signature 0, a square determinant (Fox and Milnor, 1966), and τ = s = 0. Values of σ, the determinant, τ, s
          and the four-genus: KnotInfo (Livingston and Moore).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
