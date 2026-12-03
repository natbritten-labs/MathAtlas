'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CARD_LABELS,
  DECK_SIZE,
  FACTORIAL_12,
  SHUFFLE_MAPS,
  SORTED_DECK,
  applyShuffle,
  deckAt,
  deckKey,
  decksMatching,
  expectedMatches,
  exploreM12,
  shortestWord,
  type M12Exploration,
  type Shuffle,
} from '@/lib/simple-groups/mathieu';
import { formatBigInt } from '@/lib/simple-groups/sporadic';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';

const STEP_MS = 650;
const fmt = (n: number) => formatBigInt(BigInt(n));
const SHUFFLE_NAMES: Record<Shuffle, string> = { monge: 'Mongean', reverse: 'Reverse' };

function useWidth(ref: React.RefObject<HTMLDivElement | null>) {
  const [w, setW] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

function CardFace({ card, w, highlight }: { card: number; w: number; highlight: boolean }) {
  const red = card % 2 === 1; // alternate hearts and spades so neighbours are easy to tell apart
  const suit = red ? '♥' : '♠';
  const ink = red ? '#e11d48' : '#0f172a';
  const label = CARD_LABELS[card];
  const corner = Math.max(10, w * 0.22);
  return (
    <div
      className="relative h-full w-full select-none rounded-[10%/7%] border bg-gradient-to-br from-white to-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
      style={{ borderColor: highlight ? '#fbbf24' : '#cbd5e1', boxShadow: highlight ? '0 0 0 3px #fbbf24, 0 4px 14px rgba(0,0,0,.45)' : undefined }}
    >
      <div className="absolute left-[8%] top-[5%] text-center font-semibold leading-none" style={{ color: ink, fontSize: corner }}>
        {label}
        <div style={{ fontSize: corner * 0.85 }}>{suit}</div>
      </div>
      <div className="absolute inset-0 flex items-center justify-center" style={{ color: ink, fontSize: w * 0.5 }}>
        {card >= 10 ? <span className="font-serif font-bold italic">{label}</span> : suit}
      </div>
      <div className="absolute bottom-[5%] right-[8%] rotate-180 text-center font-semibold leading-none" style={{ color: ink, fontSize: corner }}>
        {label}
        <div style={{ fontSize: corner * 0.85 }}>{suit}</div>
      </div>
    </div>
  );
}

export function MathieuShuffle() {
  const tableRef = useRef<HTMLDivElement>(null);
  const width = useWidth(tableRef);
  const [deck, setDeck] = useState<number[]>([...SORTED_DECK]);
  const [lastMove, setLastMove] = useState<Shuffle | null>(null);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([deckKey(SORTED_DECK)]));
  const [moves, setMoves] = useState(0);
  const [ex, setEx] = useState<M12Exploration | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [queue, setQueue] = useState<Shuffle[]>([]);
  const [pins, setPins] = useState<(number | null)[]>(() => new Array(DECK_SIZE).fill(null));
  const [chip, setChip] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef(0);

  // The full search takes a fraction of a second; run it after first paint.
  useEffect(() => {
    const t = setTimeout(() => setEx(exploreM12()), 50);
    return () => clearTimeout(t);
  }, []);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const doShuffle = (s: Shuffle) => {
    setDeck((d) => {
      const next = applyShuffle(d, SHUFFLE_MAPS[s]);
      setVisited((v) => new Set(v).add(deckKey(next)));
      return next;
    });
    setLastMove(s);
    setMoves((m) => m + 1);
  };

  // Play queued shuffles one at a time so each animates.
  useEffect(() => {
    if (queue.length === 0) return;
    timer.current = setTimeout(() => {
      doShuffle(queue[0]);
      setQueue((q) => q.slice(1));
    }, STEP_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [queue]);

  const playing = queue.length > 0;

  const revealAll = () => {
    if (!ex) return;
    cancelAnimationFrame(frame.current);
    const start = performance.now();
    const loop = (now: number) => {
      const p = Math.min(1, (now - start) / 4000);
      setRevealed(Math.round(ex.count * p * p));
      if (p < 1) frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  };

  // Layout: 12 in a row, or two rows of 6 on narrow screens.
  const cols = width < 560 ? 6 : 12;
  const rows = DECK_SIZE / cols;
  const gap = cols === 12 ? 6 : 8;
  const cardW = Math.min(76, (width - 24 - gap * (cols - 1)) / cols);
  const cardH = cardW * 1.4;
  const rowW = cols * cardW + (cols - 1) * gap;
  const left0 = (width - rowW) / 2;
  const posOf = (slot: number) => ({
    x: left0 + (slot % cols) * (cardW + gap),
    y: 16 + Math.floor(slot / cols) * (cardH + 26),
  });
  const tableH = 16 + rows * (cardH + 26) + 4;

  const here = ex?.index.get(deckKey(deck));
  const depthHere = here === undefined || !ex ? null : ex.depth[here];

  const pinList = useMemo(
    () => pins.flatMap((c, p) => (c === null ? [] : [[c, p] as [number, number]])),
    [pins],
  );
  const matches = useMemo(() => (ex ? decksMatching(ex, pinList) : []), [ex, pinList]);
  const k = pinList.length;

  const placeChip = (slot: number) => {
    if (chip === null) {
      setPins((ps) => ps.map((c, p) => (p === slot ? null : c)));
      return;
    }
    setPins((ps) => ps.map((c, p) => (p === slot ? chip : c === chip ? null : c)));
    setChip(null);
  };
  const randomPins = (n: number) => {
    const cards = [...SORTED_DECK].sort(() => Math.random() - 0.5).slice(0, n);
    const slots = [...SORTED_DECK].sort(() => Math.random() - 0.5).slice(0, n);
    const next = new Array<number | null>(DECK_SIZE).fill(null);
    cards.forEach((c, i) => (next[slots[i]] = c));
    setPins(next);
  };
  /** Shortest word taking the current deck to the deck at BFS index `target`. */
  const routeTo = (target: number): Shuffle[] | null => {
    if (!ex) return null;
    // Words act on positions, so the word from D to T is the word from sorted to X, X[i] = position of T[i] in D.
    const T = deckAt(ex, target);
    const X = T.map((c) => deck.indexOf(c));
    const i = ex.index.get(deckKey(X));
    return i === undefined ? null : shortestWord(ex, i);
  };
  const route = matches.length >= 1 && matches.length <= 8 && k > 0 ? routeTo(matches[0]) : null;

  const pinned = new Set(pinList.filter(([c, p]) => deck[p] === c).map(([, p]) => p));

  return (
    <DemoFrame>
      <div className="bg-[radial-gradient(ellipse_at_center,#13203a_0%,#0a0a1a_75%)] px-3 pb-2 pt-3">
        <div ref={tableRef} className="relative w-full" style={{ height: tableH }}>
          {SORTED_DECK.map((slot) => {
            const { x, y } = posOf(slot);
            return (
              <div key={`slot${slot}`} className="absolute text-center font-mono text-[10px] text-white/40" style={{ left: x, top: y + cardH + 4, width: cardW }}>
                {slot + 1}
              </div>
            );
          })}
          {deck.map((card, slot) => {
            const { x, y } = posOf(slot);
            // Stagger by the dealing order, so the Mongean shuffle looks dealt rather than teleported.
            const delay = lastMove === 'monge' ? slot * 25 : 0;
            return (
              <div
                key={card}
                className="absolute"
                style={{
                  width: cardW,
                  height: cardH,
                  transform: `translate(${x}px, ${y}px)`,
                  transition: `transform ${STEP_MS - 150}ms cubic-bezier(.6,.05,.3,1) ${delay}ms`,
                  left: 0,
                  top: 0,
                }}
              >
                <CardFace card={card} w={cardW} highlight={pinned.has(slot)} />
              </div>
            );
          })}
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={playing} onClick={() => doShuffle('monge')}>
            Mongean shuffle
          </ActionButton>
          <ActionButton primary disabled={playing} onClick={() => doShuffle('reverse')}>
            Reverse
          </ActionButton>
          <ActionButton
            disabled={playing}
            onClick={() => setQueue(Array.from({ length: 8 }, () => (Math.random() < 0.5 ? 'monge' : 'reverse')))}
          >
            8 random shuffles
          </ActionButton>
          <ActionButton
            disabled={playing}
            onClick={() => {
              setDeck([...SORTED_DECK]);
              setLastMove(null);
            }}
          >
            Sort the deck
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(moves)} label="shuffles you have done" />
          <DemoStat value={fmt(visited.size)} label="different orderings you have seen" />
          <DemoStat value={depthHere ?? '…'} label="fewest shuffles to reach this ordering" />
          <DemoStat value={ex ? fmt(ex.count) : '…'} label="orderings reachable at all" />
        </div>

        <div className="rounded-lg border p-3">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <div className="text-sm font-medium">Every ordering the two shuffles can reach</div>
            <ActionButton size="sm" disabled={!ex} onClick={revealAll}>
              {revealed ? 'Search again' : 'Search them all'}
            </ActionButton>
          </div>
          <LayerBars ex={ex} revealed={revealed} />
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-module">
            {fmt(revealed)} <span className="text-sm font-normal text-muted-foreground">of {fmt(FACTORIAL_12)} orderings of 12 cards</span>
          </div>
          {ex && revealed === ex.count && (
            <p className="text-sm text-muted-foreground">
              The search stops at exactly {fmt(ex.count)} = 8 · 9 · 10 · 11 · 12: one ordering in{' '}
              {fmt(FACTORIAL_12 / ex.count)}. These {fmt(ex.count)} shuffles form the Mathieu group M₁₂. No ordering
              is more than {ex.layerSizes.length - 1} shuffles from sorted.
            </p>
          )}
        </div>

        <div className="rounded-lg border p-3">
          <div className="mb-2 text-sm font-medium">Choose where cards should land</div>
          <div className="mb-2 flex flex-wrap gap-1">
            {SORTED_DECK.map((c) => {
              const used = pins.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChip(chip === c ? null : c)}
                  className={`h-8 w-8 rounded border font-mono text-xs ${chip === c ? 'border-primary bg-primary text-primary-foreground' : used ? 'opacity-40' : ''}`}
                  style={{ color: chip === c ? undefined : c % 2 === 1 ? '#e11d48' : undefined }}
                >
                  {CARD_LABELS[c]}
                </button>
              );
            })}
          </div>
          <div className="mb-2 grid grid-cols-6 gap-1 sm:grid-cols-12">
            {SORTED_DECK.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => placeChip(slot)}
                className={`flex h-12 flex-col items-center justify-center rounded border border-dashed text-xs ${
                  pins[slot] !== null ? 'border-solid border-primary bg-primary/10 font-mono font-bold' : 'text-muted-foreground'
                }`}
              >
                <span className="text-[10px] font-normal text-muted-foreground">{slot + 1}</span>
                {pins[slot] !== null ? CARD_LABELS[pins[slot]!] : chip !== null ? '+' : ''}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton size="sm" onClick={() => randomPins(5)}>
              Random 5
            </ActionButton>
            <ActionButton size="sm" onClick={() => randomPins(6)}>
              Random 6
            </ActionButton>
            <ActionButton size="sm" onClick={() => setPins(new Array(DECK_SIZE).fill(null))}>
              Clear
            </ActionButton>
            {route && route.length > 0 && (
              <ActionButton size="sm" primary disabled={playing} onClick={() => setQueue(route)}>
                Shuffle into {matches.length === 1 ? 'it' : 'one of them'} ({route.length} shuffle{route.length === 1 ? '' : 's'})
              </ActionButton>
            )}
          </div>
          <DemoCallout className="mt-3">
            {!ex ? (
              'Listing the orderings…'
            ) : k === 0 ? (
              <>Pick a card above, then tap a position. Pin up to six cards.</>
            ) : (
              <>
                {fmt(matches.length)} of the {fmt(ex.count)} reachable orderings put {k === 1 ? 'that card' : `those ${k} cards`}{' '}
                where you asked
                {k <= 5 && <>, exactly 95,040 ÷ (12{[11, 10, 9, 8].slice(0, k - 1).map((n) => ` · ${n}`)}) = {fmt(expectedMatches(k))}</>}
                .{' '}
                {k === 5 &&
                  'Any five cards can be sent to any five positions, in exactly one way: M₁₂ is sharply 5-transitive.'}
                {k === 6 &&
                  (matches.length === 0
                    ? 'With a sixth card there is usually no way at all: once five cards are placed, the rest of the deck is forced.'
                    : 'This sixth card happens to sit where the forced ordering already puts it.')}
                {k < 5 && ` Pin ${5 - k} more and the count drops to one.`}
              </>
            )}
          </DemoCallout>
        </div>

        <DemoNote>
          The Mongean shuffle takes cards off the top one at a time and puts them alternately on top of and under a new
          pile, so 1 2 3 … 12 becomes 12 10 8 6 4 2 1 3 5 7 9 11. Last shuffle: {lastMove ? SHUFFLE_NAMES[lastMove] : 'none'}.
          The counts above are live: each one scans all {ex ? fmt(ex.count) : '95,040'} orderings.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function LayerBars({ ex, revealed }: { ex: M12Exploration | null; revealed: number }) {
  if (!ex) return <div className="h-24 animate-pulse rounded bg-muted" />;
  const max = Math.max(...ex.layerSizes);
  let before = 0;
  return (
    <svg viewBox={`0 0 ${ex.layerSizes.length * 10} 60`} className="h-24 w-full" preserveAspectRatio="none" role="img" aria-label="How many orderings are first reached after each number of shuffles">
      {ex.layerSizes.map((n, d) => {
        const shown = Math.max(0, Math.min(n, revealed - before));
        before += n;
        const h = (n / max) * 56;
        const hs = (shown / max) * 56;
        return (
          <g key={d}>
            <rect x={d * 10 + 1} y={60 - h} width={8} height={h} className="fill-muted" />
            <rect x={d * 10 + 1} y={60 - hs} width={8} height={hs} className="fill-primary" />
          </g>
        );
      })}
    </svg>
  );
}

