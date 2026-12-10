'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { braidClosure, closureComponents, conjugate, relationMoves, stabilise } from '@/lib/knots/braids';
import { jones } from '@/lib/knots/bracket';
import { formatJones } from '../shared/format';
import { nameDiagram } from '../shared/naming';
import { INK } from '../shared/palette';
import { BraidDiagram, BraidText, braidWords } from './BraidDiagram';

/**
 * Artin's relations and Markov's moves, one click at a time. Every move on offer is listed with the
 * letters it touches highlighted in the drawing; the Jones polynomial of the closure is recomputed
 * after each move and never changes. "Scramble" applies random moves to make a long word for the
 * same knot, to be simplified back by hand.
 */

const MAX_LETTERS = 24;
const MAX_STRANDS = 6;

type Start = 'trefoil' | 'eight' | 'cinquefoil';
const STARTS: Record<Start, { word: number[]; strands: number; label: React.ReactNode }> = {
  trefoil: { word: [1, 2, 1, 2], strands: 3, label: <BraidText word={[1, 2, 1, 2]} /> },
  eight: { word: [1, -2, 1, -2], strands: 3, label: <BraidText word={[1, -2, 1, -2]} /> },
  cinquefoil: { word: [1, 1, 1, 1, 1], strands: 2, label: <BraidText word={[1, 1, 1, 1, 1]} /> },
};

interface Move {
  key: string;
  label: React.ReactNode;
  aria: string;
  kind: 'Artin' | 'Markov';
  from: number;
  length: number;
  word: number[];
  strands: number;
}

const NAMES: Record<string, string> = { cancel: 'cancel a pair', commute: 'swap distant letters', braid: 'braid relation' };

function availableMoves(word: number[], strands: number): Move[] {
  const out: Move[] = [];
  for (const m of relationMoves(word)) {
    const len = m.kind === 'braid' ? 3 : 2;
    const before = word.slice(m.at, m.at + len);
    const after = m.kind === 'cancel' ? [] : m.result.slice(m.at, m.at + len);
    out.push({
      key: `${m.kind}-${m.at}`,
      label: (
        <>
          <BraidText word={before} /> → {after.length ? <BraidText word={after} /> : 'nothing'}
        </>
      ),
      aria: `${NAMES[m.kind]}: ${braidWords(before)} becomes ${after.length ? braidWords(after) : 'nothing'}`,
      kind: 'Artin',
      from: m.at,
      length: len,
      word: m.result,
      strands,
    });
  }
  if (word.length > 1) {
    out.push({
      key: 'conj-back',
      label: <>Last letter to the front</>,
      aria: 'Conjugate: move the last letter to the front',
      kind: 'Markov',
      from: word.length - 1,
      length: 1,
      word: conjugate(word),
      strands,
    });
    out.push({
      key: 'conj-front',
      label: <>First letter to the end</>,
      aria: 'Conjugate: move the first letter to the end',
      kind: 'Markov',
      from: 0,
      length: 1,
      word: [...word.slice(1), word[0]],
      strands,
    });
  }
  if (strands < MAX_STRANDS && word.length < MAX_LETTERS) {
    for (const positive of [true, false]) {
      const s = stabilise(word, strands, positive);
      out.push({
        key: `stab-${positive}`,
        label: (
          <>
            Add a strand and <BraidText word={[positive ? strands : -strands]} />
          </>
        ),
        aria: `Stabilise: add a strand and sigma ${strands}${positive ? '' : ' inverse'}`,
        kind: 'Markov',
        from: word.length,
        length: 1,
        word: s.word,
        strands: s.strands,
      });
    }
  }
  const top = strands - 1;
  const uses = word.filter((g) => Math.abs(g) === top).length;
  if (strands > 1 && uses === 1 && Math.abs(word[word.length - 1]) === top) {
    out.push({
      key: 'destab',
      label: (
        <>
          Remove the last strand and its <BraidText word={[word[word.length - 1]]} />
        </>
      ),
      aria: `Destabilise: remove the last strand and its only crossing`,
      kind: 'Markov',
      from: word.length - 1,
      length: 1,
      word: word.slice(0, -1),
      strands: strands - 1,
    });
  }
  return out;
}

/** A few random moves that make the word longer or shuffle it, never changing the closure. */
function scramble(word: number[], strands: number, rand = Math.random): { word: number[]; strands: number } {
  let w = word.slice(), n = strands;
  for (let step = 0; step < 14; step++) {
    const r = rand();
    if (r < 0.3 && w.length + 2 <= MAX_LETTERS - 2 && n > 1) {
      const i = 1 + Math.floor(rand() * (n - 1));
      const at = Math.floor(rand() * (w.length + 1));
      const g = rand() < 0.5 ? i : -i;
      w = [...w.slice(0, at), g, -g, ...w.slice(at)];
    } else if (r < 0.42 && n < MAX_STRANDS - 1 && w.length < MAX_LETTERS - 4) {
      const s = stabilise(w, n, rand() < 0.5);
      w = s.word;
      n = s.strands;
    } else if (r < 0.65 && w.length > 1) {
      w = conjugate(w);
    } else {
      const ms = relationMoves(w).filter((m) => m.kind !== 'cancel');
      if (ms.length) w = ms[Math.floor(rand() * ms.length)].result;
    }
  }
  return { word: w, strands: n };
}

