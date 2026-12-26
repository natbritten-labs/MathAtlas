'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { orders, placesOf, stepsBetween, toThree, wayBetween } from '@/lib/polytopes/puzzles';
import { edgesOf, meshFromPoints } from '@/lib/polytopes/solids';
import { mix, scale } from '@/lib/polytopes/vec';
import { Callout, HUES, INK, plural, useSimLoop } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { nearestCorner, solid } from '../shared/solid';

const ALL = orders(4);
const MESH = meshFromPoints(ALL.map((o) => scale(toThree(placesOf(o)), 0.5)));
/** The hull lists its corners in its own order: find the order of tiles that belongs to each. */
const ORDER = MESH.points.map((p) => ALL.find((o) => scale(toThree(placesOf(o)), 0.5).every((v, i) => Math.abs(v - p[i]) < 1e-9))!);
const GRAPH = stepsBetween(MESH);
const EDGES = edgesOf(MESH.faces);
const PLACE = [INK.shape, INK.answer, INK.partner];
const NAMES = ['first two', 'middle two', 'last two'];
const PAIRS = ['12', '13', '14', '23', '24', '34'];
const TILE = [HUES[0], HUES[1], HUES[2], HUES[3]];
/** Which neighbours were swapped between two orders. */
const swapOf = (a: readonly number[], b: readonly number[]) => a.findIndex((v, i) => v !== b[i]);
const across = (i: number, place: number) => GRAPH.near[i].find((j) => swapOf(ORDER[i], ORDER[j]) === place)!;
const find = (o: readonly number[]) => ORDER.findIndex((p) => p.every((v, i) => v === o[i]));
const inversions = (o: readonly number[]) => o.reduce((s, v, i) => s + o.slice(i + 1).filter((w) => w < v).length, 0);
/** Every way to order four tiles is a corner, every swap of neighbours an edge. */
export function OrdersDemo() {
  const [trail, setTrail] = useState<number[]>(() => [nearestCorner(MESH.points)]);
  const [paint, setPaint] = useState<'place' | 'pair'>('place');
  const [plan, setPlan] = useState<number[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const at = trail[trail.length - 1];
  const now = ORDER[at];
  const go = (to: number) => setTrail((t) => [...t, to].slice(-13));
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.65) return;
    clock.current = 0;
    go(plan[0]);
    setPlan(plan.slice(1));
  }, plan.length > 0, box);
  const send = (to: number) => {
    clock.current = 0.4;
    setPlan(wayBetween(GRAPH.near, GRAPH.steps, at, to).slice(1));
  };
  const shape = useMemo<Shape3>(() => {
    const s = solid(MESH, { colour: (k) => (MESH.faces[k].length === 4 ? '#334155' : '#475569'), alpha: 0.55, corners: INK.law, cornerIds: true, ball: 0.045 });
    s.rods = EDGES.map(([a, b]) => {
      const i = swapOf(ORDER[a], ORDER[b]);
      const pair = [ORDER[a][i], ORDER[a][i + 1]].sort().join('');
      return { from: MESH.points[a], to: MESH.points[b], colour: paint === 'place' ? PLACE[i] : HUES[PAIRS.indexOf(pair)], r: 0.022 };
    });
    for (let i = 1; i < trail.length; i++) s.rods.push({ from: MESH.points[trail[i - 1]], to: MESH.points[trail[i]], colour: INK.law, r: 0.036 });
    s.balls![at] = { at: MESH.points[at], colour: INK.law, r: 0.1, id: at };
    s.labels = [{ at: scale(MESH.points[at], 1.13), text: now.join(' '), colour: INK.law }];
    GRAPH.near[at].forEach((j) => {
      const k = swapOf(now, ORDER[j]);
      s.labels!.push({ at: scale(MESH.points[j], 1.13), text: ORDER[j].join(' '), colour: INK.dim });
      s.labels!.push({ at: scale(mix(MESH.points[at], MESH.points[j], 0.5), 1.06), text: `${now[k]}↔${now[k + 1]}`, colour: paint === 'place' ? PLACE[k] : HUES[PAIRS.indexOf([now[k], now[k + 1]].sort().join(''))] });
    });
    return s;
  }, [trail, at, now, paint]);
  const wrong = inversions(now);
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 label={`A solid with 24 corners, one for each order of four tiles. You are at ${now.join(' ')}`} height={(w) => Math.min(520, Math.max(340, w * 0.66))} reach={1.3} shape={shape} onTap={(h) => h.kind === 'ball' && h.id !== at && send(h.id)} />
      </div>
      <DemoControls>
        <div className="flex justify-center gap-2" aria-live="polite" aria-label={`Order: ${now.join(', ')}`}>
          {now.map((v, i) => (
            <span key={v} className="flex items-center gap-2">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg font-mono text-xl font-bold text-slate-950" style={{ background: TILE[v - 1] }}>{v}</span>
              {i < 3 && (
                <button type="button" aria-label={`Swap ${v} and ${now[i + 1]}`} onClick={() => { setPlan([]); go(across(at, i)); }} className="min-h-11 rounded-md border px-1.5 text-sm font-semibold" style={{ borderColor: PLACE[i], color: PLACE[i] }}>
                  ⇄
                </button>
              )}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => send(find([1, 2, 3, 4]))}>Sort them</ActionButton>
          <ActionButton onClick={() => send(find([...now].reverse()))}>Go as far as possible</ActionButton>
          <ActionButton onClick={() => { setPlan([]); setTrail([at]); }}>Clear the trail</ActionButton>
        </div>
        <OptionGroup aria-label="Colours of the edges" value={paint} onValueChange={setPaint} options={[{ value: 'place', label: 'Colour by where the swap is' }, { value: 'pair', label: 'Colour by which tiles swap' }]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={wrong} label="pairs in the wrong order" />
          <DemoStat value={GRAPH.steps[at][find([1, 2, 3, 4])]} label="steps to 1 2 3 4" />
          <DemoStat value={GRAPH.across} label="steps to the opposite corner" />
        </div>
        <Callout>
          {plan.length
            ? `On the way: ${plural(plan.length, 'swap')} to go.`
            : wrong === 0
              ? 'All in order. From here every swap puts one pair out of order.'
              : paint === 'pair'
                ? 'Edges of one colour swap the same two tiles, and they all run in the same direction. There are six pairs, so six directions.'
                : `Three edges leave every corner: swap the ${NAMES[0]}, the ${NAMES[1]} or the ${NAMES[2]}. Each step mends or spoils exactly one pair, so sorting takes as many steps as there are pairs in the wrong order: ${wrong}.`}
        </Callout>
        <DemoNote>Nothing here was drawn by hand. The corner for an order has as coordinates the places of tiles 1, 2, 3 and 4. Four numbers that add up to 10 have room in three dimensions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
