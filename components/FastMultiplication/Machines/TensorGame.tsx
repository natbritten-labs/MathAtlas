'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fromScheme } from '@/lib/fast-multiplication/flips';
import { STRASSEN } from '@/lib/fast-multiplication/scheme';
import { Board, Caption, Key } from '../shared/Kit';
import { MaskGrid, maskWords } from '../shared/MaskGrid';
import { INK } from '../shared/palette';

type Move = [number, number, number];
const NAMES = ['11', '12', '21', '22'];

/** The 2 × 2 multiplication tensor modulo 2 as 64 bits: bit (a·4 + b)·4 + c. */
function startTensor(): boolean[] {
  const t = new Array<boolean>(64).fill(false);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) t[((i * 2 + j) * 4 + (j * 2 + k)) * 4 + (i * 2 + k)] = true;
  return t;
}
function subtract(t: readonly boolean[], [u, v, w]: Move): boolean[] {
  return t.map((x, at) => {
    const [a, b, c] = [at >> 4, (at >> 2) & 3, at & 3];
    return x !== !!((u >> a) & (v >> b) & (w >> c) & 1);
  });
}
const HINTS: Move[] = fromScheme(STRASSEN).rows;

/** Four switches, one for each entry of a 2 × 2 matrix. */
function Picker({ letter, mask, colour, onChange }: { letter: string; mask: number; colour: string; onChange: (m: number) => void }) {
  return (
    <div className="inline-grid grid-cols-2 gap-1" role="group" aria-label={`Entries of ${letter} in the next product`}>
      {NAMES.map((name, i) => {
        const on = (mask >> i) & 1;
        return (
          <button
            key={i}
            type="button"
            aria-pressed={!!on}
            aria-label={`${letter}${name}`}
            onClick={() => onChange(mask ^ (1 << i))}
            className="h-9 w-9 rounded font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
            style={{ background: on ? colour : INK.panel, color: on ? '#0a0a1a' : INK.dim }}
          >
            {letter}
            <sub>{name}</sub>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The game AlphaTensor learned to play: start from the multiplication tensor, take away one product at a time,
 * and reach zero in as few moves as possible. Here for 2 × 2 matrices, modulo 2.
 */
export function TensorGame() {
  const [moves, setMoves] = useState<Move[]>([]);
  const [pick, setPick] = useState<Move>([0b1001, 0b1001, 0b1001]);
  const tensor = moves.reduce(subtract, startTensor());
  const left = tensor.filter(Boolean).length;
  const empty = pick.some((m) => m === 0);
  const nextHint = HINTS.find((h) => !moves.some((m) => m.every((x, i) => x === h[i])));
  const set = (i: number) => (m: number) => setPick((p) => p.map((x, k) => (k === i ? m : x)) as Move);

  return (
    <DemoFrame>
      <Board>
        <Caption>
          What is left to compute: one slice for each entry of C. In a slice, a lit square at row a, column b means a·b still has to be added to that entry. Each move takes away one product, which flips every square it covers.
        </Caption>
        <div className="flex flex-wrap gap-3">
          {[0, 1, 2, 3].map((c) => (
            <figure key={c} className="flex flex-col items-center gap-1">
              <svg width={4 * 18 + 1} height={4 * 18 + 1} role="img" aria-label={`Terms left in c${NAMES[c]}: ${[...Array(16).keys()].filter((i) => tensor[i * 4 + c]).length}`}>
                {Array.from({ length: 16 }, (_, i) => {
                  const [a, b] = [i >> 2, i & 3];
                  const coming = (pick[0] >> a) & (pick[1] >> b) & (pick[2] >> c) & 1;
                  return (
                    <rect key={i} x={b * 18 + 0.5} y={a * 18 + 0.5} width={17} height={17} rx={2} fill={tensor[i * 4 + c] ? INK.product : INK.panel} stroke={coming ? INK.picked : 'none'} strokeWidth={2} />
                  );
                })}
              </svg>
              <figcaption className="text-xs" style={{ color: INK.c }}>
                c<sub>{NAMES[c]}</sub>
              </figcaption>
            </figure>
          ))}
        </div>
        <Key items={[[INK.product, 'still to compute'], [INK.picked, 'squares the next product would flip']]} />
        {moves.length > 0 && (
          <ol className="flex flex-wrap gap-3 text-xs" aria-label="Products taken so far" style={{ color: INK.dim }}>
            {moves.map((m, t) => (
              <li key={t} className="flex items-center gap-1" aria-label={`Product ${t + 1}: A entries ${maskWords(m[0], 4)}, B entries ${maskWords(m[1], 4)}, into C entries ${maskWords(m[2], 4)}`}>
                {t + 1}. <MaskGrid mask={m[0]} rows={2} columns={2} colour={INK.a} size={7} />
                <MaskGrid mask={m[1]} rows={2} columns={2} colour={INK.b} size={7} />
                <MaskGrid mask={m[2]} rows={2} columns={2} colour={INK.c} size={7} />
              </li>
            ))}
          </ol>
        )}
      </Board>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3 text-xs" style={{ color: INK.dim }}>
          {([['The sum of these entries of A', 'a', INK.a], ['times the sum of these of B', 'b', INK.b], ['is added into these of C', 'c', INK.c]] as const).map(([text, letter, colour], i) => (
            <div key={letter} className="space-y-1">
              <p>{text}</p>
              <Picker letter={letter} mask={pick[i]} colour={colour} onChange={set(i)} />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setMoves((m) => [...m, pick])} disabled={empty || left === 0}>Take it away</ActionButton>
          <ActionButton onClick={() => nextHint && setPick(nextHint)} disabled={!nextHint || left === 0}>Suggest one of Strassen’s</ActionButton>
          <ActionButton onClick={() => setMoves((m) => m.slice(0, -1))} disabled={!moves.length}>Undo</ActionButton>
          <ActionButton onClick={() => setMoves([])} disabled={!moves.length}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={moves.length} label="products used" tone="violet" />
          <DemoStat value={left} label="terms still to compute" />
        </div>
        <DemoCallout>
          {left === 0
            ? moves.length <= 7
              ? `Zero in ${moves.length} moves: a correct scheme with ${moves.length} products, modulo 2. Seven is the fewest possible, as the lesson on six shows.`
              : `Zero in ${moves.length} moves: a correct scheme, modulo 2. Strassen’s needs only seven.`
            : empty
              ? 'Each product needs at least one entry of A, one of B and one of C.'
              : moves.length === 0
                ? <>The ordinary method takes away the eight terms one at a time. Can you finish in seven? The product already set up, (a<sub>11</sub> + a<sub>22</sub>)(b<sub>11</sub> + b<sub>22</sub>), is Strassen’s first.</>
                : `${left} terms left after ${moves.length} ${moves.length === 1 ? 'move' : 'moves'}. A move that covers terms already gone puts them back.`}
        </DemoCallout>
        <DemoNote>
          AlphaTensor played this game for much larger tensors, choosing moves with a neural network trained by playing the game over and over. Modulo 2, adding a term twice removes it, which is why the squares flip.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
