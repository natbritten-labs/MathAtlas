'use client';

import React, { useMemo, useRef, useState } from 'react';
import { group } from '@/lib/group-theory/catalogue';
import { invertWord, parseWord, reduceWord, wordText } from '@/lib/group-theory/enumerate';
import { times, words, type FiniteGroup } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, INK, LETTERS, OptionGroup, TextBox, alpha, several, useStill, label } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';

const GROUPS: { name: string; start: string }[] = [
  { name: 'D_4', start: 'a b a b' }, { name: 'Q_8', start: 'a a b b' }, { name: 'D_6', start: 'a b a' }, { name: 'A_4', start: 'a b a b' }, { name: 'S_4', start: 'a b a b a' }, { name: 'A_5', start: 'a b a b a b' },
];
/** Where each letter of a word leads, starting anywhere. Letter 2g is a generator and 2g + 1 undoes it. */
export function walk(G: FiniteGroup, gens: readonly number[], w: readonly number[], from = 0): number[] {
  const out = [from];
  for (const s of w) out.push(times(G, out.at(-1)!, s % 2 ? G.inv[gens[s >> 1]] : gens[s >> 1]));
  return out;
}

/** A word as it can be typed. */
const typed = (w: readonly number[], letters: string) => (w.length ? wordText(w, letters).replace(/[{}]/g, '').replace(/−/g, '-') : '');

/** Spell a word and walk it through the diagram. A walk that closes from one dot closes from all of them. */
export function PathTracer() {
  const [name, setName] = useState('A_4');
  const G = group(name);
  const gens = G.gens;
  const letters = 'abcd'.slice(0, gens.length);
  const [text, setText] = useState('a b a b');
  const parsed = useMemo(() => parseWord(text || 'e', letters), [text, letters]);
  const w = useMemo(() => ('word' in parsed ? parsed.word.slice(0, 60) : []), [parsed]);
  const [from, setFrom] = useState(0);
  const path = useMemo(() => walk(G, gens, w, from), [G, gens, w, from]);
  const end = path.at(-1)!;
  const move = walk(G, gens, w).at(-1)!;
  const closed = move === 0;
  const links = useMemo(() => arrowsOf(G, gens), [G, gens]);
  const best = useMemo(() => {
    // Shortest over generators and their inverses.
    const all = gens.flatMap((g) => [g, G.inv[g]]);
    return words(G, all).word(move);
  }, [G, gens, move]);
  const step = useRef(w.length);
  const still = useStill();
  const add = (more: readonly number[]) => {
    step.current = w.length;
    setText(typed([...w, ...more], letters));
  };
  const replay = () => (step.current = 0);
  const spelled = wordText(w, letters);

  return (
    <DemoFrame>
      <GraphView
        id={name}
        n={G.n}
        links={links}
        twoWay={gens.map((g) => times(G, g, g) === 0)}
        height={430}
        spin={0.1}
        label={`A walk of ${w.length} steps through a Cayley diagram with ${G.n} dots. ${closed ? 'It comes back to where it started.' : 'It ends somewhere else.'} Tap a dot to start from it.`}
        colour={(i) => (i === end && !closed ? INK.chosen : i === from ? INK.home : INK.idle)}
        size={(i) => (i === from || i === end ? 1.3 : 0.9)}
        look={() => ({ opacity: 0.34 })}
        onTap={(i) => {
          setFrom(i);
          replay();
        }}
        frame={(dt) => {
          if (step.current >= w.length) return false;
          step.current = still ? w.length : Math.min(w.length, step.current + dt * 3.2);
          return true;
        }}
        over={(ctx, at) => {
          const done = Math.min(step.current, w.length);
          // A step along an arrow already used is drawn beside it.
          const used = new Map<string, number>();
          for (let i = 0; i < Math.ceil(done); i++) {
            const [u, v] = [at(path[i]), at(path[i + 1])];
            const [lo, hi] = [Math.min(path[i], path[i + 1]), Math.max(path[i], path[i + 1])];
            const before = used.get(`${lo}/${hi}`) ?? 0;
            used.set(`${lo}/${hi}`, before + 1);
            const d = Math.max(1, Math.hypot(v.x - u.x, v.y - u.y));
            const aside = ((before % 2 ? 1 : -1) * Math.ceil(before / 2) * 6 * (path[i] === lo ? 1 : -1)) / d;
            const [ox, oy] = [-(v.y - u.y) * aside, (v.x - u.x) * aside];
            const [p, q] = [{ x: u.x + ox, y: u.y + oy }, { x: v.x + ox, y: v.y + oy }];
            const t = Math.min(1, done - i);
            const [x, y] = [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t];
            ctx.lineCap = 'round';
            for (const [width, colour] of [[8, INK.background], [4.5, LETTERS[w[i] >> 1]]] as const) {
              ctx.strokeStyle = colour;
              ctx.lineWidth = width;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(x, y);
              ctx.stroke();
            }
            if (t < 1 || i === w.length - 1) {
              ctx.fillStyle = alpha(INK.home, 0.95);
              ctx.beginPath();
              ctx.arc(x, y, 6, 0, 2 * Math.PI);
              ctx.fill();
            }
          }
          ctx.lineCap = 'butt';
          const word = (i: number, t: string) => label(ctx, t, at(i).x, at(i).y - 21, INK.home, 'center', '600 13px ui-sans-serif, system-ui, sans-serif');
          word(from, closed && w.length ? 'start and end' : 'start');
          if (end !== from) word(end, 'end');
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((g) => ({ value: g.name, label: <MathText>{g.name}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setFrom(0);
          const t = GROUPS.find((g) => g.name === v)!.start;
          step.current = 0;
          setText(t);
        }} />
        <div className="flex flex-wrap items-center gap-2">
          {gens.map((g, i) => (
            <React.Fragment key={g}>
              <ActionButton onClick={() => add([2 * i])}><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: LETTERS[i] }} />{letters[i]}</ActionButton>
              {times(G, g, g) !== 0 && <ActionButton onClick={() => add([2 * i + 1])}>{letters[i]}<sup>−1</sup></ActionButton>}
            </React.Fragment>
          ))}
          <ActionButton onClick={() => {
            step.current = w.length;
            setText(typed(w.slice(0, -1), letters));
          }} disabled={!w.length}>Take one back</ActionButton>
          <ActionButton primary onClick={() => add(w)} disabled={!w.length || w.length > 24}>Repeat it all</ActionButton>
          <ActionButton onClick={() => setText('')} disabled={!text}>Clear</ActionButton>
        </div>
        <TextBox label="Word, for example a b^2 a^-1" value={text} onChange={(v) => {
          step.current = 0;
          setText(v);
        }} error={'error' in parsed ? parsed.error : null} />
        <DemoCallout>
          {!w.length ? (
            <>Press letters to walk. Each letter is an arrow of its own colour, and an inverse goes against the arrow.</>
          ) : closed ? (
            <>
              <strong className="font-mono"><MathText>{spelled}</MathText></strong> comes back to the start, so in this group it equals <em>e</em>. That is called a <strong>relation</strong>. Tap any other dot and the same word closes up from there too.
            </>
          ) : (
            <>
              <strong className="font-mono"><MathText>{spelled}</MathText></strong> leads to a different dot from every start. {best.length < reduceWord(w).length ? <>A shorter word for the same move is <strong className="font-mono"><MathText>{wordText(best, letters)}</MathText></strong>.</> : <>No word for this move is shorter than {several(best.length, 'letter')}.</>} Undo it with <strong className="font-mono"><MathText>{wordText(invertWord(w), letters)}</MathText></strong>.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
