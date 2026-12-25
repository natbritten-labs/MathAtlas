'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Anchor, Bell, Bike, Bird, Cat, Cherry, Cloud, Compass, Crown, Feather, Fish, Flame, Flower2, Gem, Guitar, Hammer, Heart, Key as KeyIcon, Leaf, Moon, Mountain, Music, Rocket, Sailboat, Scissors, Snowflake, Star, Sun, TreePine, Umbrella, Zap, type LucideIcon } from 'lucide-react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { projectivePlane } from '@/lib/combinatorics/designs';
import { below, makeRng, shuffled } from '@/lib/combinatorics/random';
import { DemoCallout, INK } from '../shared/kit';

const SYMBOLS: [string, LucideIcon][] = [
  ['anchor', Anchor], ['bell', Bell], ['bicycle', Bike], ['bird', Bird], ['cat', Cat], ['cherry', Cherry], ['cloud', Cloud], ['compass', Compass], ['crown', Crown], ['feather', Feather], ['fish', Fish], ['flame', Flame], ['flower', Flower2], ['gem', Gem], ['guitar', Guitar], ['hammer', Hammer],
  ['heart', Heart], ['key', KeyIcon], ['leaf', Leaf], ['moon', Moon], ['mountain', Mountain], ['music', Music], ['rocket', Rocket], ['boat', Sailboat], ['scissors', Scissors], ['snowflake', Snowflake], ['star', Star], ['sun', Sun], ['tree', TreePine], ['umbrella', Umbrella], ['lightning', Zap],
];
const SHADES = ['#fdba74', '#7dd3fc', '#fde68a', '#5eead4', '#f0abfc', '#bef264'];
type View = 'cards' | 'symbols';

