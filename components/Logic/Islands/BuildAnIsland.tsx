'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { fits, sayClaim, worlds, type Claim, type Island } from '@/lib/logic/islands';
import { Board, Caption, INK, Key, listed, plural } from '../shared/kit';
import { Bubble, NAMES, Person, describeWorld, kindInk } from './people';

function claims(people: number, me: number): Claim[] {
  const others = Array.from({ length: people }, (_, i) => i).filter((i) => i !== me);
  return [
    ...others.map((who): Claim => ({ k: 'is', who, honest: true })),
    ...others.map((who): Claim => ({ k: 'is', who, honest: false })),
    ...others.map((b): Claim => ({ k: 'same', a: me, b })),
    ...others.map((b): Claim => ({ k: 'differ', a: me, b })),
    { k: 'is', who: me, honest: true },
    { k: 'is', who: me, honest: false },
    { k: 'count', test: 'exactly', n: 1, honest: true },
    { k: 'count', test: 'exactly', n: 2, honest: true },
    { k: 'count', test: 'atLeast', n: 1, honest: false },
    { k: 'count', test: 'atMost', n: 1, honest: true },
    { k: 'count', test: 'exactly', n: 0, honest: true },
    { k: 'parity', even: true },
  ];
}
const START: (Claim | null)[] = [{ k: 'is', who: 1, honest: false }, { k: 'is', who: 2, honest: false }, { k: 'count', test: 'exactly', n: 1, honest: true }, null];

export function BuildAnIsland() {
  const [people, setPeople] = useState(3);
  const [says, setSays] = useState<(Claim | null)[]>(START);
  const [look, setLook] = useState<number | null>(null);
  const isl: Island = useMemo(() => ({ people, says: says.slice(0, people) }), [people, says]);
  const good = worlds(isl);
  const w = look !== null && look < 1 << people ? look : null;
  const resize = (n: number) => {
    setPeople(n);
    setLook(null);
    // Keep only words that still make sense among n people.
    setSays(says.map((c, i) => (c && i < n && !claims(n, i).some((d) => JSON.stringify(d) === JSON.stringify(c)) ? null : c)));
  };
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Caption>Put words in their mouths.</Caption>
            <ul className="mt-2 space-y-2">
              {isl.says.map((c, i) => {
                const options = claims(people, i);
                const h = w === null ? undefined : ((w >> i) & 1) === 1;
                const off = w !== null && !fits(isl, w, i);
                return (
                  <li key={i} className="flex items-center gap-2">
                    <div className="w-[72px] shrink-0 text-center"><span className="flex justify-center"><Person i={i} h={h} size={56} /></span><span className="text-xs font-semibold">{NAMES[i]}</span></div>
                    <Bubble bad={off}>
                      <select aria-label={`What ${NAMES[i]} says`} className="w-full rounded border border-white/20 bg-[#0a0a1a] px-1 py-1.5 text-base sm:text-sm" value={c ? options.findIndex((d) => JSON.stringify(d) === JSON.stringify(c)) : -1} onChange={(e) => setSays(says.map((d, j) => (j === i ? (options[+e.target.value] ?? null) : d)))}>
                        <option value={-1}>(says nothing)</option>
                        {options.map((d, j) => <option key={j} value={j}>{((t) => t[0].toUpperCase() + t.slice(1))(sayClaim(d, NAMES, i))}</option>)}
                      </select>
                      {off && <span className="mt-1 block text-xs" style={{ color: INK.bad }}>✕ {h ? 'an honest person would not say this here' : 'a liar would not say this here'}</span>}
                    </Bubble>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <Caption>Every way to sort them. Each bar shows whose words fit. A world survives when all of them do. Press one to look inside.</Caption>
            <div className={`mt-2 grid gap-2 ${people === 4 ? 'grid-cols-4' : people === 2 ? 'grid-cols-2' : 'grid-cols-4 md:grid-cols-2 lg:grid-cols-4'}`}>
              {Array.from({ length: 1 << people }, (_, x) => {
                const alive = good.includes(x);
                return (
                  <button key={x} type="button" aria-pressed={w === x} aria-label={`${describeWorld(x, isl)}: ${alive ? 'fits' : 'ruled out'}`} onClick={() => setLook(w === x ? null : x)} className="rounded-lg p-1.5 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: alive ? 'rgba(52,211,153,0.16)' : INK.panel, border: `2px solid ${w === x ? INK.picked : alive ? INK.good : 'transparent'}`, opacity: alive || w === x ? 1 : 0.62 }}>
                    <span className="flex justify-center gap-0.5">
                      {isl.says.map((_, i) => {
                        const h = ((x >> i) & 1) === 1;
                        return <span key={i} className="flex h-5 w-4 items-center justify-center rounded-sm text-[11px] font-bold" style={{ background: h ? kindInk(true) : 'transparent', color: h ? INK.background : kindInk(false), border: `1.5px solid ${kindInk(h)}` }}>{h ? 'H' : 'L'}</span>;
                      })}
                    </span>
                    <span className="mt-1.5 flex justify-center gap-0.5">{isl.says.map((_, i) => <span key={i} className="h-1.5 w-4 rounded-full" style={{ background: fits(isl, x, i) ? INK.good : INK.bad }} />)}</span>
                    <span className="mt-1 block text-[11px]" style={{ color: alive ? INK.good : INK.dim }}>{alive ? '✓ fits' : '✕'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <Key items={[[INK.yes, 'H: honest'], [INK.no, 'L: liar'], [INK.good, 'these words fit that world'], [INK.bad, 'they do not']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Number of people" value={people} onValueChange={resize} options={[2, 3, 4].map((n) => ({ value: n, label: `${n} people` }))} />
          <ActionButton onClick={() => { setSays([null, null, null, null]); setLook(null); }}>Silence everyone</ActionButton>
        </div>
        <DemoCallout tone={good.length === 1 ? 'emerald' : good.length === 0 ? 'rose' : undefined}>
          {good.length === 0 ? (
            <>No world fits. {listed(isl.says.flatMap((c, i) => (c ? [NAMES[i]] : [])))} could not all have said these things, whoever is honest. {isl.says.some((c, i) => c?.k === 'is' && c.who === i && !c.honest) ? '“I am a liar” alone is enough to break an island.' : ''}</>
          ) : good.length === 1 ? (
            <>One world is left, so you have made a proper puzzle: {describeWorld(good[0], isl)}.</>
          ) : (
            <>{good.length} worlds fit, so nobody could solve this for certain yet. {isl.says.some((c) => !c) ? 'Someone is still silent. ' : ''}{Array.from({ length: people }, (_, i) => i).some((i) => good.every((x) => ((x >> i) & 1) === ((good[0] >> i) & 1))) ? `But ${listed(Array.from({ length: people }, (_, i) => i).filter((i) => good.every((x) => ((x >> i) & 1) === ((good[0] >> i) & 1))).map((i) => `${NAMES[i]} is ${(good[0] >> i) & 1 ? 'honest' : 'a liar'}`))} in all of them.` : 'Nobody is settled.'}</>
          )}
        </DemoCallout>
        <DemoNote>Saying “I am honest” rules out nothing, since both kinds would say it. {plural(1 << people, 'world')} to check, with {plural(isl.says.filter(Boolean).length, 'statement')} each.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
