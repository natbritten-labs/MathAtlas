'use client';

import React, { useMemo, useState } from 'react';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { factFrom, type Fact, knownFree, learn, runMachine } from '@/lib/schanuel/machine';
import { atomText, isAlgebraic, type Num, numText } from '@/lib/schanuel/tower';
import { ActionButton, Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, plural, pretty, readExact, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const TILES = ['1', 'i*pi', 'sqrt(2)', 'log(2)', 'log(3)', 'pi', 'e', 'log(pi)', 'e*log(pi)', 'log(6)'];
const LISTS = [
  { id: 'two', label: '1, iπ', list: ['1', 'i*pi'] },
  { id: 'log', label: '1, iπ, log π', list: ['1', 'i*pi', 'log(pi)'] },
  { id: 'five', label: '1, iπ, π, log π, e·log π', list: ['1', 'i*pi', 'pi', 'log(pi)', 'e*log(pi)'] },
  { id: 'old', label: '1, √2, √3', list: ['1', 'sqrt(2)', 'sqrt(3)'] },
  { id: 'same', label: 'log 2, log 3, log 6', list: ['log(2)', 'log(3)', 'log(6)'] },
  { id: 'gap', label: 'π', list: ['pi'] },
];
const MOST = 6;
const and = (words: readonly string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

function Card({ num, text, free }: { num: Num | null; text: string; free: boolean }) {
  const colour = !num ? INK.bad : isAlgebraic(num) ? INK.algebraic : free ? INK.free : INK.slate;
  return (
    <span className="flex min-h-11 w-full items-center justify-center rounded-md border-2 px-1.5 py-1 text-center text-sm font-semibold [overflow-wrap:anywhere]" style={{ borderColor: colour, color: colour, background: INK.panel }}>
      <span>{withMath(text)}</span>
    </span>
  );
}

/** Put numbers in. Out comes what Schanuel's conjecture forces, with the reason for every step. */
export function SchanuelMachine() {
  const [list, setList] = useState<readonly string[]>(LISTS[0].list);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const zs = useMemo(() => list.map((s) => readExact(s).num!), [list]);
  const r = useMemo(() => runMachine(zs, facts), [zs, facts]);
  const n = list.length;
  const complete = r.entries.every((x) => x.e);
  const rank = r.rank.rank;
  const least = Math.min(rank, r.most);
  const atoms = r.atoms.map((a) => atomText(a));
  const fact = factFrom(r);
  const carried = !!fact && learn(facts, fact).length === facts.length && learn(facts, fact).every((f, i) => f === facts[i]);
  const ground = r.classical ? 'classical' : 'schanuel';
  const isFree = (x: Num) => r.settled || knownFree(x, facts) !== null;
  const put = (s: string) => {
    const read = readExact(s);
    if (!read.num) return setError(read.error);
    if (list.length >= MOST) return setError(`The machine takes ${MOST} numbers at most`);
    setList([...list, s]);
    setTyped('');
    setError(null);
  };
  const slot = (k: number) => (k < least ? INK.input : k < r.most ? 'repeating-linear-gradient(45deg, rgba(251,191,36,0.75) 0 5px, rgba(251,191,36,0.2) 5px 10px)' : INK.faint);
  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
          {r.entries.map((x, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <Card num={x.z} text={numText(x.z)} free={isFree(x.z)} />
              <span className="text-xs" style={{ color: INK.dim }} aria-hidden>↓ exp</span>
              <Card num={x.e} text={x.e ? numText(x.e) : 'no exact form'} free={!!x.e && isFree(x.e)} />
              <button type="button" className="min-h-8 px-2 text-xs underline-offset-2 hover:underline" style={{ color: INK.dim }} aria-label={`Remove ${pretty(list[i])}`} onClick={() => setList(list.filter((_, k) => k !== i))}>remove</button>
            </div>
          ))}
          {!n && <p className="col-span-full py-8 text-center text-sm" style={{ color: INK.dim }}>Put a number into the machine.</p>}
        </div>
        <div className="mt-3 flex gap-1" role="img" aria-label={`Of ${2 * n} numbers at least ${least} and at most ${r.most} are free`}>
          {Array.from({ length: Math.max(1, 2 * n) }, (_, k) => <span key={k} className="h-6 flex-1 rounded-sm" style={{ background: n ? slot(k) : INK.faint }} />)}
        </div>
        <p className="mt-1 text-sm" style={{ color: INK.text }}>
          {!n ? 'An empty list says nothing.' : !complete ? `At least ${least} of the ${2 * n} numbers ${least === 1 ? 'is' : 'are'} free${r.classical ? '' : ', if the conjecture is true'}` : `${r.classical || !atoms.length ? '' : 'If the conjecture is true: '}${least === r.most ? `exactly ${least} of the ${2 * n} numbers ${least === 1 ? 'is' : 'are'} free` : `at least ${least} and at most ${r.most} of the ${2 * n} numbers are free`}`.replace(/^[ae]/, (c) => c.toUpperCase())}
        </p>
        <Key items={[[INK.algebraic, 'algebraic'], [INK.free, r.settled && !r.classical ? 'transcendental, if the conjecture is true' : 'transcendental'], [INK.slate, 'not settled'], [INK.input, 'forced to be free']]} />
      </Board>
      <DemoControls>
        <Chips label="Lists to try" options={LISTS.map((l) => ({ value: l.id, label: l.label }))} value={LISTS.find((l) => l.list.join() === list.join())?.id} onPick={(id) => (setList(LISTS.find((l) => l.id === id)!.list), setError(null))} />
        <form className="flex items-end gap-2" onSubmit={(e) => (e.preventDefault(), put(typed))}>
          <div className="min-w-0 flex-1"><TextField label="Put in your own number, such as e^2 + log(5)" value={typed} maxLength={60} onChange={(t) => (setTyped(t), setError(null))} error={error?.replace(/\.$/, '')} /></div>
          <ActionButton onClick={() => put(typed)} disabled={!typed.trim() || n >= MOST}>Add</ActionButton>
        </form>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Add a number">
          {TILES.map((t) => <button key={t} type="button" disabled={n >= MOST} onClick={() => put(t)} className="min-h-8 rounded-md border px-2.5 py-1 text-xs hover:bg-muted disabled:opacity-40">+ {withMath(pretty(t))}</button>)}
        </div>
        {n > 0 && (
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>
              <b>Rank.</b> {rank === n ? (n === 1 ? 'The number is not 0' : `${n === 2 ? 'Both' : `All ${n}`} numbers are independent over the fractions${r.rankGround === 'schanuel' ? ', granting the results kept from the conjecture' : ''}`) : rank === r.rank.most ? `Only ${rank} of the ${n} numbers ${rank === 1 ? 'is' : 'are'} independent over the fractions` : `At least ${rank} of the ${n} numbers ${rank === 1 ? 'is' : 'are'} independent over the fractions. More may be, but nothing the machine knows settles it`}.
              {r.rank.cuts.length > 0 && n > 1 && (
                <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  {r.rank.cuts.map((c, i) => <li key={i}>{withMath(c.text)}.</li>)}
                </ul>
              )}
            </li>
            <li><b>Conjecture.</b> {r.classical ? 'So' : 'If it is true,'} at least {rank} of the {2 * n} numbers {rank === 1 ? 'is' : 'are'} free.</li>
            <li>
              <b>Limit.</b>{' '}
              {!complete ? 'One exponential has no exact form here, so the upper limit is not reliable. The machine stops.' : atoms.length === 0 ? 'Everything here is algebraic.' : <>Everything is built from algebraic numbers together with {withMath(and(atoms))}, so at most {r.most} can be free.</>}
            </li>
          </ol>
        )}
        <DemoCallout>
          {!n ? (
            <>The machine needs at least one number.</>
          ) : !complete ? (
            <><Verdict good={null}>No conclusion.</Verdict> Take out the number whose exponential has no exact form.</>
          ) : r.settled ? (
            <>
              <Verdict good>The two limits meet.</Verdict> {ground === 'classical' ? '' : 'If the conjecture is true, '}{withMath(and(atoms))} {atoms.length === 1 ? 'is transcendental' : 'are algebraically independent'}.{' '}
              {ground === 'classical' ? <>This much is an older theorem ({r.classical}).</> : <>No older theorem that the machine knows gives this.</>}
            </>
          ) : atoms.length === 0 ? (
            <>e<sup>0</sup> = 1, so 0 is the one algebraic number with an algebraic exponential. The conjecture says nothing about it.</>
          ) : (
            <><Verdict good={null}>A gap is left.</Verdict> {r.rank.rank < r.rank.most ? 'The machine cannot prove that the list is independent. Results carried over from a smaller list may help.' : 'The conjecture gives only a lower limit. Another list may say more.'}</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setFacts(learn(facts, fact))} disabled={!fact || carried}>{carried ? 'Result kept' : 'Keep this result'}</ActionButton>
          {facts.length > 0 && <ActionButton onClick={() => setFacts([])}>Forget all results</ActionButton>}
        </div>
        {facts.length > 0 && (
          <div className="text-sm">
            <p className="text-xs text-muted-foreground">{plural(facts.length, 'result')} the machine may use:</p>
            <ul className="list-disc pl-5">
              {facts.map((f, i) => <li key={i}>{withMath(and(f.atoms.map((a) => atomText(a))))} {f.atoms.length === 1 ? 'is transcendental' : 'are algebraically independent'} <span className="text-muted-foreground">({f.ground === 'classical' ? 'theorem' : 'if the conjecture is true'})</span></li>)}
            </ul>
          </div>
        )}
        <DemoNote>Try 1, iπ and keep the result. Then run 1, iπ, log π, keep that, and run the list of five. The machine works with exact forms, never with decimals. It knows the theorems of Lindemann, Weierstrass, Gelfond, Schneider, Baker and Nesterenko, in the forms that it can use.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
