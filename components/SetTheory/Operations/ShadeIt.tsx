'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  EXAMPLE,
  evaluate,
  exprLength,
  format,
  parse,
  regionCode,
  regionLabel,
  regionsOf,
  setsNeeded,
  simplest,
  type SetExpr,
} from '@/lib/set-theory/algebra';
import { formatSet, size, vennRegion } from '@/lib/set-theory/finite';
import { INK, SETS } from '../shared/canvas';
import { ExpressionField } from './ExpressionField';
import { VennCanvas } from './VennCanvas';

/**
 * Demo 1, "Shade it". Type or build an expression in A, B, C and the regions it covers shade in; tap
 * regions (on the diagram or with the region buttons) and the shortest expression for the shaded
 * regions is written back into the box. An overlay places the numbers 1…12 in their regions, with
 * A = evens, B = multiples of 3, C = primes, and writes the resulting set as a roster.
 */

const DEFAULT_TEXT = '(A ∪ B) ∖ C';
const DEFAULT_EXPR = (parse(DEFAULT_TEXT) as { ok: true; expr: SetExpr }).expr;

const KEYS: { text: string; insert: string; aria: string }[] = [
  { text: '∪', insert: ' ∪ ', aria: 'union' },
  { text: '∩', insert: ' ∩ ', aria: 'intersection' },
  { text: '∖', insert: ' ∖ ', aria: 'difference (minus)' },
  { text: '△', insert: ' △ ', aria: 'symmetric difference' },
  { text: '′', insert: '′', aria: 'complement' },
  { text: '(', insert: '(', aria: 'open bracket' },
  { text: ')', insert: ')', aria: 'close bracket' },
];

