'use client';

import React, { useMemo, useState } from 'react';
import { MAP, reach } from '@/lib/schanuel/status';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, OptionGroup, plural, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const [W, H] = [80, 50];
/** Which statement gives which. Suppose one is true, or false, and see how far that travels. */
export function ImplicationMap() {
  const [picked, setPicked] = useState('schanuel');
  const [truth, setTruth] = useState<'true' | 'false'>('true');
  const up = truth === 'false';
  const lit = useMemo(() => reach(picked, up), [picked, up]);
  const at = (id: string) => MAP.find((s) => s.id === id)!;
  const me = at(picked);
  const others = MAP.filter((s) => lit.has(s.id));
  const older = others.filter((s) => s.proved).length;
  const color = up ? INK.bad : INK.good;
  const inside = (id: string) => id === picked || lit.has(id);
  const both = others.length === 2 ? 'Both' : 'All';
  return (
    <DemoFrame>
      <Board>
        <div className="relative mx-auto aspect-[360/424] w-full max-w-[36rem]">
          <svg viewBox="0 0 360 424" className="absolute inset-0 h-full w-full" aria-hidden="true">
            {MAP.flatMap((s) => s.gives.map((g) => {
              const t = at(g);
              const on = inside(s.id) && inside(g);
              const d = s.y === t.y ? `M${s.x} ${s.y} H${t.x}` : `M${s.x} ${s.y + H / 2} C${s.x} ${s.y + 62} ${t.x} ${t.y - 62} ${t.x} ${t.y - H / 2}`;
              return <path key={`${s.id}-${g}`} d={d} fill="none" stroke={on ? color : INK.slate} strokeWidth={on ? 2.5 : 1} opacity={on ? 1 : 0.45} />;
            }))}
          </svg>
          {MAP.map((s) => {
            const on = lit.has(s.id);
            const self = s.id === picked;
            return (
              <button key={s.id} type="button" aria-pressed={self} onClick={() => setPicked(s.id)} className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border-2 p-0.5 text-center text-[11px] leading-tight transition-colors duration-300 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-violet-300 sm:text-sm" style={{ left: `${(s.x / 360) * 100}%`, top: `${(s.y / 424) * 100}%`, width: `${((s.id === 'schanuel' ? 118 : W) / 360) * 100}%`, height: `${(H / 424) * 100}%`, borderStyle: s.proved ? 'solid' : 'dashed', borderColor: self ? INK.input : on ? color : INK.slate, background: self ? '#4c1d95' : on ? (up ? '#5b1a2b' : '#0d4a3a') : '#1b2033', color: INK.white, transitionDelay: `${(lit.get(s.id) ?? 0) * 140}ms` }}>
                <span>{withMath(s.title)}</span>
              </button>
            );
          })}
        </div>
        <Key items={[[INK.input, 'your assumption'], [color, up ? 'would be false too' : 'would be true too']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Suppose it is" value={truth} onValueChange={setTruth} options={[{ value: 'true', label: 'Suppose it is true' }, { value: 'false', label: 'Suppose it is false' }]} />
        <DemoCallout>
          {up ? (
            me.proved ? <><Verdict good={false}>It can’t be false.</Verdict> There is an accepted proof. If it did fail, {others.length ? <>so would every statement that leads here: {others.length} on this map.</> : <>nothing else on this map would fall.</>}</>
            : others.length ? <><Verdict good={false}>{plural(others.length, 'other statement falls', 'other statements fall')}.</Verdict> A statement that implies something false is false itself. So one counterexample here would also refute everything lit here.</>
            : <><Verdict good={null}>Nothing else falls.</Verdict> No other statement on the map implies this one. The ones that follow from it could still be true for other reasons.</>
          ) : others.length === 0 ? (
            <><Verdict good={null}>Nothing more on this map.</Verdict> This statement is the end of a chain. {me.proved ? 'It has an accepted proof.' : 'It has no refereed proof.'}</>
          ) : (
            <><Verdict good>{plural(others.length, 'other statement follows', 'other statements follow')}.</Verdict> {older === others.length ? others.length === 1 ? 'It has an accepted proof of its own.' : `${both} of them have accepted proofs of their own.` : older === 0 ? 'None of them has a refereed proof.' : `${older} of them ${older === 1 ? 'has an accepted proof' : 'have accepted proofs'} of their own, and the other${others.length - older === 1 ? ' has' : ` ${others.length - older} have`} no refereed proof.`}</>
          )}
        </DemoCallout>
        <DemoNote>A solid border means an accepted proof, and a dashed one means there is none yet. The Lean proof of 2026, re-checked but not refereed, covers Schanuel’s conjecture and so everything below it, but not the two larger guesses at the top. Some lines lean on a further theorem that is proved already: the one to “Real equations decided” uses the work of Macintyre and Wilkie.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
