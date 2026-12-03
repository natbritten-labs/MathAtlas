'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { formatBig, functionCount } from '@/lib/set-theory/counting';
import { asFunction, emptyRelation } from '@/lib/set-theory/relations';
import { elementNames, formatRoster, relationCount, rowDefects } from '@/lib/set-theory/products';
import { ArrowDiagram } from '../shared/ArrowDiagram';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { RelationGrid } from './RelationGrid';

/**
 * Demo 3, first view: a relation from A to B as a grid of toggles. It is a function exactly when every
 * row has one filled cell; rows with none or with two or more are tinted rose and named. When it is a
 * function, the same function appears as an arrow diagram beside the grid, and drawing arrows there
 * moves the dots in the grid.
 */

/** First paint: c has two partners, so the verdict is "not a function" with a reason to fix. */
function start(): boolean[][] {
  const r = emptyRelation(4, 3);
  r[0][0] = true;
  r[1][2] = true;
  r[2][0] = true;
  r[2][1] = true;
  r[3][1] = true;
  return r;
}

const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function FiniteRelationPanel() {
  const [n, setN] = useState(4);
  const [m, setM] = useState(3);
  const [rel, setRel] = useState<boolean[][]>(start);

  const aNames = useMemo(() => elementNames('letters', n), [n]);
  const bNames = useMemo(() => elementNames('numbers', m), [m]);
  const defects = useMemo(() => rowDefects(rel), [rel]);
  const f = useMemo(() => asFunction(rel), [rel]);

  const resize = (nn: number, mm: number) => {
    setRel((old) => Array.from({ length: nn }, (_, a) => Array.from({ length: mm }, (_, b) => !!old[a]?.[b])));
    setN(nn);
    setM(mm);
  };

  const toggle = (a: number, b: number) => setRel((old) => old.map((row, i) => (i === a ? row.map((x, j) => (j === b ? !x : x)) : row)));

  const bad = new Set([...defects.none, ...defects.several]);
  const rowEnd = (a: number) => {
    const k = rel[a].filter(Boolean).length;
    if (k === 1)
      return (
        <span style={{ color: INK.good }} className="font-mono">
          one ✓
        </span>
      );
    return (
      <span style={{ color: INK.bad }} className="font-mono">
        {k === 0 ? 'none' : `${k} partners`}
      </span>
    );
  };

  const reasons: string[] = [];
  if (defects.none.length)
    reasons.push(`${list(defects.none.map((a) => aNames[a]))} ${defects.none.length === 1 ? 'has' : 'have'} no partner, so f(${aNames[defects.none[0]]}) would be undefined`);
  if (defects.several.length)
    reasons.push(
      `${list(defects.several.map((a) => aNames[a]))} ${defects.several.length === 1 ? 'has' : 'have'} more than one partner, so f(${aNames[defects.several[0]]}) would be ambiguous`,
    );

  const fromFunction = (g: readonly (number | null)[]) =>
    setRel(Array.from({ length: n }, (_, a) => Array.from({ length: m }, (_, b) => g[a] === b)));

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-2 md:p-4">
        <div className="min-w-0 space-y-2">
          <div className="text-xs text-muted-foreground">Tap cells: each row needs exactly one dot</div>
          <RelationGrid
            value={rel}
            rowNames={aNames}
            colNames={bNames}
            rowSet="A"
            colSet="B"
            onToggle={toggle}
            rowTone={(a) => (bad.has(a) ? 'bad' : null)}
            rowEnd={rowEnd}
            ariaLabel="A relation from A to B as a grid; tap a cell to add or remove that pair"
          />
          <div className="break-words font-mono text-xs">
            R = <span style={{ color: INK.result }}>{formatRoster(rel, aNames, bNames)}</span>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          {f ? (
            <>
              <div className="text-xs text-muted-foreground">A function, so here is its arrow diagram (draw here too: the grid follows)</div>
              <ArrowDiagram
                n={n}
                m={m}
                value={f}
                onChange={fromFunction}
                domainNames={aNames}
                codomainNames={bNames}
                ariaLabel="The relation drawn as a function from A to B"
              />
              <div className="font-mono text-xs">
                {f.map((t, i) => (
                  <span key={i} className="mr-3 inline-block">
                    f(<span style={{ color: INK.a }}>{aNames[i]}</span>) = <span style={{ color: INK.b }}>{bNames[t]}</span>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-[10rem] items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              No arrow diagram yet: a function draws exactly one arrow from each element of A. Fix the rose rows and it appears here.
            </div>
          )}
        </div>
      </div>
      <div className="px-3 pb-3 md:px-4 md:pb-4">
        <DemoCallout tone={f ? 'emerald' : 'rose'}>
          {f ? `A function from A to B: every element of A has exactly one partner in B.` : `Not a function: ${reasons.join('; ')}.`}
        </DemoCallout>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size of A" value={n} min={1} max={6} onValueChange={(x) => resize(x, m)} tone="cyan" />
          <LabeledSlider label="Size of B" value={m} min={1} max={6} onValueChange={(x) => resize(n, x)} tone="amber" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRel(Array.from({ length: n }, (_, a) => Array.from({ length: m }, (_, b) => b === a % m)))}>
            Make it a function
          </ActionButton>
          <ActionButton onClick={() => setRel(emptyRelation(n, m))}>Empty relation</ActionButton>
          <ActionButton onClick={() => setRel(Array.from({ length: n }, () => new Array<boolean>(m).fill(true)))}>Every pair</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={formatBig(relationCount(n, m))} label={`relations from A to B (2^${n * m})`} />
          <DemoStat value={formatBig(functionCount(n, m))} label={`of them functions (${m}^${n}: one choice of partner per row)`} />
        </div>
        <Legend>
          <Key colour={INK.a}>A (rows, the inputs)</Key>
          <Key colour={INK.b}>B (columns, the outputs)</Key>
          <Key colour={INK.bad}>row with no partner, or several</Key>
        </Legend>
        <DemoNote>
          This is the vertical line test turned on its side: in the grid the inputs run down the rows, so a function has one dot per row. B may have columns with no
          dot, or with several: that is allowed, and it is exactly what the words injective and surjective describe.
        </DemoNote>
      </DemoControls>
    </>
  );
}
