'use client';

import React, { useMemo, useState } from 'react';
import { CORNERS, EDGES, SOLVED, STICKERS, doMoves, invertMoves, movesText, parseMoves, pieceCycles, type Move, type Piece } from '@/lib/group-theory/cube';
import { add, scale, type Vec } from '@/lib/group-theory/solids';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, TextBox, alpha, listed, several } from '../shared/kit';
import { CubeView, useCube } from './CubeView';

const PRESETS: { value: string; label: string; x: string; y: string }[] = [
  { value: 'plain', label: 'R and U', x: 'R', y: 'U' },
  { value: 'corners', label: 'Three corners', x: "R' D R", y: 'U' },
  { value: 'edges', label: 'Three edges', x: "R L' F R' L", y: 'U2' },
  { value: 'twist', label: 'Two corner twists', x: "R' D R F D F'", y: 'U' },
  { value: 'nothing', label: 'R and L', x: 'R', y: 'L' },
];
const name = (p: Piece) => p.stickers.map((s) => STICKERS[s].face).join('');
const read = (s: string): Move[] => {
  const r = parseMoves(s);
  return 'moves' in r ? r.moves : [];
};
/** A sequence that sets up, does x, y, undoes x, undoes y, and undoes the setting up. */
export const wrapped = (g: readonly Move[], x: readonly Move[], y: readonly Move[]): Move[] => [...g, ...x, ...y, ...invertMoves(x), ...invertMoves(y), ...invertMoves(g)];

/** Do x, then y, then undo x, then undo y, and see how little of the cube has changed. */
export function CommutatorLab() {
  const [x, setX] = useState(PRESETS[1].x);
  const [y, setY] = useState(PRESETS[1].y);
  const [g, setG] = useState('');
  const [X, Y, G] = [parseMoves(x), parseMoves(y), parseMoves(g)];
  const all = useMemo(() => wrapped(read(g), read(x), read(y)), [g, x, y]);
  const change = useMemo(() => doMoves(all), [all]);
  const c = useMemo(() => pieceCycles(change), [change]);
  const cube = useCube(change, { rate: 2.6 });
  const moved = new Set(change.flatMap((to, from) => (to === from ? [] : [to])));
  const rest = cube.waiting === 0 && !cube.live.current;
  const touched = c.corners.flat().length + c.edges.flat().length + c.twisted.length + c.flipped.length;
  const show = (nx: string, ny: string, ng: string) => {
    setX(nx);
    setY(ny);
    setG(ng);
    cube.put(doMoves(wrapped(read(ng), read(nx), read(ny))));
  };
  const say = (cs: number[][], pieces: readonly Piece[], what: string) => cs.map((k) => `${k.length} ${what} (${k.map((i) => name(pieces[i])).join(' → ')} → back)`);
  const parts = [...say(c.corners, CORNERS, 'corners'), ...say(c.edges, EDGES, 'edges')];
  const inPlace = [...c.twisted.map((i) => name(CORNERS[i])), ...c.flipped.map((i) => name(EDGES[i]))];

  return (
    <DemoFrame>
      <CubeView
        cube={cube}
        height={420}
        label={`The cube after the whole sequence. ${touched} of 20 pieces have changed, and the others are faded.`}
        look={{ fade: (place) => (place < 48 && moved.has(place) ? 0 : 0.82) }}
        over={(ctx, at) => {
          if (!rest) return;
          const draw = (cs: number[][], pieces: readonly Piece[], colour: string) => {
            for (const k of cs) k.forEach((i, j) => {
              const lift = (p: Piece): Vec => scale(p.at, 1.28);
              const [a, b] = [lift(pieces[i]), lift(pieces[k[(j + 1) % k.length]])];
              const mid = add(scale(add(a, b), 0.5), scale(add(a, b), 0.22));
              const [p, q, r] = [at(a), at(mid), at(b)];
              const behind = p.z < -0.1 && r.z < -0.1;
              ctx.strokeStyle = alpha(colour, behind ? 0.3 : 0.95);
              ctx.fillStyle = ctx.strokeStyle;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.quadraticCurveTo(q.x, q.y, r.x, r.y);
              ctx.stroke();
              const d = Math.hypot(r.x - q.x, r.y - q.y) || 1;
              const [ux, uy] = [(r.x - q.x) / d, (r.y - q.y) / d];
              ctx.beginPath();
              ctx.moveTo(r.x + 5 * ux, r.y + 5 * uy);
              ctx.lineTo(r.x - 9 * ux - 6 * uy, r.y - 9 * uy + 6 * ux);
              ctx.lineTo(r.x - 9 * ux + 6 * uy, r.y - 9 * uy - 6 * ux);
              ctx.fill();
            });
          };
          draw(c.corners, CORNERS, INK.chosen);
          draw(c.edges, EDGES, INK.result);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Example" options={PRESETS.map(({ value, label }) => ({ value, label }))} value={PRESETS.find((p) => p.x === x && p.y === y)?.value ?? ''} onValueChange={(v) => {
          const p = PRESETS.find((q) => q.value === v)!;
          show(p.x, p.y, g);
        }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <TextBox label="Do x" value={x} onChange={(v) => show(v, y, g)} error={'error' in X ? X.error : null} placeholder="R' D R" />
          <TextBox label="and y" value={y} onChange={(v) => show(x, v, g)} error={'error' in Y ? Y.error : null} placeholder="U" />
          <TextBox label="Set up with g first (may be empty)" value={g} onChange={(v) => show(x, y, v)} error={'error' in G ? G.error : null} placeholder="F" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!all.length} onClick={() => {
            cube.put(SOLVED);
            cube.play(all);
          }}>Watch it from solved</ActionButton>
          <ActionButton disabled={!all.length} onClick={() => cube.play(all)}>Do it once more</ActionButton>
          <ActionButton onClick={() => show(x, y, g === 'F' ? '' : 'F')}>{g === 'F' ? 'No setting up' : 'Set up with F'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={all.length} label="turns" />
          <DemoStat value={`${touched} of 20`} label="pieces disturbed" />
          <DemoStat value={c.order} label="repeats until solved" />
        </div>
        <DemoCallout>
          <span className="block font-mono">{all.length ? movesText(all) : 'No turns yet.'}</span>
          {touched === 0 ? (
            <>Nothing has changed: <em>x</em> and <em>y</em> commute, so undoing them in the same order as they were done puts everything back.</>
          ) : (
            <>
              {parts.length > 0 && <>It carries round {listed(parts)}. </>}
              {inPlace.length > 0 && <>{listed(inPlace)} {inPlace.length === 1 ? 'stays' : 'stay'} in place but {inPlace.length === 1 ? 'turns' : 'turn'} where {inPlace.length === 1 ? 'it is' : 'they are'}. </>}
              {touched <= 3 ? `The other ${20 - touched} pieces are back where they were.` : `${several(20 - touched, 'piece')} ${20 - touched === 1 ? 'is' : 'are'} left alone.`}
              {G && 'moves' in G && G.moves.length > 0 && ' Setting up has not changed the kind of effect, only which pieces feel it.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