/** A deck in which any two cards share exactly one symbol, and any two symbols share exactly one card. */
export function OneSharedSymbol() {
  const [order, setOrder] = useState(5);
  const [view, setView] = useState<View>('cards');
  const rng = useRef(makeRng(21));
  const plane = useMemo(() => projectivePlane(order), [order]);
  const [pair, setPair] = useState<readonly [number, number]>([4, 17]);
  const [tried, setTried] = useState<number | null>(null);
  const [chosen, setChosen] = useState<readonly number[]>([0, 6]);
  // Where the symbols lie on each card: shuffled once for every deck.
  const cards = useMemo(() => {
    const r = makeRng(order * 7 + 1);
    return plane.lines.map((l) => shuffled(l.length, r).map((i) => l[i]));
  }, [plane, order]);
  const common = cards[pair[0]].find((s) => cards[pair[1]].includes(s))!;
  const holding = cards.flatMap((c, i) => (chosen.length > 0 && chosen.every((s) => c.includes(s)) ? [i] : []));
  const n = plane.points.length;

  const deal = () => {
    const a = below(n, rng.current);
    const b = (a + 1 + below(n - 1, rng.current)) % n;
    setPair([a, b]);
    setTried(null);
  };
  const change = (q: number) => {
    setOrder(q);
    setPair([1, 6]);
    setTried(null);
    setChosen([0, 6]);
  };
  const symbol = (s: number, size: number, turn = 0) => {
    const Icon = SYMBOLS[s][1];
    return <Icon aria-hidden="true" style={{ width: size, height: size, transform: `rotate(${turn}deg)`, color: SHADES[s % SHADES.length] }} strokeWidth={2} />;
  };
  const card = (which: number, at: number) => (
    <div className="grid flex-1 grid-cols-2 gap-1.5 rounded-2xl border border-slate-500/50 bg-[#17172e] p-2.5 sm:gap-2.5 sm:p-4" role="group" aria-label={`${at ? 'Second' : 'First'} card`}>
      {cards[which].map((s, i) => {
        const right = tried !== null && s === common;
        const wrong = tried === s && s !== common;
        return (
          <button
            key={s}
            type="button"
            onClick={() => setTried(s)}
            aria-label={`${SYMBOLS[s][0]}${right ? ', on both cards' : ''}`}
            className={`flex h-[4.6rem] items-center justify-center rounded-xl border-2 sm:h-28 ${right && tried === common ? 'border-teal-300 bg-teal-400/20' : wrong ? 'border-dashed border-rose-400 bg-rose-400/10' : 'border-transparent hover:bg-white/5'}`}
          >
            <span className="sm:scale-150">{symbol(s, 34 + ((s * 7 + which * 5 + i) % 4) * 6, ((s * 47 + which * 31) % 60) - 30)}</span>
          </button>
        );
      })}
    </div>
  );
  return (
    <DemoFrame>
      <div className="p-3 sm:p-6" style={{ background: INK.background }}>
        {view === 'cards' ? (
          <div className="mx-auto flex max-w-2xl gap-3 sm:gap-6">
            {card(pair[0], 0)}
            {card(pair[1], 1)}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-1" role="group" aria-label="Symbols">
              {plane.points.map((_, s) => {
                const on = chosen.includes(s);
                return (
                  <button key={s} type="button" aria-pressed={on} aria-label={SYMBOLS[s][0]} onClick={() => setChosen(on ? chosen.filter((v) => v !== s) : [...chosen.slice(-1), s])} className={`flex h-10 w-10 items-center justify-center rounded-lg border-2 ${on ? 'border-yellow-300 bg-yellow-300/20' : 'border-transparent hover:bg-white/10'}`}>
                    {symbol(s, 24)}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(4.4rem,1fr))] gap-2" aria-label="All the cards">
              {cards.map((c, i) => {
                const on = holding.includes(i);
                return (
                  <div key={i} className={`grid grid-cols-2 place-items-center gap-1 rounded-lg border p-1.5 ${on ? (chosen.length === 2 ? 'border-2 border-yellow-300 bg-yellow-300/15' : 'border-yellow-300/70 bg-yellow-300/5') : 'border-slate-500/40 bg-[#17172e] opacity-60'}`}>
                    {c.map((s) => <span key={s} className={chosen.includes(s) ? 'rounded bg-yellow-300/30' : ''}>{symbol(s, 19)}</span>)}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="View" value={view} onValueChange={setView} options={[{ value: 'cards', label: 'Two cards' }, { value: 'symbols', label: 'The whole deck' }]} />
        <div className="flex flex-wrap items-center gap-2">
          {view === 'cards' && <ActionButton primary onClick={deal}>Deal two others</ActionButton>}
          {view === 'cards' && <ActionButton onClick={() => setTried(common)}>Show the shared symbol</ActionButton>}
          <OptionGroup aria-label="Symbols on each card" value={order} onValueChange={change} options={[2, 3, 4, 5].map((q) => ({ value: q, label: `${q + 1} on a card` }))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="cards in the deck" />
          <DemoStat value={n} label="symbols in all" tone="cyan" />
          <DemoStat value={order + 1} label="symbols on each card, and cards for each symbol" tone="amber" />
        </div>
        <DemoCallout>
          {view === 'symbols'
            ? chosen.length === 2
              ? `Exactly one card carries both the ${SYMBOLS[chosen[0]][0]} and the ${SYMBOLS[chosen[1]][0]}. Try any other two symbols.`
              : chosen.length === 1
                ? `The ${SYMBOLS[chosen[0]][0]} is on ${order + 1} cards. Choose a second symbol, and only one of them is left.`
                : 'Choose two symbols and see which card carries both.'
            : tried === common
              ? `The ${SYMBOLS[common][0]} is on both, and nothing else is. Cards are lines and symbols are points: two lines of a projective plane always meet in exactly one point.`
              : tried !== null
                ? `The ${SYMBOLS[tried][0]} is on only one of the two. There is exactly one symbol that both cards carry.`
                : 'One symbol is on both cards. There always is one, and never more than one, whichever two cards you deal. Take all the time you like to find it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
