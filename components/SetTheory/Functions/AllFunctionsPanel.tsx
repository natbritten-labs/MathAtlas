'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { allFunctions, classify } from '@/lib/set-theory/functions';
import { bigToNumber, factorial, fallingFactorial, formatBig, functionCount, stirling2, surjectionCount } from '@/lib/set-theory/counting';
import { ArrowDiagram, defaultNames } from '../shared/ArrowDiagram';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Every function from A to B for small sizes, as a grid of thumbnails coloured by type, with the
 * counts from the formulas beside the counts in the grid. For bigger sizes only the exact counts and
 * a stacked bar of the four fractions.
 */

type Kind = 'bijection' | 'injection' | 'surjection' | 'neither';

const KIND_COLOUR: Record<Kind, string> = {
  bijection: INK.good,
  injection: INK.result,
  surjection: INK.c,
  neither: INK.universe,
};

const KIND_LABEL: Record<Kind, string> = {
  bijection: 'bijection',
  injection: 'injective only',
  surjection: 'surjective only',
  neither: 'neither',
};

function kindOf(f: readonly number[], m: number): Kind {
  const c = classify(f, m);
  return c.bijective ? 'bijection' : c.injective ? 'injection' : c.surjective ? 'surjection' : 'neither';
}

const GRID_MAX = 4;

export function AllFunctionsPanel() {
  const [n, setN] = useState(3);
  const [m, setM] = useState(3);
  const [filter, setFilter] = useState<Kind | 'all'>('all');
  const [picked, setPicked] = useState(15);

  const showGrid = n <= GRID_MAX && m <= GRID_MAX;
  const fns = useMemo(() => (showGrid ? allFunctions(n, m).map((f) => ({ f, kind: kindOf(f, m) })) : []), [n, m, showGrid]);

  const counts = useMemo(() => {
    const total = functionCount(n, m);
    const inj = fallingFactorial(m, n);
    const surj = surjectionCount(n, m);
    const bij = n === m ? factorial(n) : BigInt(0);
    return {
      total,
      inj,
      surj,
      bij,
      kinds: { bijection: bij, injection: inj - bij, surjection: surj - bij, neither: total - inj - surj + bij } as Record<Kind, bigint>,
    };
  }, [n, m]);

  const gridCounts = useMemo(() => {
    const c: Record<Kind, number> = { bijection: 0, injection: 0, surjection: 0, neither: 0 };
    for (const x of fns) c[x.kind]++;
    return c;
  }, [fns]);

  const shown = fns.map((x, i) => ({ ...x, i })).filter((x) => filter === 'all' || x.kind === filter);
  const sel = fns[Math.min(picked, fns.length - 1)];
  const cNames = defaultNames(1, m);
  const fmtF = (f: readonly number[]) => (f.length === 0 ? '∅' : `(${f.map((t) => cNames[t]).join(', ')})`);

  const totalNum = bigToNumber(counts.total);
  const kinds: Kind[] = ['bijection', 'injection', 'surjection', 'neither'];

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <CountRow label="All functions" formula={`m^n = ${m}^${n}`} value={counts.total} grid={showGrid ? fns.length : null} colour={INK.text} />
          <CountRow
            label="Injections"
            formula={n === 0 ? 'one, the empty function' : n > m ? 'm(m − 1)…: a factor 0 appears' : `m(m − 1)…(m − n + 1) = ${fallingText(m, n)}`}
            value={counts.inj}
            grid={showGrid ? gridCounts.bijection + gridCounts.injection : null}
            colour={INK.result}
          />
          <CountRow
            label="Surjections"
            formula={`m!·S(n, m) = ${m}!·${formatBig(stirling2(n, m))}`}
            value={counts.surj}
            grid={showGrid ? gridCounts.bijection + gridCounts.surjection : null}
            colour={INK.c}
          />
          <CountRow
            label="Bijections"
            formula={n === m ? `n! = ${n}!` : 'none: |A| ≠ |B|'}
            value={counts.bij}
            grid={showGrid ? gridCounts.bijection : null}
            colour={INK.good}
          />
        </div>

        {/* Stacked bar of the four kinds */}
        <div>
          <div className="flex h-5 w-full overflow-hidden rounded border" role="img" aria-label={barLabel(counts.kinds, totalNum)}>
            {totalNum > 0 &&
              kinds.map((k) => {
                const frac = bigToNumber(counts.kinds[k]) / totalNum;
                return frac > 0 ? <div key={k} style={{ width: `${frac * 100}%`, minWidth: 2, background: KIND_COLOUR[k] }} /> : null;
              })}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {kinds.map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: KIND_COLOUR[k] }} />
                {KIND_LABEL[k]}: {totalNum > 0 ? percent(bigToNumber(counts.kinds[k]) / totalNum) : '—'}
              </span>
            ))}
          </div>
        </div>

        {showGrid ? (
          fns.length === 0 ? (
            <p className="rounded-lg border p-4 text-sm text-muted-foreground">
              There are no functions from a non-empty set into ∅: every input needs an arrow and there is nowhere for it to land. So 0<sup>n</sup> = 0 for n ≥ 1.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
              <div className="max-h-[22rem] overflow-y-auto rounded-lg border p-2" role="group" aria-label={`All ${fns.length} functions from A to B`}>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(3.6rem,1fr))] gap-1.5">
                  {shown.map(({ f, kind, i }) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPicked(i)}
                      aria-label={`f = ${fmtF(f)}: ${KIND_LABEL[kind]}`}
                      aria-pressed={i === picked}
                      className="rounded-md border-2 p-0.5 transition-colors"
                      style={{ borderColor: i === picked ? '#f8fafc' : KIND_COLOUR[kind], background: `${KIND_COLOUR[kind]}1f` }}
                    >
                      <Thumb f={f} n={n} m={m} colour={KIND_COLOUR[kind]} />
                    </button>
                  ))}
                </div>
                {shown.length === 0 && <p className="p-3 text-sm text-muted-foreground">None of this kind for these sizes.</p>}
              </div>
              {sel && (
                <div className="space-y-2">
                  <ArrowDiagram
                    n={n}
                    m={m}
                    value={sel.f}
                    readOnly
                    highlight={{ ...autoHighlight(sel.f, m), image: true }}
                    ariaLabel="The chosen function, enlarged"
                  />
                  <div className="text-center text-sm">
                    <span className="font-mono">f = {fmtF(sel.f)}</span>{' '}
                    <span className="font-semibold" style={{ color: KIND_COLOUR[sel.kind] }}>
                      {KIND_LABEL[sel.kind]}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          <p className="rounded-lg border p-3 text-sm text-muted-foreground">
            Too many to draw ({formatBig(counts.total)} functions), so only the exact counts are shown. The grid of thumbnails appears when both sets have at most four
            elements.
          </p>
        )}
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size of A (n)" value={n} min={0} max={20} onValueChange={(x) => { setN(x); setPicked(0); }} tone="cyan" />
          <LabeledSlider label="Size of B (m)" value={m} min={0} max={20} onValueChange={(x) => { setM(x); setPicked(0); }} tone="amber" />
        </div>
        {showGrid && fns.length > 0 && (
          <OptionGroup
            aria-label="Show which functions"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'bijection', label: 'Bijections' },
              { value: 'injection', label: 'Injective only' },
              { value: 'surjection', label: 'Surjective only' },
              { value: 'neither', label: 'Neither' },
            ]}
          />
        )}
        <Legend>
          <Key colour={INK.good}>bijection</Key>
          <Key colour={INK.result}>injective, not surjective</Key>
          <Key colour={INK.c}>surjective, not injective</Key>
          <Key colour={INK.universe}>neither</Key>
        </Legend>
        <DemoNote>
          Each thumbnail is one function, A on the left of the thumbnail and B on its right, listed in dictionary order of (f(1), f(2), …). Tap one to see it enlarged
          with its image filled in blue. Counts are exact; “counted” is the number of thumbnails of that kind, which always agrees with the formula. S(n, m) is a
          Stirling number of the second kind.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function autoHighlight(f: readonly number[], m: number) {
  const c = classify(f, m);
  return { collision: c.collision, missed: c.missed };
}

