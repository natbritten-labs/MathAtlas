'use client';

import React, { useMemo, useState } from 'react';
import { parseRelators, summariseGroup, type GroupSummary } from '@/lib/poincare/dodecahedral';
import { formatAbelian, formatWord, PRESENTATIONS, type Presentation } from '@/lib/poincare/groups';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { CosetTablePanel } from './CosetTablePanel';

/**
 * Same homology, different group: four closed 3-manifolds with their fundamental groups, H₁ computed by
 * Smith normal form and the order by coset enumeration. Only the Poincaré sphere has the homology of a
 * sphere without being simply connected. The coset table for any of them (or a presentation the reader
 * types) fills in step by step below.
 */

/** One limit for every enumeration on this demo, so all its readouts agree. */
const MAX_COSETS = 10_000;
const NAMES = ['a', 'b'];
/** Longer relations make each enumeration slow enough to stall typing. */
const MAX_LETTERS = 300;

interface Space {
  id: string;
  name: string;
  /** The presentation as it is usually written; the computation uses `presentation`. */
  written: string;
  presentation: Presentation;
}

const SPACES: Space[] = [
  { id: 's3', name: 'The 3-sphere S³', written: '⟨ | ⟩ (no generators)', presentation: PRESENTATIONS.trivial },
  { id: 'poincare', name: 'Poincaré homology sphere', written: '⟨s, t | (st)² = s³ = t⁵⟩', presentation: PRESENTATIONS.binaryIcosahedral },
  { id: 'lens', name: 'Lens space L(5, 1)', written: '⟨a | a⁵⟩', presentation: PRESENTATIONS.cyclic(5) },
  { id: 's2s1', name: 'S² × S¹', written: '⟨a | ⟩ (no relations)', presentation: PRESENTATIONS.integers },
];

const PRESETS = [
  { label: 'binary icosahedral', text: '(ab)^2 = a^3 = b^5' },
  { label: 'binary octahedral', text: '(ab)^2 = a^3 = b^4' },
  { label: '(ab)² = a³ = b⁷', text: '(ab)^2 = a^3 = b^7' },
  { label: 'a² = b³ = (ab)⁵', text: 'a^2 = b^3 = (ab)^5' },
  { label: 'torus', text: 'ab = ba' },
];

const isTrivial = (s: GroupSummary) => s.homology.rank === 0 && s.homology.torsion.length === 0;
const orderText = (s: GroupSummary) => (s.order === null ? `gave up after ${s.defined.toLocaleString('en-GB')} cosets` : String(s.order));

function Verdict({ yes, children }: { yes: boolean | null; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-muted-foreground">{children}</span>
      <span className={cn('font-semibold', yes === true && 'text-emerald-400', yes === false && 'text-red-400', yes === null && 'text-muted-foreground')}>
        {yes === null ? 'not settled' : yes ? 'yes' : 'no'}
      </span>
    </div>
  );
}

type Source = { kind: 'space'; id: string } | { kind: 'custom'; text: string; presentation: Presentation };

