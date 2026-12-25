'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, Board, Caption, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, plural, readExact, Stat, withMath } from '../shared/Kit';
import { freeAtMost, rationalRank } from '@/lib/schanuel/machine';
import { INK } from '../shared/palette';

const CARDS = [
  { s: 'pi', t: 'π' }, { s: '2*pi', t: '2π' }, { s: 'pi^2', t: 'π^2' }, { s: 'pi^3', t: 'π^3' },
  { s: '1/pi', t: '1/π' }, { s: 'pi+1', t: 'π + 1' }, { s: 'sqrt(2)*pi', t: '√2·π' }, { s: '1', t: '1' },
  { s: '3/4', t: '3/4' }, { s: 'sqrt(2)', t: '√2' }, { s: 'sqrt(3)', t: '√3' }, { s: 'pi^2-5*pi', t: 'π^2 − 5π' },
] as const;
const NUMS = CARDS.map((c) => readExact(c.s).num!);

/** "2·π − 2π = 0" for whole-number weights, the first one positive. */
function linkText(weights: readonly bigint[], names: readonly string[]): string {
  const terms = weights.map((v, i) => ({ v: Number(v), t: names[i] })).filter((x) => x.v);
  const flip = terms[0].v < 0 ? -1 : 1;
  return `${terms.map(({ v, t }, i) => {
    const w = v * flip;
    const wide = / /.test(t) || t.includes('/');
    return `${w < 0 ? ' − ' : i ? ' + ' : ''}${Math.abs(w) === 1 ? '' : `${Math.abs(w)}·`}${wide ? `(${t})` : t}`;
  }).join('')} = 0`;
}

/** Two ways of counting the same list: with fraction-weighted sums, and with polynomials. */
export function TwoMeters() {
  const [on, setOn] = useState<number[]>([0, 1, 2, 7, 9]);
  const picked = useMemo(() => [...on].sort((a, b) => a - b), [on]);
  const list = useMemo(() => picked.map((i) => NUMS[i]), [picked]);
  const report = useMemo(() => (list.length ? rationalRank(list) : null), [list]);
  const rank = report?.rank ?? 0;
  const links = (report?.relations ?? []).map((m) => linkText(m, picked.map((i) => CARDS[i].t)));
  // Everything here is built from π and square roots, and π is transcendental, so the upper limit is the exact count.
  const free = useMemo(() => (list.length ? freeAtMost(list) : 0), [list]);
  const n = list.length;
  const meter = (value: number, colour: string, name: string) => (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span>{name}</span><span className="font-mono text-base font-bold" style={{ color: colour }}>{value}</span></div>
      <div className="flex gap-1" role="img" aria-label={`${name}: ${value} of ${n}`}>
        {Array.from({ length: Math.max(1, n) }, (_, k) => <span key={k} className="h-5 flex-1 rounded-sm transition-colors" style={{ background: k < value ? colour : INK.faint }} />)}
      </div>
    </div>
  );
  return (
    <DemoFrame>
      <Board>
        <Caption>Press a number to put it on the list or take it off.</Caption>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6" role="group" aria-label="Numbers">
          {CARDS.map((c, i) => {
            const active = on.includes(i);
            return (
              <button key={c.s} type="button" aria-pressed={active} aria-label={c.t} onClick={() => setOn(active ? on.filter((k) => k !== i) : [...on, i])} className="flex min-h-11 items-center justify-center rounded-md border px-1 text-base" style={{ background: active ? INK.input : INK.panel, color: active ? INK.background : INK.text, borderColor: active ? INK.input : INK.faint, fontWeight: active ? 700 : 400 }}>
                <span>{withMath(c.t)}</span>
              </button>
            );
          })}
        </div>
        {meter(rank, INK.algebraic, 'Independent for sums')}
        {meter(free, INK.free, 'Free for polynomials')}
        {n > 0 && (
          <p className="min-h-10 text-sm" style={{ color: INK.text }}>
            {links.length ? <>Sums that are 0: {links.map((l, i) => <React.Fragment key={l}>{i ? '; ' : ''}<span className="whitespace-nowrap" style={{ color: INK.algebraic }}>{withMath(l)}</span></React.Fragment>)}</> : <>No sum of these with fractions as weights is 0, unless every weight is 0.</>}
          </p>
        )}
        <Key items={[[INK.algebraic, 'no fraction-weighted sum is 0'], [INK.free, 'no polynomial link at all']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOn([0, 2, 3])}>Powers of π</ActionButton>
          <ActionButton onClick={() => setOn([7, 9, 10])}>Square roots</ActionButton>
          <ActionButton onClick={() => setOn(CARDS.map((_, i) => i))}>Everything</ActionButton>
          <ActionButton onClick={() => setOn([])} disabled={!n}>Clear</ActionButton>
        </div>
        <Stat value={`${n}`} label={n === 1 ? 'number on the list' : 'numbers on the list'} />
        <DemoCallout>
          {n === 0 ? (
            <>An empty list has nothing to count.</>
          ) : rank === free && free === 1 ? (
            <>Both meters read 1. {n === 1 ? 'The number is transcendental and not 0.' : 'Everything on the list is a fraction times one transcendental number.'}</>
          ) : free === 0 ? (
            <>All these numbers are algebraic, so none is free, however many of them are independent for sums. The first meter reads {rank}.</>
          ) : (
            <>For sums, {plural(rank, 'number')} on the list {rank === 1 ? 'is' : 'are'} independent. But everything here is built from π and algebraic numbers. Tell me π and I can work out the rest, so only {free} is free.</>
          )}{' '}
          {n > 0 && rank > free ? 'The first meter can run far ahead of the second.' : ''}
        </DemoCallout>
        <DemoNote>The first count is called the rational rank, and the second is the transcendence degree. Schanuel’s conjecture links the two, but only when you add the exponentials to the list.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
