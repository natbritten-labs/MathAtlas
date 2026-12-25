'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import type { Edge, Pt } from '@/lib/graph-theory/graph';
import { improveOnce, localSearch, lowerBound, nearestNeighbour, shortestTour, tourLength } from '@/lib/graph-theory/tours';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, percent, several, useAspect, useSimLoop, usePositions } from '../shared/kit';

const EXACT = 12;
const SHAKES = 40;
/** Cities scattered so that no two sit on top of each other. */
export function scatter(n: number, seed: number): Pt[] {
  const rand = makeRandom(seed);
  const out: Pt[] = [];
  for (let k = 0; out.length < n && k < 4000; k++) {
    const p: Pt = [1.9 * rand() - 0.95, 1.8 * rand() - 0.9];
    if (out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.1 / Math.sqrt(n))) out.push(p);
    else if (k > 2500) out.push(p);
  }
  return out;
}
const loop = (t: readonly number[], closed: boolean): Edge[] => t.flatMap((v, i): Edge[] => (i + 1 < t.length ? [[v, t[i + 1]]] : closed && t.length > 2 ? [[v, t[0]]] : []));

export function TourRace() {
  const [n, setN] = useState(24);
  const [seed, setSeed] = useState(4);
  const { at, set, move } = usePositions(() => scatter(24, 4));
  const [mine, setMine] = useState<readonly number[]>(() => nearestNeighbour(scatter(24, 4)).slice(0, 5));
  const [rival, setRival] = useState(false);
  const [why, setWhy] = useState(false);
  const [polish, setPolish] = useState(false);
  const wait = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const aspect = useAspect(box);
  const pts = useMemo(() => at.map(([x, y]): Pt => [aspect * x, y]), [at, aspect]);
  const done = mine.length === pts.length;
  // The computer searches a little in every picture. While a city is dragged it only mends its tour, and shakes it again afterwards.
  const key = `${n} ${seed}`;
  const [found, setFound] = useState<{ key: string; pts: readonly Pt[]; order: number[]; left: number } | null>(null);
  const mended = found?.key === key ? found : null;
  const luck = useRef(makeRandom(7));
  const wanted = rival || done;
  const searching = wanted && n > EXACT && (mended?.pts !== pts || mended.left > 0);
  useSimLoop(() => {
    const fresh = mended?.pts !== pts;
    const order = localSearch(pts, luck.current, fresh ? 0 : 2, mended?.order);
    setFound({ key, pts, order, left: fresh ? SHAKES : mended.left - 2 });
  }, searching, box);
  const exact = useMemo(() => (wanted && pts.length <= EXACT ? shortestTour(pts) : null), [wanted, pts]);
  const best = !wanted ? null : n <= EXACT ? exact : mended?.order ?? null;
  const bound = useMemo(() => (best ? lowerBound(pts, 300, tourLength(pts, best)) : null), [best, pts]);
  const own = tourLength(pts, mine) * 100 - (done || mine.length < 2 ? 0 : 100 * Math.hypot(pts[mine[0]][0] - pts[mine[mine.length - 1]][0], pts[mine[0]][1] - pts[mine[mine.length - 1]][1]));
  const theirs = best ? tourLength(pts, best) * 100 : 0;
  const low = bound ? Math.min(100 * bound.bound, theirs) : 0;
  const proved = n <= EXACT || (best !== null && theirs - low < 0.05);
  const fresh = (m: number, s: number) => {
    setN(m);
    setSeed(s);
    set(scatter(m, s));
    setMine([]);
    setRival(false);
    setWhy(false);
    setPolish(false);
  };
  const better = useMemo(() => (done ? improveOnce(pts, mine) : null), [done, pts, mine]);
  useSimLoop((dt) => {
    wait.current += dt;
    if (wait.current < 0.4) return;
    wait.current = 0;
    if (better) setMine(better);
    else setPolish(false);
  }, polish && done, box);

  const edges = loop(mine, done);
  const under = ({ ctx, x, y }: Pen) => {
    const draw = (list: readonly (readonly [number, number])[], colour: string, width: number, dash: number[] = []) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (const [a, b] of list) {
        ctx.moveTo(x(at[a][0]), y(at[a][1]));
        ctx.lineTo(x(at[b][0]), y(at[b][1]));
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    if (rival && best) draw(loop(best, true), INK.otherSoft, 13);
    if (rival && best && !mine.length) draw(loop(best, true), INK.other, 2.5);
    if (why && bound) draw(bound.edges, INK.warn, 2.5, [3, 5]);
  };
  const over100 = (v: number) => percent(low > 0 ? v / low - 1 : 0, 1);
  const last = mine[mine.length - 1];
  return (
    <DemoFrame>
      <div ref={box}>
        <GraphBoard
          graph={{ n: at.length, edges }}
          at={at}
          under={under}
          onMove={(v, p) => (setPolish(false), move(v, p))}
          onVertex={(v) => {
            setPolish(false);
            if (done) return;
            if (v === last) setMine(mine.slice(0, -1));
            else if (!mine.includes(v)) setMine([...mine, v]);
          }}
          node={(v) => ({ r: 8, fill: v === last && !done ? '#ffffff' : mine.includes(v) ? INK.pick : INK.node })}
          edge={() => ({ colour: INK.pick, width: 3.5 })}
          className="h-[340px] sm:h-[520px]"
          label={`${n} cities to visit.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMine(mine.slice(0, -1))} disabled={!mine.length || done}>Step back</ActionButton>
          <ActionButton onClick={() => (setMine([]), setPolish(false))} disabled={!mine.length}>Clear my tour</ActionButton>
          <ActionButton onClick={() => setMine(finish(pts, mine))} disabled={done}>{mine.length ? 'Finish by nearest city' : 'Always go to the nearest'}</ActionButton>
          <ActionButton primary onClick={() => setPolish(!polish)} disabled={!done || (!better && !polish)}>{polish ? 'Stop' : 'Improve mine, move by move'}</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={rival} onPressedChange={setRival}>Computer’s tour (blue)</ToggleButton>
          <ToggleButton pressed={why} onPressedChange={(v) => (setWhy(v), v && setRival(true))}>Lower bound (rose dots)</ToggleButton>
          <ActionButton onClick={() => fresh(n, seed + 1)}>New cities</ActionButton>
        </div>
        <LabeledSlider label="Cities" value={n} min={5} max={60} onValueChange={(m) => fresh(m, seed)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={mine.length > 1 ? own.toFixed(0) : '—'} label={done ? 'your tour' : `your way through ${mine.length} of ${n}`} />
          <DemoStat value={best ? theirs.toFixed(0) : '?'} label={n <= EXACT ? 'the shortest tour, exact' : 'the computer’s tour'} />
          <DemoStat value={bound ? low.toFixed(0) : '?'} label="no tour can be shorter than this" />
        </div>
        <DemoCallout>
          {!done
            ? mine.length ? `${several(n - mine.length, 'city', 'cities')} to go. Tap the one you would visit next, or the last one again to take it back.` : 'Tap the cities in the order you would visit them. The way home is added at the end. You can also drag the cities.'
            : !best || searching ? 'Your tour is complete. The computer is still looking for its own.'
            : own <= theirs + 0.05
              ? own < theirs - 0.05 ? `You beat the computer’s search, and you are at most ${over100(own)} above the best possible.` : proved ? 'Your tour is as short as any tour can be.' : `You match the computer. Neither of you is more than ${over100(own)} above the best possible.`
              : `Your tour is ${percent(own / theirs - 1, 1)} longer than the ${n <= EXACT ? 'shortest there is' : 'computer’s'}. ${better ? 'Some single move still makes it shorter. Let the computer show you.' : 'No single move makes it shorter, so it is a dead end for this kind of search: good, and not the best.'}`}
          {best && !searching && n > EXACT && ` ${proved ? 'The bound meets the computer’s tour, which proves that it is the shortest.' : `The computer’s tour is proved to be within ${over100(theirs)} of the shortest.`}`}
        </DemoCallout>
        <DemoNote>
          Up to {EXACT} cities the shortest tour is exact (Held and Karp, 1962). Beyond that the blue tour comes from a search that turns stretches round and moves cities until nothing helps, then shakes the tour and tries again. The bound holds for every tour, up to rounding. It is a cheapest tree with one loop, made dearer by tolls on the cities (Held and Karp, 1970).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** Carries on from a tour already begun, always to the nearest city not visited. */
function finish(pts: readonly Pt[], begun: readonly number[]): number[] {
  if (!begun.length) return nearestNeighbour(pts);
  const out = [...begun];
  while (out.length < pts.length) {
    const [x, y] = pts[out[out.length - 1]];
    let next = -1;
    let near = Infinity;
    pts.forEach(([a, b], v) => {
      const d = Math.hypot(a - x, b - y);
      if (d < near && !out.includes(v)) [next, near] = [v, d];
    });
    out.push(next);
  }
  return out;
}
