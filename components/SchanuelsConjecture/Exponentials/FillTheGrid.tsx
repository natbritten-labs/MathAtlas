'use client';

import React, { useMemo } from 'react';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { askAbout, rationalRank } from '@/lib/schanuel/machine';
import { exp, isAlgebraic, mul, type Num, numText } from '@/lib/schanuel/tower';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, plural, readExact, Stat, useList, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

// Two rows, then two or three columns; an empty third column makes the grid 2 by 2.
const SETS = [
  { label: '2^t, 3^t and 5^t', list: ['1', 'sqrt(2)', 'log(2)', 'log(3)', 'log(5)'] },
  { label: 'powers of 2', list: ['log(2)', 'sqrt(2)*log(2)', '1', 'sqrt(2)', 'sqrt(3)'] },
  { label: 'with π', list: ['1', 'pi', 'log(2)', 'log(3)', 'i*pi'] },
  { label: 'two by two', list: ['1', 'pi', 'log(2)', 'log(3)', ''] },
  { label: 'a dependent list', list: ['1', '2', 'log(2)', 'log(3)', 'log(5)'] },
];
const COLOUR = { algebraic: INK.algebraic, classical: INK.free, schanuel: INK.input, unknown: INK.slate } as const;

/** Multiply every row number by every column number, take exponentials, and ask how many can be algebraic. */
export function FillTheGrid() {
  const [list, edit, setAll] = useList(SETS[0].list);
  const wide = list[4].trim() !== '';
  const read = list.map((s, i) => (i === 4 && !wide ? null : readExact(s)));
  const ok = read.every((r) => !r || r.num);
  const key = list.join('|');
  const result = useMemo(() => {
    if (!ok) return null;
    const nums = read.map((r) => r?.num ?? null);
    const rows = nums.slice(0, 2) as Num[];
    const columns = nums.slice(2).filter((x): x is Num => !!x);
    const cells = rows.map((x) => columns.map((y) => {
      try {
        const v = exp(mul(x, y));
        return { text: numText(v), kind: isAlgebraic(v) ? ('algebraic' as const) : askAbout(v).kind };
      } catch {
        return { text: '?', kind: 'unknown' as const };
      }
    }));
    return { cells, a: rationalRank(rows), b: rationalRank(columns), columns: columns.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ok]);
  const flat = result?.cells.flat() ?? [];
  const count = (k: string) => flat.filter((c) => c.kind === k).length;
  const full = result ? result.a.rank === 2 && result.b.rank === result.columns : false;
  const dependent = result ? result.a.most < 2 || result.b.most < result.columns : false;
  const [alg, old] = [count('algebraic'), count('classical')];
  const field = (i: number, label: string) => <TextField key={i} label={label} value={list[i]} maxLength={40} onChange={(t) => edit(i, t)} error={read[i]?.error?.replace(/\.$/, '')} />;
  const head = (i: number) => <span className="flex min-w-0 items-center justify-center text-sm font-semibold [overflow-wrap:anywhere]" style={{ color: INK.text }}>{read[i]?.num ? withMath(numText(read[i]!.num!)) : '?'}</span>;
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-2" style={{ gridTemplateColumns: `minmax(3.2rem,auto) repeat(${wide ? 3 : 2}, minmax(0,1fr))` }}>
          <span className="flex items-center justify-center text-xs" style={{ color: INK.dim }}>x \ y</span>
          {[2, 3, ...(wide ? [4] : [])].map((i) => <React.Fragment key={i}>{head(i)}</React.Fragment>)}
          {[0, 1].map((r) => (
            <React.Fragment key={r}>
              {head(r)}
              {(result?.cells[r] ?? Array.from({ length: wide ? 3 : 2 }, () => ({ text: '…', kind: 'unknown' as const }))).map((c, k) => (
                <span key={k} className="flex min-h-20 min-w-0 items-center justify-center rounded-lg border-2 px-1 text-center text-base font-semibold [overflow-wrap:anywhere]" style={{ borderColor: COLOUR[c.kind], color: COLOUR[c.kind], background: INK.panel }}><span>{withMath(c.text)}</span></span>
              ))}
            </React.Fragment>
          ))}
        </div>
        <Key items={[[INK.algebraic, 'algebraic'], [INK.free, 'transcendental, older theorem'], [INK.input, 'transcendental if Schanuel holds'], [INK.slate, 'not settled here']]} />
      </Board>
      <DemoControls>
        <Chips label="Grids to try" options={SETS.map((s, i) => ({ value: i, label: s.label }))} value={SETS.findIndex((s) => s.list.join('|') === key)} onPick={(i) => setAll(SETS[i].list)} />
        <div className="grid grid-cols-2 gap-3">{field(0, 'First x')}{field(1, 'Second x')}</div>
        <div className="grid grid-cols-3 gap-3">{field(2, 'First y')}{field(3, 'Second y')}{field(4, 'Third y')}</div>
        <Stat value={result ? `${alg} of ${flat.length}` : '…'} label={alg === 1 ? 'entry is algebraic' : 'entries are algebraic'} />
        <DemoCallout>
          {!result ? (
            <>One of the numbers cannot be read yet.</>
          ) : dependent ? (
            <><Verdict good={null}>No theorem here.</Verdict> The {result.a.most < 2 ? 'x numbers' : 'y numbers'} are tied together by a sum with fractions, so nothing is promised. {alg === flat.length ? 'In fact every entry is algebraic.' : ''}</>
          ) : !full ? (
            <><Verdict good={null}>Not settled.</Verdict> The page cannot prove that these numbers are independent over the fractions, so it cannot apply a theorem.</>
          ) : wide ? (
            <><Verdict good>The six exponentials theorem applies.</Verdict> At least one of the six entries must be transcendental. {old > 0 ? `Here ${plural(old, 'entry', 'entries')} ${old === 1 ? 'is' : 'are'} known to be, one at a time.` : 'It does not say which, and no older theorem settles a single entry here.'}</>
          ) : (
            <><Verdict good={null}>Four entries are too few for the theorem.</Verdict> The conjecture says that at least one is transcendental. {old > 0 ? 'Here an older theorem happens to settle one of them.' : 'Here no older theorem on this page gives even one. It follows from Schanuel.'}</>
          )}
        </DemoCallout>
        <DemoNote>Each entry is e<sup>xy</sup>. See how many algebraic entries you can get while both lists stay independent. Clear the third y for a grid of four.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
