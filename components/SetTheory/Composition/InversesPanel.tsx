'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { classify, compose, leftInverse, preimage, rightInverse, type PartialFunction } from '@/lib/set-theory/functions';
import { isIdentity, leftInverseCount, rightInverseCount } from '@/lib/set-theory/composition';
import { formatBig } from '@/lib/set-theory/counting';
import { ArrowDiagram, defaultNames } from '../shared/ArrowDiagram';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VerdictGrid } from './VerdictGrid';
import { listNames, namedVerdicts } from './verdicts';
import { useTrace } from './useTrace';

/**
 * Demo 2, first tab, "Undo it": the reader draws f : A → B. If f is injective, a left inverse g is
 * built (arrows back from the image are forced; arrows from missed targets are free and can be
 * redrawn) and g ∘ f = id_A is checked live. If f is surjective, a right inverse h is built by
 * choosing one input from each fibre (the reader picks), and f ∘ h = id_B is checked. If f is a
 * bijection, both are f⁻¹. Otherwise the panel says which half fails, with the witness.
 */

interface Preset {
  label: string;
  n: number;
  m: number;
  f: number[];
}

const PRESETS: Preset[] = [
  { label: 'Injective', n: 3, m: 5, f: [1, 3, 0] },
  { label: 'Surjective', n: 5, m: 3, f: [0, 2, 1, 0, 2] },
  { label: 'Bijective', n: 4, m: 4, f: [2, 0, 3, 1] },
  { label: 'Neither', n: 4, m: 4, f: [1, 1, 3, 0] },
];

const START = PRESETS[0];

function fit(old: PartialFunction, len: number, targets: number): (number | null)[] {
  return Array.from({ length: len }, (_, i) => {
    const t = old[i];
    return t !== null && t !== undefined && t < targets ? t : null;
  });
}