export function BraidMoves() {
  const [start, setStart] = useState<Start>('trefoil');
  const [state, setState] = useState(() => ({ word: STARTS.trefoil.word, strands: STARTS.trefoil.strands }));
  const [count, setCount] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const { word, strands } = state;

  const moves = useMemo(() => availableMoves(word, strands), [word, strands]);
  const d = useMemo(() => braidClosure(word, strands), [word, strands]);
  const V = useMemo(() => (closureComponents(word, strands) === 1 ? jones(d) : null), [d, word, strands]);
  const startV = useMemo(() => jones(braidClosure(STARTS[start].word, STARTS[start].strands)), [start]);
  const name = useMemo(() => nameDiagram(d), [d]);
  const same = V !== null && formatJones(V) === formatJones(startV);
  const active = moves.find((m) => m.key === hover) ?? null;
  const top = strands - 1;
  const topUses = word.filter((g) => Math.abs(g) === top).length;

  const reset = (s: Start) => {
    setStart(s);
    setState({ word: STARTS[s].word, strands: STARTS[s].strands });
    setCount(0);
    setHover(null);
  };
  const apply = (m: Move) => {
    setState({ word: m.word, strands: m.strands });
    setCount((c) => c + 1);
    setHover(null);
  };

  const artin = moves.filter((m) => m.kind === 'Artin');
  const markov = moves.filter((m) => m.kind === 'Markov');
  const moveButton = (m: Move) => (
    <button
      key={m.key}
      type="button"
      onClick={() => apply(m)}
      onMouseEnter={() => setHover(m.key)}
      onMouseLeave={() => setHover((h) => (h === m.key ? null : h))}
      onFocus={() => setHover(m.key)}
      onBlur={() => setHover((h) => (h === m.key ? null : h))}
      aria-label={m.aria}
      className="rounded border border-border/70 px-2 py-1 text-left text-xs hover:bg-accent focus-visible:ring-2 focus-visible:ring-primary"
    >
      {m.label}
    </button>
  );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3">
        <BraidDiagram
          word={word}
          strands={strands}
          highlight={active ? { from: active.from, length: active.length, colour: active.kind === 'Artin' ? INK.highlight : INK.open } : null}
          ariaLabel={`The braid ${braidWords(word)}, on ${strands} strands`}
        />
        <div className="break-words px-1 font-mono text-sm text-cyan-300">
          <BraidText word={word} highlight={active ? { from: active.from, length: active.length, className: active.kind === 'Artin' ? 'text-yellow-300' : 'text-violet-300' } : null} />
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={strands} label="Strands" />
          <DemoStat value={word.length} label={`Letters, up to ${MAX_LETTERS}`} />
          <DemoStat value={count} label="Moves made" />
          <DemoStat value={name.short} label="Closure, named" tone="cyan" />
        </div>
        <div>
          <div className="break-words font-mono text-sm font-bold tabular-nums text-cyan-300">{V ? formatJones(V) : '–'}</div>
          <div className="text-[10px] leading-tight text-muted-foreground">Jones polynomial of the closure, recomputed after every move</div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-yellow-300">Artin&rsquo;s relations (same braid)</div>
            <div className="flex flex-wrap gap-1.5">{artin.length ? artin.map(moveButton) : <span className="text-xs text-muted-foreground">None apply to this word.</span>}</div>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-violet-300">Markov&rsquo;s moves (different braid, same closure)</div>
            <div className="flex flex-wrap gap-1.5">{markov.map(moveButton)}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Starting braid"
            options={(Object.keys(STARTS) as Start[]).map((s) => ({ value: s, label: <span className="font-mono">{STARTS[s].label}</span> }))}
            value={start}
            onValueChange={reset}
          />
          <ActionButton onClick={() => reset(start)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setState(scramble(word, strands));
              setCount((c) => c + 1);
            }}
          >
            Scramble
          </ActionButton>
        </div>
        <DemoCallout>
          {active ? (
            active.kind === 'Artin' ? (
              <>
                The highlighted letters can be rewritten: the two braids are the same braid, deformed with the ends held fixed. Watch the drawing; the strands
                only slide past each other.
              </>
            ) : (
              <>
                This changes the braid itself, but not its closure.{' '}
                {active.key.startsWith('conj')
                  ? 'Moving a letter from one end to the other slides that crossing round the closing arcs.'
                  : active.key === 'destab'
                    ? 'The last strand crosses only once, so it is a kink that can be undone in the closure.'
                    : 'The new strand crosses the old last strand once and then closes up on itself: a kink in the closure, which a first Reidemeister move removes.'}
              </>
            )
          ) : count === 0 ? (
            <>
              Hover over or focus a move to see the letters it touches, then click it. Artin&rsquo;s relations rewrite the braid without changing it; Markov&rsquo;s
              two moves change the braid but keep its closure. Try to reach the shortest word you can.
            </>
          ) : same ? (
            <>
              After {count} move{count === 1 ? '' : 's'} the word is {word.length} letters on {strands} strands, and the Jones polynomial is exactly what it was at
              the start, as Markov&rsquo;s theorem says it must be.{' '}
              {topUses === 1 && Math.abs(word[word.length - 1]) !== top && strands > 2
                ? `The last strand crosses only once now: bring that letter to the end and it can be removed.`
                : ''}
            </>
          ) : (
            <>The closure has more than one component; Markov&rsquo;s moves keep the closure, so start again from a knot.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