function fallingText(m: number, n: number): string {
  if (n > 6) return `${m}·${m - 1}·…·${m - n + 1}`;
  return Array.from({ length: n }, (_, i) => String(m - i)).join('·');
}

function percent(x: number): string {
  if (x === 0) return '0 %';
  if (x < 0.0001) return '< 0.01 %';
  if (x > 0.9999 && x < 1) return '> 99.99 %';
  return `${(x * 100).toFixed(x < 0.1 ? 2 : 1)} %`;
}

function barLabel(kinds: Record<Kind, bigint>, total: number): string {
  if (total === 0) return 'No functions at all';
  return (['bijection', 'injection', 'surjection', 'neither'] as Kind[])
    .map((k) => `${KIND_LABEL[k]} ${percent(bigToNumber(kinds[k]) / total)}`)
    .join(', ');
}

function CountRow({ label, formula, value, grid, colour }: { label: string; formula: string; value: bigint; grid: number | null; colour: string }) {
  return (
    <div className="rounded-lg border p-2.5" style={{ borderLeft: `4px solid ${colour}` }}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{label}</span>
        <span className="break-all text-right font-mono font-bold tabular-nums">{formatBig(value)}</span>
      </div>
      <div className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span>
          <MathText>{formula}</MathText>
        </span>
        {grid !== null && <span className="whitespace-nowrap">counted: {grid}</span>}
      </div>
    </div>
  );
}

/** A tiny arrow diagram for the grid: dots for A and B, a line per arrow. */
function Thumb({ f, n, m, colour }: { f: readonly number[]; n: number; m: number; colour: string }) {
  const rows = Math.max(n, m, 1);
  const h = rows * 10 + 6;
  const y = (size: number, i: number) => 3 + ((rows - size) / 2) * 10 + i * 10 + 5;
  return (
    <svg viewBox={`0 0 40 ${h}`} className="block w-full" aria-hidden>
      {f.map((t, i) => (
        <line key={i} x1={9} y1={y(n, i)} x2={31} y2={y(m, t)} stroke={colour} strokeWidth={1.4} />
      ))}
      {Array.from({ length: n }, (_, i) => (
        <circle key={`a${i}`} cx={7} cy={y(n, i)} r={2.6} fill={INK.a} />
      ))}
      {Array.from({ length: m }, (_, i) => (
        <circle key={`b${i}`} cx={33} cy={y(m, i)} r={2.6} fill={INK.b} />
      ))}
    </svg>
  );
}