export function ShadeIt() {
  const [chosenK, setChosenK] = useState<2 | 3>(3);
  const [text, setText] = useState(DEFAULT_TEXT);
  const [expr, setExpr] = useState<SetExpr>(DEFAULT_EXPR);
  const [numbers, setNumbers] = useState(true);
  const [focus, setFocus] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parse(text), [text]);
  const k = Math.max(chosenK, setsNeeded(expr));
  const regions = regionsOf(expr, k);
  const shortest = useMemo(() => simplest(regions, k), [regions, k]);
  const regionCount = 1 << k;

  const edit = (next: string) => {
    setText(next);
    const r = parse(next);
    if (r.ok) setExpr(r.expr);
  };

  const insert = (piece: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const next = (text.slice(0, start) + piece + text.slice(end)).replace(/\s{2,}/g, ' ');
    edit(next.slice(0, 80));
    const caret = Math.min(80, start + piece.length);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  };

  const backspace = () => edit(text.trimEnd().slice(0, -1).trimEnd());

  const toggleRegion = (r: number) => {
    const e = simplest(regions ^ (1 << r), k);
    setExpr(e);
    setText(format(e));
  };

  const result = evaluate(expr, EXAMPLE.sets, EXAMPLE.n);
  const elements = useMemo(
    () =>
      EXAMPLE.names.map((name, i) => ({
        name,
        region: vennRegion(i, EXAMPLE.sets.slice(0, k)),
        inResult: (result & (1 << i)) !== 0,
      })),
    [k, result],
  );
  const needsC = setsNeeded(expr) === 3;

  const longer = exprLength(expr) > exprLength(shortest);

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_15rem]">
        <VennCanvas
          k={k}
          shaded={regions}
          highlight={focus}
          onToggle={toggleRegion}
          elements={numbers ? elements : undefined}
          ariaLabel={`Venn diagram of ${k} sets with ${size(regions)} of ${regionCount} regions shaded: ${format(expr)}`}
          className="h-72 sm:h-96"
        />
        <div className="border-t p-3 lg:border-l lg:border-t-0" aria-label="Regions of the diagram">
          <div className="mb-2 text-xs text-muted-foreground">Regions (tap to shade or clear)</div>
          <div className="grid grid-cols-2 gap-1.5">
            {Array.from({ length: regionCount }, (_, r) => {
              const on = (regions & (1 << r)) !== 0;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Region ${regionLabel(r, k)}: ${on ? 'shaded' : 'not shaded'}`}
                  onClick={() => toggleRegion(r)}
                  onFocus={() => setFocus(r)}
                  onBlur={() => setFocus(null)}
                  onMouseEnter={() => setFocus(r)}
                  onMouseLeave={() => setFocus(null)}
                  className="rounded-md border px-2 py-1.5 text-left font-mono text-sm transition-colors"
                  style={{
                    background: on ? INK.resultSoft : 'transparent',
                    borderColor: on ? INK.result : 'rgba(148,163,184,0.35)',
                  }}
                >
                  {Array.from({ length: k }, (_, j) => {
                    const inside = (r & (1 << j)) !== 0;
                    return (
                      <span key={j} style={{ color: inside ? SETS[j] : INK.muted }}>
                        {'ABC'[j]}
                        {inside ? '' : '′'}
                      </span>
                    );
                  })}
                </button>
              );
            })}
          </div>
          <div className="mt-2 text-[11px] leading-snug text-muted-foreground">
            {focus !== null ? `${regionCode(focus, k)}: ${regionLabel(focus, k)}` : 'A′ means “not in A”.'}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Number of sets"
            options={[
              { value: 2, label: 'Two sets', disabled: needsC },
              { value: 3, label: 'Three sets' },
            ]}
            value={k}
            onValueChange={(v) => setChosenK(v as 2 | 3)}
          />
          <ToggleButton pressed={numbers} onPressedChange={setNumbers} aria-label="Show the numbers 1 to 12 in their regions">
            Numbers 1…12
          </ToggleButton>
          {needsC && chosenK === 2 ? <span className="text-xs text-muted-foreground">The expression uses C, so three sets are drawn.</span> : null}
        </div>
        <ExpressionField id="shade-expression" label="Expression (type u for ∪, n for ∩, - for ∖, ^ for △, ' for complement, U for the universe)" value={text} parsed={parsed} onChange={edit} inputRef={inputRef} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Insert a symbol">
          {[0, 1, 2].map((j) => (
            <ActionButton
              key={j}
              onClick={() => {
                if (j === 2) setChosenK(3);
                insert('ABC'[j]);
              }}
              aria-label={`Insert set ${'ABC'[j]}`}
              className="min-w-9 font-mono"
            >
              <span style={{ color: SETS[j] }}>{'ABC'[j]}</span>
            </ActionButton>
          ))}
          {KEYS.map((key) => (
            <ActionButton key={key.text} onClick={() => insert(key.insert)} aria-label={`Insert ${key.aria}`} className="min-w-9 font-mono">
              {key.text}
            </ActionButton>
          ))}
          <ActionButton onClick={backspace} aria-label="Delete the last symbol" className="font-mono">
            ⌫
          </ActionButton>
          <ActionButton onClick={() => edit('')} aria-label="Clear the expression">
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${size(regions)} of ${regionCount}`} label="regions shaded" />
          <DemoStat value={format(shortest)} label={`shortest expression (${exprLength(shortest)} symbols)`} />
          <DemoStat value={String(size(result))} label="numbers from 1…12 in the set" />
        </div>
        <DemoCallout>
          <span className="font-mono">{format(expr)}</span> = <span className="font-mono">{formatSet(result, EXAMPLE.names)}</span>
          {longer ? (
            <span>
              {' '}
              — the same regions as the shorter <span className="font-mono">{format(shortest)}</span>, so the two are equal whatever A, B and C are.
            </span>
          ) : null}
        </DemoCallout>
        <DemoNote>
          Sky is A (the even numbers), amber is B (multiples of 3), fuchsia is C (primes), all inside the universe U = {'{'}1, …, 12{'}'}; blue shading is
          the set the expression describes. Complement means “in U but not in the set”. ∩ is done before ∪, ∖ and △, which are read from the left. The
          shortest expression comes from a search of every expression in order of length (each letter and operation counts one).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
