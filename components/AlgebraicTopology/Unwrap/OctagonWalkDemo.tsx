'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { reduceWord } from '@/lib/algebraic-topology/covers';
import { after, centre, dehn, letterMotion, move, segment, STILL, tilesNear, tiling, undo, type C, type Motion } from '@/lib/algebraic-topology/octagon';
import { Callout, disc, INK, Key, label, Legend, LETTER, plural, polyline, Stage, useGlide, wordText } from '../shared/kit';

const NAMES = 'abcdef';
/** A walk longer than this is replaced by a shorter one to the same tile, so that long wanderings stay quick to check. */
const LONG = 120;
interface Walk {
  /** How many sides have been crossed in all. */
  crossed: number;
  /** The sides crossed, or fewer that lead to the same tile. */
  word: number[];
  /** Takes the tile you are in to its place in the picture. */
  view: Motion;
}
function keep(t: ReturnType<typeof tiling>, word: number[], crossed: number, view: Motion): Walk {
  if (word.length <= LONG) return { word, crossed, view };
  const { steps } = dehn(t, word);
  return { word: steps[steps.length - 1].word, crossed, view };
}
/** Moves a view by a motion of the picture, and if the middle has left the tile, passes to the next one. */
function step(t: ReturnType<typeof tiling>, w: Walk, by: Motion): Walk {
  let view = after(by, w.view);
  const word = w.word.slice();
  for (let guard = 0; guard < 6; guard++) {
    const eye = move(undo(view), [0, 0]);
    const far = (m: Motion) => Math.hypot(...move(centre(eye), move(m, [0, 0])));
    let [best, k] = [far(STILL) - 1e-9, -1];
    t.across.forEach((m, i) => {
      const d = far(m);
      if (d < best) [best, k] = [d, i];
    });
    if (k < 0) break;
    view = after(view, t.across[k]);
    word.push(t.letters[k]);
  }
  return keep(t, word, w.crossed + word.length - w.word.length, view);
}
/** Walk over the universal covering of a surface with two or three handles, and let Dehn's rule say if the walk can shrink. */
export function OctagonWalkDemo() {
  const [g, setG] = useState(2);
  const t = useMemo(() => tiling(g), [g]);
  const [walk, setWalk] = useState<Walk>(() => ({ word: [1, 2, -1], crossed: 3, view: STILL }));
  const tiles = useMemo(() => {
    const line0 = Array.from({ length: t.sides }, (_, k): C => {
      const a = (2 * Math.PI * k) / t.sides;
      return [t.corner * Math.cos(a), t.corner * Math.sin(a)];
    });
    return tilesNear(t, 0.988, 420).map((x, i) => ({ even: x.word.length % 2 === 0, sides: line0.map((p, k) => segment(move(x.motion, p), move(x.motion, line0[(k + 1) % t.sides]), i < 9 * t.sides ? 16 : 5)) }));
  }, [t]);
  const glide = useGlide(1, 0.6);
  const plan = useRef<{ from: Walk; k: number; rest: number[] } | null>(null);
  const begin = (from: Walk, letters: number[]) => {
    plan.current = { from, k: t.letters.indexOf(letters[0]), rest: letters.slice(1) };
    glide.set(0);
    glide.go(1);
  };
  useEffect(() => {
    const p = plan.current;
    if (!p) return;
    const start = move(undo(p.from.view), [0, 0]);
    const z = segment(start, move(t.across[p.k], [0, 0]), 200)[Math.round(200 * glide.now)];
    const by = centre(move(p.from.view, z));
    if (glide.now < 1) return setWalk({ ...p.from, view: after(by, p.from.view) });
    const next = keep(t, [...p.from.word, t.letters[p.k]], p.from.crossed + 1, after(after(by, p.from.view), t.across[p.k]));
    plan.current = null;
    setWalk(next);
    if (p.rest.length) begin(next, p.rest);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows the glide only
  }, [glide.now]);
  const held = useRef<C>([0, 0]);
  const busy = plan.current !== null;
  const answer = useMemo(() => dehn(t, walk.word), [t, walk.word]);
  // The tiles walked through, seen from the one you are in.
  const track = useMemo(() => {
    const out: C[] = [[0, 0]];
    let m = STILL;
    for (let i = walk.word.length - 1; i >= 0; i--) {
      m = after(m, undo(letterMotion(t, walk.word[i])));
      out.push(move(m, [0, 0]));
    }
    return out;
  }, [t, walk.word]);
  const load = (n: number) => {
    plan.current = null;
    glide.set(1);
    setG(n);
    setWalk({ word: [1, 2, -1], crossed: 3, view: STILL });
  };
  const size = (w: number, h: number) => Math.min(w, h) / 2 - 10;
  const run = (letters: number[]) => {
    const home: Walk = { word: [], crossed: 0, view: STILL };
    setWalk(home);
    begin(home, letters);
  };
  return (
    <DemoFrame>
      <Stage
        label={`A disc tiled by polygons with ${t.sides} sides. You have crossed ${walk.crossed} sides.`}
        height={(w) => Math.min(560, Math.max(340, w * 0.7))}
        draw={(ctx, w, h) => {
          const R = size(w, h);
          const at = (z: C): [number, number] => {
            const q = move(walk.view, z);
            return [w / 2 + R * q[0], h / 2 - R * q[1]];
          };
          disc(ctx, w / 2, h / 2, R, '#1f1022');
          const odd = walk.word.length % 2 === 1;
          tiles.forEach((tile, i) => {
            const sides = tile.sides.map((s) => s.map(at));
            const [x, y] = sides[0][0];
            const wide = Math.hypot(sides[t.sides / 2][0][0] - x, sides[t.sides / 2][0][1] - y);
            if (wide < 2.2) return;
            ctx.fillStyle = i === 0 ? '#9f1239' : tile.even !== odd ? '#4c0d26' : '#2a1030';
            ctx.beginPath();
            sides.forEach((s, k) => s.forEach((p, j) => (k || j ? ctx.lineTo(...p) : ctx.moveTo(...p))));
            ctx.fill();
          });
          tiles.forEach((tile) => tile.sides.forEach((s, k) => {
            const p = s.map(at);
            const wide = Math.hypot(p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1]);
            if (wide > 2) polyline(ctx, p, LETTER[Math.abs(t.letters[k]) - 1], Math.min(4, 0.4 + wide / 40));
          }));
          if (track.length > 1) for (let i = 0; i + 1 < track.length; i++) polyline(ctx, segment(track[i], track[i + 1], 14).map(at), INK.loop, 2.5);
          const home = at(track[track.length - 1]);
          disc(ctx, ...home, 6, INK.law);
          if (track.length > 1) label(ctx, 'home', home[0], home[1] - 14, INK.law, 'center');
          disc(ctx, w / 2, h / 2, 7, INK.loop);
          t.letters.forEach((x, k) => {
            const a = (2 * Math.PI * (k + 0.5)) / t.sides;
            const p = at([t.middle * 0.82 * Math.cos(a), t.middle * 0.82 * Math.sin(a)]);
            label(ctx, wordText([x], NAMES), p[0], p[1], LETTER[Math.abs(x) - 1], 'center');
          });
        }}
        pointer={{
          start: (x, y, w, h) => {
            plan.current = null;
            const R = size(w, h);
            const z: C = [(x - w / 2) / R, (h / 2 - y) / R];
            held.current = z;
            return Math.hypot(...z) < 0.96 ? 0 : null;
          },
          move: (_, x, y, w, h) => {
            const R = size(w, h);
            const from = held.current;
            let q: C = [(x - w / 2) / R, (h / 2 - y) / R];
            const far = Math.hypot(...q);
            if (far > 0.94) q = [(q[0] * 0.94) / far, (q[1] * 0.94) / far];
            const by = after(undo(centre(q)), centre(from));
            held.current = q;
            setWalk((v) => step(t, v, by));
          },
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: [0.12, 0], ArrowLeft: [-0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
          if (!d) return;
          e.preventDefault();
          plan.current = null;
          setWalk((v) => step(t, v, centre(d as [number, number])));
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Surface below" value={g} onValueChange={load} options={[{ value: 2, label: 'Two handles: octagons' }, { value: 3, label: 'Three handles: 12-gons' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={busy} onClick={() => run(t.relator)}>Walk once round a corner</ActionButton>
          <ActionButton disabled={busy} onClick={() => run([1, 2, -1, -2])}>Walk a b a⁻¹ b⁻¹</ActionButton>
          <ActionButton onClick={() => { plan.current = null; setWalk({ word: [], crossed: 0, view: STILL }); }}>Start here</ActionButton>
        </div>
        <Legend>{Array.from({ length: 2 * g }, (_, l) => <Key key={l} colour={LETTER[l]}>{NAMES[l]}</Key>)}<Key colour={INK.loop}>the tiles you came through</Key></Legend>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Dehn’s rule on your word. The bright part is more than half of the way round a corner, and is swapped for the shorter rest.</p>
          <ol className="max-h-40 space-y-1 overflow-y-auto font-mono text-sm">
            {answer.steps.map((s, i) => (
              <li key={i} className="break-words">{s.word.length === 0 ? <span className="text-teal-300">1, the empty word</span> : s.word.map((x, j) => <span key={j} style={{ color: LETTER[Math.abs(x) - 1], opacity: s.length === 0 || (j >= s.at && j < s.at + s.length) ? 1 : 0.4 }}>{wordText([x], NAMES)} </span>)}</li>
            ))}
          </ol>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={walk.crossed} label={`sides crossed; ${reduceWord(walk.word).length} once steps back are dropped`} tone="amber" />
          <DemoStat value={answer.trivial ? 'yes' : 'no'} label="does the walk end in the tile where it began?" />
        </div>
        <Callout>{answer.trivial ? (walk.word.length ? `You are home. On the surface with ${g} handles this walk is a loop that can be pulled in to a dot.` : 'You are at home. Drag the disc: each side you cross writes a letter.') : `You are ${plural(answer.steps[answer.steps.length - 1].word.length, 'letter')} away after shortening. The word did not vanish, so the walk ended in another tile, and the loop it makes on the surface can never be pulled in.`}</Callout>
        <DemoNote>All tiles have the same size in the geometry of this disc, {t.sides} of them at each corner. Max Dehn showed in 1912 that a word for a loop that can shrink always holds more than half of a turn round some corner, so the rule never gets stuck too early.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