export function InversesPanel() {
  const [n, setN] = useState(START.n);
  const [m, setM] = useState(START.m);
  const [f, setFRaw] = useState<PartialFunction>(START.f);
  // The reader's redrawn left inverse (null: the one built automatically).
  const [gEdit, setGEdit] = useState<PartialFunction | null>(null);
  // The reader's choice of input in each fibre (null or invalid: the smallest).
  const [choice, setChoice] = useState<(number | null)[]>([]);
  const leftTrace = useTrace(4, 0.7);
  const rightTrace = useTrace(4, 0.7);

  const reset = () => {
    setGEdit(null);
    setChoice([]);
    leftTrace.clear();
    rightTrace.clear();
  };
  const setF = (next: PartialFunction) => {
    reset();
    setFRaw(next);
  };
  const resize = (nn: number, mm: number) => {
    reset();
    setFRaw((old) => fit(old, nn, mm));
    setN(nn);
    setM(mm);
  };

  const aNames = useMemo(() => defaultNames(0, n), [n]);
  const bNames = useMemo(() => defaultNames(1, m), [m]);
  const cls = useMemo(() => classify(f, m), [f, m]);
  const total = cls.total ? (f as number[]) : null;

  // Left inverse: built, then possibly redrawn by the reader.
  const gBuilt = useMemo(() => (total ? leftInverse(total, m) : null), [total, m]);
  const g = gEdit ?? gBuilt;
  const gf = useMemo(() => (g && total && g.every((x) => x !== null) ? compose(g as number[], total) : null), [g, total]);
  const gfIsId = !!gf && isIdentity(gf);
  const gfBreak = gf && !gfIsId ? gf.findIndex((x, i) => x !== i) : -1;

  // Right inverse: one input from each fibre.
  const fibres = useMemo(() => (total ? Array.from({ length: m }, (_, t) => preimage(total, [t])) : []), [total, m]);
  const h = useMemo(
    () => (total ? rightInverse(total, m, (t, fibre) => (choice[t] !== null && choice[t] !== undefined && fibre.includes(choice[t]!) ? choice[t]! : fibre[0])) : null),
    [total, m, choice],
  );

  const leftCount = total ? leftInverseCount(total, m) : 0;
  const rightCount = total ? rightInverseCount(total, m) : 0;
  const bijective = cls.bijective;

  const lt = leftTrace.trace;
  const rt = rightTrace.trace;
  const imageTargets = useMemo(() => (total ? [...new Set(total)].sort((a, b) => a - b) : []), [total]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <div className="text-center text-xs text-muted-foreground">Draw f : A → B</div>
          <div className="mx-auto w-full max-w-sm">
            <ArrowDiagram n={n} m={m} value={f} onChange={setF} highlight="auto" ariaLabel="Draw a function f from A to B" />
          </div>
        </div>
        <div className="space-y-3">
          <VerdictGrid rows={[{ name: 'f', type: 'A → B', v: namedVerdicts(f, m, aNames, bNames, 'B') }]} />
          <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3">
            <DemoStat value={total ? formatBig(leftCount) : '—'} label="left inverses g (g ∘ f = id_A)" tone="emerald" />
            <DemoStat value={total ? formatBig(rightCount) : '—'} label="right inverses h (f ∘ h = id_B)" tone="emerald" />
          </div>
          <DemoCallout tone={bijective ? 'emerald' : undefined}>{summary(f, m, aNames, bNames)}</DemoCallout>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Left inverse */}
        <section className="space-y-2 rounded-lg border p-3" aria-label="Left inverse">
          <h4 className="text-sm font-semibold">
            Left inverse: g ∘ f = id<sub>A</sub>
          </h4>
          {g && total ? (
            <>
              <ArrowDiagram
                n={n}
                m={m}
                value={total}
                domainNames={aNames}
                codomainNames={bNames}
                highlight={{ emphasise: lt ? aNames.map((_, i) => i) : [] }}
                then={{
                  size: n,
                  label: 'A',
                  names: aNames,
                  map: {
                    value: g,
                    label: 'g',
                    onChange: (next) => {
                      leftTrace.clear();
                      setGEdit(next);
                    },
                    highlight: {
                      emphasise: lt && lt.phase >= 1 ? imageTargets : [],
                      image: !!lt && lt.phase >= 2,
                      collision: null,
                    },
                    arrowColours: bNames.map((_, t) => (cls.missed.includes(t) ? INK.missed : null)),
                  },
                }}
                ariaLabel="f from A to B, then a left inverse g from B back to A; the arrows of g can be redrawn"
              />
              <div aria-live="polite">
                {gfIsId ? (
                  <DemoCallout tone="emerald">
                    {lt && lt.phase >= 2
                      ? `Every element of A is home: g(f(x)) = x for all ${n} of them.`
                      : cls.missed.length
                        ? `g ∘ f = id_A. The orange arrows start at ${listNames(cls.missed.map((t) => bNames[t]))}, which f never reaches: they can go anywhere in A without spoiling g ∘ f, so there are ${n}^${cls.missed.length} = ${formatBig(leftCount)} left inverses. Redraw one.`
                        : 'g ∘ f = id_A, and every arrow of g is forced: f is a bijection and g is f⁻¹.'}
                  </DemoCallout>
                ) : (
                  <DemoCallout tone="rose">
                    {gfBreak >= 0 && gf
                      ? `Not a left inverse: ${aNames[gfBreak]} goes to ${bNames[total[gfBreak]]} and comes back as ${aNames[gf[gfBreak]]}. The arrow from ${bNames[total[gfBreak]]} is forced: it must return to ${aNames[gfBreak]}.`
                      : 'Draw an arrow from every element of B to finish g.'}
                  </DemoCallout>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <ActionButton primary onClick={() => leftTrace.start([-1])} disabled={!gf}>
                  Send everyone home
                </ActionButton>
                <ActionButton onClick={() => setGEdit(null)} disabled={!gEdit}>
                  Rebuild g
                </ActionButton>
              </div>
            </>
          ) : (
            <DemoCallout tone="rose">{noLeft(f, m, aNames, bNames)}</DemoCallout>
          )}
        </section>

        {/* Right inverse */}
        <section className="space-y-2 rounded-lg border p-3" aria-label="Right inverse">
          <h4 className="text-sm font-semibold">
            Right inverse: f ∘ h = id<sub>B</sub>
          </h4>
          {h && total ? (
            <>
              <ArrowDiagram
                n={m}
                m={n}
                value={h}
                readOnly
                domainLabel="B"
                codomainLabel="A"
                domainNames={bNames}
                codomainNames={aNames}
                columnSets={[1, 0, 1]}
                functionLabel="h"
                highlight={{ emphasise: rt ? bNames.map((_, t) => t) : [] }}
                then={{
                  size: m,
                  label: 'B',
                  names: bNames,
                  map: {
                    value: total,
                    label: 'f',
                    highlight: { emphasise: rt && rt.phase >= 1 ? h : [], image: !!rt && rt.phase >= 2 },
                    arrowColours: total.map((_, i) => (h.includes(i) ? INK.good : 'rgba(203, 213, 225, 0.35)')),
                  },
                }}
                ariaLabel="A right inverse h from B to A, then f from A back to B"
              />
              <div className="space-y-1.5">
                <div className="text-xs text-muted-foreground">
                  For each element of B, choose which arrow into it h should undo ({fibres.map((fb) => fb.length).join(' × ')} = {formatBig(rightCount)} ways):
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {fibres.map((fibre, t) => (
                    <div key={t} className="flex items-center gap-1" role="group" aria-label={`Choose h(${bNames[t]})`}>
                      <span className="font-mono text-sm">
                        h(<span style={{ color: INK.b }}>{bNames[t]}</span>) =
                      </span>
                      {fibre.map((i) => (
                        <ToggleButton
                          key={i}
                          pressed={h[t] === i}
                          onPressedChange={() => {
                            rightTrace.clear();
                            setChoice((old) => {
                              const next = Array.from({ length: m }, (_, k) => old[k] ?? null);
                              next[t] = i;
                              return next;
                            });
                          }}
                          disabled={fibre.length === 1}
                          aria-label={`h(${bNames[t]}) = ${aNames[i]}`}
                          className="h-7 min-w-7 px-2 font-mono"
                        >
                          {aNames[i]}
                        </ToggleButton>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <DemoCallout tone="emerald">
                {rt && rt.phase >= 2
                  ? `Every element of B is home: f(h(y)) = y for all ${m} of them.`
                  : m === 0
                    ? 'B is empty, so h is the empty function and f ∘ h is the identity on ∅.'
                    : rightCount === 1
                      ? 'f ∘ h = id_B. Every fibre has one input, so there is no choice: h is f⁻¹.'
                      : `f ∘ h = id_B whichever inputs you choose: each green arrow carries its chosen input back onto the element of B it came from.`}
              </DemoCallout>
              <ActionButton primary onClick={() => rightTrace.start([-1])} disabled={m === 0}>
                Send everyone home
              </ActionButton>
            </>
          ) : (
            <DemoCallout tone="rose">{noRight(f, m, bNames)}</DemoCallout>
          )}
        </section>
      </div>

      {bijective && g && h && (
        <DemoCallout tone="emerald">
          {sameMap(g, h)
            ? `f is a bijection, so the left inverse and the right inverse are the same function: f⁻¹, every arrow of f reversed (${inverseText(f as number[], aNames, bNames)}). It is the only one.`
            : 'The redrawn g is not the inverse any more; press Rebuild g to see that g and h coincide.'}
        </DemoCallout>
      )}

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size of A" value={n} min={0} max={6} onValueChange={(x) => resize(x, m)} tone="cyan" />
          <LabeledSlider label="Size of B" value={m} min={0} max={6} onValueChange={(x) => resize(n, x)} tone="amber" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                reset();
                setN(p.n);
                setM(p.m);
                setFRaw(p.f);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <Legend>
          <Key colour={INK.result}>arrows being followed</Key>
          <Key colour={INK.missed}>free arrows of g (from targets f misses)</Key>
          <Key colour={INK.good}>arrows of f that h undoes</Key>
          <Key colour={INK.bad}>two arrows on one target</Key>
        </Legend>
      </div>
    </div>
  );
}

function sameMap(a: PartialFunction, b: PartialFunction): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function inverseText(f: number[], aNames: readonly string[], bNames: readonly string[]): string {
  const pairs = f.map((t, i) => [t, i] as const).sort((x, y) => x[0] - y[0]);
  const shown = pairs.slice(0, 4).map(([t, i]) => `${bNames[t]} ↦ ${aNames[i]}`);
  return shown.join(', ') + (pairs.length > 4 ? ', …' : '');
}

function summary(f: PartialFunction, m: number, aNames: readonly string[], bNames: readonly string[]): string {
  const c = classify(f, m);
  const n = f.length;
  if (!c.total) return m === 0 ? 'B is empty, so no arrow from A can be drawn: with A non-empty there is no function f at all.' : 'Finish drawing f: give every element of A an arrow.';
  if (c.bijective) return n === 0 ? 'The empty function from ∅ to ∅ is a bijection; its inverse is itself.' : 'f is a bijection: it has a left inverse and a right inverse, and they are the same function, f⁻¹.';
  if (c.injective) return n === 0 ? 'f is the empty function into a non-empty B: injective, but g would have to send B into the empty set, so it has no left inverse.' : `f is injective, so it has left inverses; it misses ${listNames(c.missed.map((t) => bNames[t]))}, so it has no right inverse.`;
  if (c.surjective) {
    const [x, y] = c.collision!;
    return `f is surjective, so it has right inverses; ${aNames[x]} and ${aNames[y]} share a target, so it has no left inverse.`;
  }
  return 'f is neither injective nor surjective, so it has no inverse on either side.';
}

function noLeft(f: PartialFunction, m: number, aNames: readonly string[], bNames: readonly string[]): string {
  const c = classify(f, m);
  if (!c.total) return 'Finish drawing f first.';
  if (c.collision) {
    const [x, y] = c.collision;
    const t = bNames[f[x] as number];
    return `No left inverse: f sends ${aNames[x]} and ${aNames[y]} both to ${t}, so g would have to send ${t} back to ${aNames[x]} and to ${aNames[y]} at once. A function cannot do that.`;
  }
  return 'No left inverse: A is empty, so g would need somewhere in the empty set to send the elements of B.';
}

function noRight(f: PartialFunction, m: number, bNames: readonly string[]): string {
  const c = classify(f, m);
  if (!c.total) return 'Finish drawing f first.';
  const t = bNames[c.missed[0]];
  return `No right inverse: nothing reaches ${t}, so whatever h(${t}) is, f(h(${t})) cannot be ${t}. There is nothing to send ${t} to.`;
}
