'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { ALL_HANDS, HANDS, classifyHand, deal, handKey, oddsText } from '@/lib/thermo/counting';
import { INK, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { useRedraw } from '../FirstLaw/shared';

/** Poker hands: every exact hand is as rare as a royal flush's, and only the named kinds differ in their odds. */

const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS = ['♠︎', '♥︎', '♦︎', '♣︎'];
const SUIT_NAMES = ['spades', 'hearts', 'diamonds', 'clubs'];

/** An unremarkable first hand: 2♣ 7♦ 9♠ J♥ K♠. */
const FIRST = [39, 31, 7, 22, 11];

type Hunt = { kind: 'many'; left: number } | { kind: 'royal' } | { kind: 'same'; key: number; total: number };

interface State {
  rng: Rng;
  deck: Uint8Array;
  hand: number[];
  counts: Float64Array;
  dealt: number;
  hunt: Hunt | null;
  huntDealt: number;
  found: string[];
}

function newState(): State {
  return {
    rng: makeRng(52),
    deck: Uint8Array.from({ length: 52 }, (_, i) => i),
    hand: FIRST,
    counts: new Float64Array(HANDS.length),
    dealt: 0,
    hunt: null,
    huntDealt: 0,
    found: [],
  };
}

const cardName = (c: number) => `${RANKS[c % 13]} of ${SUIT_NAMES[Math.floor(c / 13)]}`;
const handName = (hand: number[]) => hand.map((c) => `${RANKS[c % 13]}${SUITS[Math.floor(c / 13)]}`).join(' ');

/** Deal one hand; true if it ends the hunt. */
function dealOne(s: State): boolean {
  deal(s.deck, s.rng);
  const kind = classifyHand(s.deck);
  s.counts[kind]++;
  s.dealt++;
  s.huntDealt++;
  if (s.hunt === null) return true;
  if (s.hunt.kind === 'many') return s.huntDealt >= s.hunt.left;
  if (s.hunt.kind === 'royal') return kind === 9;
  const d = s.deck;
  return d[0] + d[1] + d[2] + d[3] + d[4] === s.hunt.total && handKey(d) === s.hunt.key;
}

export function CardsPanel() {
  const [busy, setBusy] = useState(false);
  const [tick, redraw] = useRedraw();
  const ref = useRef<State | null>(null);
  ref.current ??= newState();
  const s = ref.current;

  const start = (hunt: Hunt) => {
    s.hunt = hunt;
    s.huntDealt = 0;
    setBusy(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const stop = performance.now() + budgetMs;
      let done = false;
      while (!done && performance.now() < stop) for (let i = 0; i < 200 && !done; i++) done = dealOne(s);
      s.hand = Array.from(s.deck.subarray(0, 5));
      redraw();
      if (!done) return true;
      if (s.hunt && s.hunt.kind !== 'many') {
        const what = s.hunt.kind === 'royal' ? 'a royal flush' : `that exact hand, ${handName([...s.hand].sort((a, b) => a - b))},`;
        s.found = [`${what} after ${s.huntDealt.toLocaleString('en-US')} deals`, ...s.found].slice(0, 4);
      }
      s.hunt = null;
      setBusy(false);
      return false;
    },
    busy,
    { budgetMs: 9 },
  );

  const one = () => {
    s.hunt = null;
    dealOne(s);
    s.hand = Array.from(s.deck.subarray(0, 5));
    redraw();
  };
  const stop = () => {
    s.hunt = null;
    setBusy(false);
    redraw();
  };

  const kind = classifyHand(s.hand);

  const handRef = useCanvas(
    (ctx, w, h) => {
      const cw = Math.min(84, (w - 60) / 5);
      const ch = Math.min(h - 40, cw * 1.4);
      const x0 = (w - 5 * cw - 4 * 8) / 2;
      s.hand.forEach((c, i) => {
        const x = x0 + i * (cw + 8);
        const y = 10;
        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.roundRect(x, y, cw, ch, 6);
        ctx.fill();
        const suit = Math.floor(c / 13);
        ctx.fillStyle = suit === 1 || suit === 2 ? '#dc2626' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `bold ${Math.round(cw * 0.36)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.fillText(RANKS[c % 13], x + cw / 2, y + ch * 0.3);
        ctx.font = `${Math.round(cw * 0.44)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.fillText(SUITS[suit], x + cw / 2, y + ch * 0.68);
      });
      label(ctx, HANDS[kind].name, w / 2, h - 13, INK.text, 'center');
    },
    [tick],
  );

  const barsRef = useCanvas(
    (ctx, w, h) => {
      const names = 104;
      const odds = 92;
      const plot = makePlot(w, h, [-6.2, 0], [0, HANDS.length], { left: names, right: odds, top: 22, bottom: 8 });
      const row = plot.height / HANDS.length;
      label(ctx, 'share of all deals, on a logarithmic scale', plot.left + plot.width / 2, 10, INK.dim, 'center');
      HANDS.forEach((hand, i) => {
        const y = plot.top + i * row;
        const exact = Math.log10(hand.count / ALL_HANDS);
        const measured = s.counts[i] > 0 ? Math.log10(s.counts[i] / s.dealt) : null;
        if (i === kind) {
          ctx.fillStyle = INK.accentSoft;
          ctx.fillRect(0, y, w, row);
        }
        if (measured !== null) {
          ctx.fillStyle = INK.measured;
          ctx.globalAlpha = 0.65;
          ctx.fillRect(plot.left, y + 3, Math.max(1, plot.x(measured) - plot.left), row - 6);
          ctx.globalAlpha = 1;
        }
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 1.75;
        ctx.strokeRect(plot.left, y + 3, plot.x(exact) - plot.left, row - 6);
        ctx.restore();
        label(ctx, hand.name, names - 8, y + row / 2, INK.text, 'right');
        label(ctx, oddsText(exact), w - 6, y + row / 2, INK.exact, 'right');
      });
    },
    [tick],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas ref={handRef} className="h-[130px] w-full sm:h-[170px]" role="img" aria-label={`Five cards: ${s.hand.map(cardName).join(', ')}. ${HANDS[kind].name}.`} />
        <canvas ref={barsRef} className="h-[290px] w-full" role="img" aria-label="Share of deals of each kind of hand: measured bars inside dashed outlines from counting." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={one} disabled={busy}>
            Deal one hand
          </ActionButton>
          <ActionButton onClick={() => start({ kind: 'many', left: 100_000 })} disabled={busy}>
            Deal 100,000
          </ActionButton>
          <ActionButton onClick={() => start({ kind: 'royal' })} disabled={busy}>
            Deal until a royal flush
          </ActionButton>
          <ActionButton onClick={() => start({ kind: 'same', key: handKey(s.hand), total: s.hand.reduce((a, b) => a + b, 0) })} disabled={busy}>
            Deal until this exact hand comes again
          </ActionButton>
          <ActionButton onClick={stop} disabled={!busy}>
            Stop
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={oddsText(-Math.log10(ALL_HANDS))} label="odds of exactly this hand" tone="teal" />
          <DemoStat value={HANDS[kind].count.toLocaleString('en-US')} label={`hands called “${HANDS[kind].name}”`} tone="violet" />
          <DemoStat value={oddsText(Math.log10(HANDS[kind].count / ALL_HANDS))} label={`odds of some “${HANDS[kind].name}”`} tone="teal" />
          <DemoStat value={s.dealt.toLocaleString('en-US')} label="hands dealt so far" />
        </div>
        <DemoCallout>
          {s.found.length > 0 ? (
            <>Found {s.found.join('; before that, ')}.</>
          ) : (
            <>
              This hand is one in 2,598,960. So is the ace, king, queen, jack and ten of spades. A royal flush looks like a miracle only because
              just 4 hands are called that, while 1,302,540 are called “nothing”.
            </>
          )}{' '}
          A particular hand takes about four times as long to come back as some royal flush takes to appear.
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>share of the hands dealt</Key>
          <Key colour={INK.exact} dashed>
            hands of that kind ÷ all hands
          </Key>
        </Legend>
        <DemoNote>
          A hand here is five cards in any order. The exact hand plays the part of an arrangement, or microstate; its name plays the part of the macrostate, the thing
          we notice. A search for one hand takes 2.6 million deals on average, often several times more or less.
        </DemoNote>
      </DemoControls>
    </>
  );
}
