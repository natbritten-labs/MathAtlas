'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { classify, type PartialFunction } from '@/lib/set-theory/functions';
import { CONVERSES, THEOREMS, composePartial, findCounterexample, pairProperties, type PairProperties } from '@/lib/set-theory/composition';
import { ArrowDiagram, defaultNames, type ArrowHighlight } from '../shared/ArrowDiagram';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VerdictGrid } from './VerdictGrid';
import { listNames, namedVerdicts } from './verdicts';
import { useTrace } from './useTrace';

/**
 * Demo 1, "First f, then g": the reader draws f : A → B and g : B → C in one three-column diagram.
 * The composite g ∘ f : A → C is drawn beneath as its own diagram, and tapping "Trace" on an element
 * of A lights its path one arrow at a time (f, then g, then the composite arrow). Verdicts for f, g
 * and g ∘ f, a panel of inheritance facts that light up when their hypotheses hold, counterexamples to
 * the converses, and, when C can be read as A, the other order f ∘ g.
 */

const MAX = 6;

/** First paint: f injective but not onto, g onto but not injective, and g ∘ f a bijection. */
const START = { n: 3, m: 4, p: 3, f: [0, 1, 3], g: [1, 2, 0, 0] };

/** A pair on one three-element set where the two orders differ. */
const ORDER_MATTERS = { n: 3, m: 3, p: 3, f: [1, 0, 2], g: [0, 2, 1] };

function fit(old: PartialFunction, len: number, targets: number): (number | null)[] {
  return Array.from({ length: len }, (_, i) => {
    const t = old[i];
    return t !== null && t !== undefined && t < targets ? t : null;
  });
}

function hl(f: PartialFunction, m: number, emphasise: number[], extra?: Partial<ArrowHighlight>): ArrowHighlight {
  const c = classify(f, m);
  return { collision: c.collision, missed: c.total ? c.missed : [], emphasise, ...extra };
}

const FACT_TEXT: Record<(typeof THEOREMS)[number]['id'], { rule: string; live: string }> = {
  inj: { rule: 'f and g injective ⇒ g ∘ f injective', live: 'f and g are both injective here, so g ∘ f is injective.' },
  surj: { rule: 'f and g surjective ⇒ g ∘ f surjective', live: 'f and g are both surjective here, so g ∘ f is surjective.' },
  bij: { rule: 'f and g bijective ⇒ g ∘ f bijective', live: 'f and g are both bijections here, so g ∘ f is one too.' },
  'gf-inj': { rule: 'g ∘ f injective ⇒ f injective', live: 'g ∘ f is injective here, so f must be: if f merged two inputs, g could not separate them.' },
  'gf-surj': { rule: 'g ∘ f surjective ⇒ g surjective', live: 'g ∘ f reaches all of C here, and every path ends with a g-arrow, so g reaches all of C.' },
};

const CONVERSE_TEXT: Record<(typeof CONVERSES)[number]['id'], string> = {
  'g-not-inj': 'g ∘ f injective does not make g injective',
  'f-not-surj': 'g ∘ f surjective does not make f surjective',
  'bij-neither': 'g ∘ f can be a bijection when neither f nor g is',
};