export function SameHomology() {
  const summaries = useMemo(() => SPACES.map((s) => summariseGroup(s.presentation, MAX_COSETS)), []);
  const [source, setSource] = useState<Source>({ kind: 'space', id: 'poincare' });
  const [text, setText] = useState(PRESETS[0].text);

  const parsed = useMemo(() => {
    const r = parseRelators(text, NAMES);
    if ('error' in r) return r;
    const letters = r.relators.reduce((n, w) => n + w.length, 0);
    return letters > MAX_LETTERS ? { error: `the relations have ${letters} letters in all; this demo takes up to ${MAX_LETTERS}` } : r;
  }, [text]);
  const custom = useMemo(() => {
    if ('error' in parsed) return null;
    const presentation: Presentation = { generators: NAMES, relators: parsed.relators };
    return { presentation, summary: summariseGroup(presentation, MAX_COSETS) };
  }, [parsed]);

  const space = source.kind === 'space' ? SPACES.find((s) => s.id === source.id)! : null;
  const tableKey = source.kind === 'space' ? source.id : `custom:${source.text}`;
  const tablePresentation = space ? space.presentation : source.kind === 'custom' ? source.presentation : PRESENTATIONS.trivial;
  const tableTitle = space ? `${space.name}, ${space.written}` : source.kind === 'custom' ? `⟨a, b | ${source.presentation.relators.map((r) => formatWord(r, NAMES)).join(', ') || 'no relations'}⟩` : '';

  let customVerdict = '';
  if (custom) {
    const s = custom.summary;
    if (s.order === 1) customVerdict = 'The group is trivial.';
    else if (s.order !== null) customVerdict = isTrivial(s) ? `A perfect group of order ${s.order}: H₁ cannot see it at all.` : `A group of order ${s.order}, with H₁ = ${formatAbelian(s.homology)}.`;
    else if (!isTrivial(s)) customVerdict = `The enumeration gave up after ${s.defined.toLocaleString('en-GB')} cosets; H₁ = ${formatAbelian(s.homology)} is not zero, so the group is certainly not trivial.`;
    else
      customVerdict = `H₁ = 0, but the enumeration gave up after ${s.defined.toLocaleString('en-GB')} cosets. Giving up does not prove a group infinite, and no algorithm can decide that for every presentation.`;
  }
  const isSevenCase = text.replace(/\s/g, '') === '(ab)^2=a^3=b^7';

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-4">
        {SPACES.map((s, i) => {
          const sum = summaries[i];
          const sphereHomology = isTrivial(sum);
          const simplyConnected = sum.order === 1;
          const chosen = source.kind === 'space' && source.id === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSource({ kind: 'space', id: s.id })}
              aria-pressed={chosen}
              className={cn(
                'space-y-2 rounded-lg border p-3 text-left transition-colors',
                chosen ? 'border-primary bg-primary/10' : 'hover:bg-muted/40',
                sphereHomology && !simplyConnected && 'ring-1 ring-red-400/60',
              )}
            >
              <div className="text-sm font-semibold">{s.name}</div>
              <div className="font-mono text-xs text-muted-foreground">π₁ = {s.written}</div>
              <div className="grid grid-cols-2 gap-2">
                <DemoStat value={formatAbelian(sum.homology)} label="H₁" />
                <DemoStat value={sum.order === null ? '—' : sum.order} label={sum.order === null ? `order: gave up after ${sum.defined.toLocaleString('en-GB')} cosets` : 'order of π₁'} />
              </div>
              <Verdict yes={sphereHomology}>homology of a sphere?</Verdict>
              <Verdict yes={simplyConnected}>simply connected?</Verdict>
            </button>
          );
        })}
      </div>
      <div className="px-4 pb-1">
        <DemoCallout tone="rose">
          Three of the four have different homology, so homology tells them apart. The Poincaré sphere is the odd one out: H₁ = 0 just as for S³, so homology cannot tell it
          from the sphere, but its group has {summaries[1].order} elements, so it is not simply connected and not S³. Tap a card to fill in its coset table.
        </DemoCallout>
      </div>
      <CosetTablePanel key={tableKey} presentation={tablePresentation} title={tableTitle} maxCosets={MAX_COSETS} />
      <DemoControls>
        <label className="block text-sm">
          <span className="text-muted-foreground">Your own group on generators a and b: relations separated by commas, “=” allowed, capital letter = inverse</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 font-mono text-base text-foreground"
            aria-label="Relations for a group on generators a and b"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.text} size="sm" onClick={() => setText(p.text)} primary={text === p.text}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        {'error' in parsed ? (
          <DemoCallout tone="rose">Could not read that: {parsed.error}.</DemoCallout>
        ) : custom ? (
          <>
            <div className="font-mono text-xs text-muted-foreground">
              relators: {custom.presentation.relators.length ? custom.presentation.relators.map((r) => formatWord(r, NAMES)).join(', ') : 'none (the free group on a and b)'}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={formatAbelian(custom.summary.homology)} label="H₁ (Smith normal form)" />
              <DemoStat value={custom.summary.order === null ? '—' : custom.summary.order} label={custom.summary.order === null ? `order: ${orderText(custom.summary)}` : 'order (coset enumeration)'} />
              <DemoStat value={isTrivial(custom.summary) ? 'yes' : 'no'} label="perfect (H₁ = 0)?" tone={isTrivial(custom.summary) ? 'emerald' : undefined} />
              <DemoStat
                value={custom.summary.order === 1 ? 'yes' : custom.summary.order !== null || !isTrivial(custom.summary) ? 'no' : '—'}
                label="trivial group?"
              />
            </div>
            <DemoCallout>{customVerdict}{isSevenCase ? ' This one is infinite: setting a³ = 1 turns it into the (2, 3, 7) triangle group, which is infinite. It is the group of another homology sphere, the Brieskorn sphere Σ(2, 3, 7).' : ''}</DemoCallout>
            <ActionButton onClick={() => setSource({ kind: 'custom', text, presentation: custom.presentation })}>Fill in its coset table above</ActionButton>
          </>
        ) : null}
        <DemoNote>
          H₁ is π₁ made commutative, computed exactly from the exponent sums of the relations. The order comes from Todd–Coxeter coset enumeration, which stops after{' '}
          {MAX_COSETS.toLocaleString('en-GB')} cosets: a finite answer is proof, giving up is only a hint. Green means yes, red means no; the red ring marks the space with the
          homology of a sphere that is not simply connected.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