export function FirstThenG() {
  const [n, setN] = useState(START.n);
  const [m, setM] = useState(START.m);
  const [p, setP] = useState(START.p);
  const [f, setFRaw] = useState<PartialFunction>(START.f);
  const [g, setGRaw] = useState<PartialFunction>(START.g);
  const [swap, setSwap] = useState(false);
  const [exampleIndex, setExampleIndex] = useState(0);
  const { trace, start, clear } = useTrace(4, 0.6);

  const setF = (next: PartialFunction) => {
    clear();
    setFRaw(next);
  };
  const setG = (next: PartialFunction) => {
    clear();
    setGRaw(next);
  };

  const resize = (nn: number, mm: number, pp: number) => {
    clear();
    setFRaw((old) => fit(old, nn, mm));
    setGRaw((old) => fit(old, mm, pp));
    setN(nn);
    setM(mm);
    setP(pp);
    if (pp !== nn) setSwap(false);
  };

  const load = (ex: { n: number; m: number; p: number; f: readonly number[]; g: readonly number[] }, withSwap = false) => {
    clear();
    setN(ex.n);
    setM(ex.m);
    setP(ex.p);
    setFRaw(ex.f.slice());
    setGRaw(ex.g.slice());
    setSwap(withSwap && ex.p === ex.n);
  };

  const counterexamples = useMemo(() => CONVERSES.map((c) => ({ id: c.id, ex: findCounterexample(c.id) })), []);

  // C is read as A when the reader asks for the other order; if B has the same size too, all three are A.
  const swapOn = swap && p === n;
  const allOne = swapOn && m === n;
  const aNames = useMemo(() => defaultNames(0, n), [n]);
  const bNames = useMemo(() => (allOne ? defaultNames(0, m) : defaultNames(1, m)), [m, allOne]);
  const cNames = useMemo(() => (swapOn ? defaultNames(0, p) : defaultNames(2, p)), [p, swapOn]);
  const bLabel = allOne ? 'A' : 'B';
  const cLabel = swapOn ? 'A' : 'C';

  const gf = useMemo(() => composePartial(g, f), [g, f]);
  const fg = useMemo(() => (swapOn ? composePartial(f, g) : null), [f, g, swapOn]);
  const props: PairProperties = useMemo(() => pairProperties(f, g, m, p), [f, g, m, p]);

  // Inputs where the two orders disagree (only when both are functions on the same set A).
  const differ = useMemo(() => {
    if (!allOne || !fg) return [];
    return gf.flatMap((y, i) => (y !== null && fg[i] !== null && y !== fg[i] ? [i] : []));
  }, [allOne, gf, fg]);

  const rows = [
    { name: 'f', type: `A → ${bLabel}`, v: namedVerdicts(f, m, aNames, bNames, bLabel) },
    { name: 'g', type: `${bLabel} → ${cLabel}`, v: namedVerdicts(g, p, bNames, cNames, cLabel) },
    { name: 'g ∘ f', type: `A → ${cLabel}`, v: namedVerdicts(gf, p, aNames, cNames, cLabel) },
  ];
  if (fg) rows.push({ name: 'f ∘ g', type: `${bLabel} → ${bLabel}`, v: namedVerdicts(fg, m, bNames, bNames, bLabel) });

  // The trace: phase 0 lights f's arrow, 1 g's arrow, 2 and 3 the composite arrow.
  const ti = trace?.item ?? -1;
  const tf = ti >= 0 ? f[ti] : null;
  const fEmph = ti >= 0 ? [ti] : [];
  const gEmph = ti >= 0 && trace!.phase >= 1 && tf !== null && tf !== undefined ? [tf] : [];
  const gfEmph = ti >= 0 && trace!.phase >= 2 ? [ti] : [];
  const differColours = useMemo(() => {
    const out: (string | null)[] = new Array(n).fill(null);
    differ.forEach((i) => (out[i] = INK.missed));
    return out;
  }, [differ, n]);

  const traceText = (() => {
    if (ti < 0) return null;
    const a = aNames[ti];
    if (tf === null || tf === undefined) return `${a} has no f-arrow yet, so (g ∘ f)(${a}) is not defined.`;
    const b = bNames[tf];
    const c = g[tf];
    if (c === null || c === undefined) return `f(${a}) = ${b}, but ${b} has no g-arrow yet, so (g ∘ f)(${a}) is not defined.`;
    return `f(${a}) = ${b}, then g(${b}) = ${cNames[c]}, so (g ∘ f)(${a}) = g(f(${a})) = ${cNames[c]}.`;
  })();

  const cycleCounterexample = () => {
    const entry = counterexamples[exampleIndex % counterexamples.length];
    if (entry.ex) load(entry.ex);
    setExampleIndex((k) => k + 1);
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:p-4">
        <div className="space-y-3">
          <ArrowDiagram
            n={n}
            m={m}
            value={f}
            onChange={setF}
            domainNames={aNames}
            codomainNames={bNames}
            codomainLabel={bLabel}
            highlight={hl(f, m, fEmph)}
            then={{ size: p, label: cLabel, names: cNames, map: { value: g, onChange: setG, highlight: hl(g, p, gEmph), label: 'g' } }}
            ariaLabel={`Draw f from A to ${bLabel} and g from ${bLabel} to ${cLabel}`}
          />
          <div className={`grid gap-3 ${fg ? 'sm:grid-cols-2' : ''}`}>
            <figure className={`space-y-1 ${fg ? '' : 'mx-auto w-full max-w-sm'}`}>
              <figcaption className="text-center text-xs text-muted-foreground">
                The composite g ∘ f : A → {cLabel}, one arrow per input
              </figcaption>
              <ArrowDiagram
                n={n}
                m={p}
                value={gf}
                readOnly
                domainNames={aNames}
                codomainNames={cNames}
                codomainLabel={cLabel}
                columnSets={[0, 2]}
                functionLabel="g ∘ f"
                highlight={hl(gf, p, gfEmph)}
                arrowColours={differColours}
                ariaLabel={`The composite g ∘ f from A to ${cLabel}`}
              />
            </figure>
            {fg && (
              <figure className="space-y-1">
                <figcaption className="text-center text-xs text-muted-foreground">
                  The other order f ∘ g : {bLabel} → {bLabel} (first g, then f)
                </figcaption>
                <ArrowDiagram
                  n={m}
                  m={m}
                  value={fg}
                  readOnly
                  domainLabel={bLabel}
                  codomainLabel={bLabel}
                  domainNames={bNames}
                  codomainNames={bNames}
                  columnSets={[1, 1]}
                  functionLabel="f ∘ g"
                  highlight={hl(fg, m, [])}
                  arrowColours={allOne ? differColours : undefined}
                  ariaLabel={`The composite f ∘ g from ${bLabel} to ${bLabel}`}
                />
              </figure>
            )}
          </div>
        </div>
        <div className="space-y-3">
          <VerdictGrid rows={rows} />
          <FactsPanel props={props} g={g} bNames={bNames} cNames={cNames} cLabel={cLabel} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Trace an element of A through B">
          <span className="text-xs text-muted-foreground">Trace through {bLabel}:</span>
          {aNames.map((a, i) => (
            <ActionButton key={a} onClick={() => start([i])} aria-label={`Trace ${a} through f and then g`}>
              {a}
            </ActionButton>
          ))}
          <ActionButton primary onClick={() => start(aNames.map((_, i) => i))} disabled={n === 0}>
            Trace every element
          </ActionButton>
        </div>
        <div aria-live="polite">
          {traceText ? (
            <DemoCallout>{traceText}</DemoCallout>
          ) : allOne && fg ? (
            <DemoCallout tone="orange">{orderText(gf, fg, differ, aNames)}</DemoCallout>
          ) : (
            <DemoCallout>{definedText(n, m, p, f, g, swapOn)}</DemoCallout>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Size of A" value={n} min={0} max={MAX} onValueChange={(x) => resize(x, m, p)} tone="cyan" />
          <LabeledSlider label={`Size of ${bLabel}`} value={m} min={0} max={MAX} onValueChange={(x) => resize(n, x, p)} tone="amber" />
          <LabeledSlider label={`Size of ${cLabel}`} value={p} min={0} max={MAX} onValueChange={(x) => resize(n, m, x)} tone="purple" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => load(START)}>Neither is a bijection, yet g ∘ f is</ActionButton>
          <ActionButton onClick={cycleCounterexample}>
            {exampleIndex === 0 ? 'Find a counterexample to a converse' : 'Another counterexample'}
          </ActionButton>
          <ActionButton onClick={() => load(ORDER_MATTERS, true)}>Order matters</ActionButton>
          <ToggleButton
            pressed={swapOn}
            onPressedChange={(on) => {
              clear();
              setSwap(on);
            }}
            disabled={p !== n}
            title={p !== n ? 'Make C the same size as A to read it as A' : undefined}
          >
            Swap order: read C as A and show f ∘ g
          </ToggleButton>
        </div>
        <Legend>
          <Key colour={INK.a}>A</Key>
          <Key colour={INK.b}>B (the codomain of f, the domain of g)</Key>
          <Key colour={INK.c}>C</Key>
          <Key colour={INK.result}>traced path</Key>
          <Key colour={INK.bad}>two arrows on one target</Key>
          <Key colour={INK.missed} dashed>
            target nothing reaches
          </Key>
          {allOne && <Key colour={INK.missed}>where g ∘ f and f ∘ g differ</Key>}
        </Legend>
        <DemoNote>
          Draw arrows in the top picture by dragging, or by tapping an element and then a target (keyboard: Tab, Enter, Tab or arrow keys, Enter). The pictures beneath
          are computed from it and cannot be edited, and each set keeps its colour in every picture. Swap order needs C the same size as A, so
          that g lands where f starts.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FactsPanel({
  props,
  g,
  bNames,
  cNames,
  cLabel,
}: {
  props: PairProperties;
  g: PartialFunction;
  bNames: readonly string[];
  cNames: readonly string[];
  cLabel: string;
}) {
  const named = (text: string) => text.replace(/\bC\b/g, cLabel);
  const converseLive = (id: (typeof CONVERSES)[number]['id']): string => {
    if (id === 'g-not-inj' && props.g.collision) {
      const [x, y] = props.g.collision;
      return `Seen here: g ∘ f is injective, but g sends ${bNames[x]} and ${bNames[y]} both to ${cNames[g[x] as number]}.`;
    }
    if (id === 'f-not-surj') return `Seen here: g ∘ f reaches all of ${cLabel}, but nothing reaches ${listNames(props.f.missed.map((t) => bNames[t]))} under f.`;
    return 'Seen here: f is not onto and g is not one-to-one, but the parts they get wrong never meet.';
  };
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="text-xs font-medium text-muted-foreground">Always true</div>
      {THEOREMS.map((t) => {
        const on = t.hypothesis(props);
        return (
          <div
            key={t.id}
            className="rounded-md border px-2.5 py-1.5 text-xs"
            style={{ borderColor: on ? INK.good : undefined, background: on ? INK.goodSoft : undefined }}
          >
            <div className="font-mono" style={{ color: on ? INK.good : undefined }}>
              <MathText>{FACT_TEXT[t.id].rule}</MathText>
            </div>
            {on && <div className="mt-0.5 text-muted-foreground">{named(FACT_TEXT[t.id].live)}</div>}
          </div>
        );
      })}
      <div className="pt-1 text-xs font-medium text-muted-foreground">Converses that fail</div>
      {CONVERSES.map((c) => {
        const on = c.situation(props);
        return (
          <div
            key={c.id}
            className="rounded-md border px-2.5 py-1.5 text-xs"
            style={{ borderColor: on ? INK.bad : undefined, background: on ? INK.badSoft : undefined }}
          >
            <div style={{ color: on ? INK.bad : undefined }}>{CONVERSE_TEXT[c.id]}</div>
            {on && <div className="mt-0.5 text-muted-foreground">{converseLive(c.id)}</div>}
          </div>
        );
      })}
    </div>
  );
}

function definedText(n: number, m: number, p: number, f: PartialFunction, g: PartialFunction, swapOn: boolean): string {
  if (n === 0) return 'A is empty, so f, and with it g ∘ f, is the empty function: there is nothing to trace.';
  if (m === 0) return 'B is empty, so no function from a non-empty A into B exists: f cannot be drawn, and neither can g ∘ f.';
  const fMissing = f.filter((t) => t === null).length;
  const gMissing = g.filter((t) => t === null).length;
  if (fMissing || gMissing)
    return `g ∘ f is defined at an input once its f-arrow and the g-arrow after it are drawn. ${fMissing + gMissing} arrow${fMissing + gMissing === 1 ? '' : 's'} still to draw.`;
  if (p !== n) return 'g ∘ f means “first f, then g”: it is defined because f lands in B, where g starts. The other order f ∘ g would need g to land in A, where f starts.';
  if (!swapOn) return 'C has as many elements as A, so it can be read as A itself: turn on Swap order to compare g ∘ f with f ∘ g.';
  return 'With C read as A, f ∘ g (first g, then f) goes from B back to B, while g ∘ f goes from A to A: not even the same kind of function.';
}

function orderText(gf: PartialFunction, fg: PartialFunction, differ: number[], names: readonly string[]): string {
  if (gf.some((y) => y === null) || fg.some((y) => y === null)) return 'Draw every arrow to compare g ∘ f with f ∘ g on the same set.';
  if (!differ.length) return 'Here g ∘ f and f ∘ g agree at every element: these two functions commute. Most pairs do not.';
  const i = differ[0];
  const a = names[i];
  return `Order matters: g(f(${a})) = ${names[gf[i] as number]} but f(g(${a})) = ${names[fg[i] as number]}. They differ at ${listNames(differ.map((d) => names[d]))}.`;
}
