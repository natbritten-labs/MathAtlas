'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { HEX_STEPS, spindlePoints, vectorsV } from '@/lib/coloring-plane/constructions';
import { unitDistanceGraph } from '@/lib/coloring-plane/graph';
import { add, HALF_SPINDLE_TURN, keyOf, merge, ORIGIN, rotateAbout, SPINDLE_TURN, SIXTH, type Point } from '@/lib/coloring-plane/points';
import { solveColoring } from '@/lib/coloring-plane/solver';
import { Board, GraphView, PaintKey, plural } from '../shared/Kit';

const CAP = 150;
const BUDGET = 4000;
const TURNS = [
  { name: '60°', turn: SIXTH },
  { name: '33.6°', turn: SPINDLE_TURN },
  { name: '16.8°', turn: HALF_SPINDLE_TURN },
] as const;
/** The thirty directions, in order of angle. */
const COMPASS = vectorsV().sort((p, q) => (Math.atan2(p.y.value, p.x.value) + 2 * Math.PI + 1e-9) % (2 * Math.PI) - ((Math.atan2(q.y.value, q.x.value) + 2 * Math.PI + 1e-9) % (2 * Math.PI)));
const START: Point[] = merge([ORIGIN], HEX_STEPS.slice(0, 3));

/** Grow a unit-distance graph in exact coordinates. The page finds the fewest colors it needs. */
export function BuildAGraph() {
  const [points, setPoints] = useState<Point[]>(START);
  const [at, setAt] = useState(0);
  const [aim, setAim] = useState(8);
  const [history, setHistory] = useState<Point[][]>([]);
  const g = useMemo(() => unitDistanceGraph(points), [points]);
  const answer = useMemo(() => {
    for (let k = 1; k <= 5; k++) {
      const r = solveColoring({ n: g.n, edges: g.edges, k }, { maxConflicts: BUDGET });
      if (r.status === 'colorable') return { k, colors: r.colors!, sure: true };
      if (r.status === 'gave-up') {
        const more = solveColoring({ n: g.n, edges: g.edges, k: k + 1 }, { maxConflicts: BUDGET });
        return { k: k + 1, colors: more.colors ?? Array<number>(g.n).fill(-1), sure: false };
      }
    }
    // Five colors were ruled out, not given up on.
    return { k: 6, colors: Array<number>(g.n).fill(-1), sure: true };
  }, [g]);
  const here = Math.min(at, points.length - 1);
  const target = add(points[here], COMPASS[aim]);
  const known = points.findIndex((p) => keyOf(p) === keyOf(target));
  const change = (next: Point[]) => {
    if (next.length > CAP) return;
    setHistory((h) => [...h.slice(-30), points]);
    setPoints(next);
  };
  const tooBig = (t: Point) => merge(points, points.map((p) => rotateAbout(p, points[here], t))).length > CAP;
  // The aimed-at spot is drawn as an extra, uncolored point.
  const ghost = known < 0;
  const view = ghost ? { n: g.n + 1, xs: Float64Array.from([...g.xs, target.x.value]), ys: Float64Array.from([...g.ys, target.y.value]), edges: g.edges } : g;
  return (
    <DemoFrame>
      <Board>
        <GraphView g={view} colors={ghost ? [...answer.colors, -1] : answer.colors} height={340} radius={g.n > 60 ? 6 : g.n > 24 ? 9 : 12} ringed={[here]} bold={[[here, ghost ? g.n : known]]} label={`${plural(g.n, 'point')} and ${plural(g.edges.length, 'edge')}, colored with ${answer.k} colors`} onPick={(v) => { if (v < g.n) setAt(v); else change([...points, target]); }} />
        <PaintKey count={Math.min(7, Math.max(2, answer.k))} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Direction from the ringed point" value={aim} min={0} max={COMPASS.length - 1} displayValue={`${(((Math.atan2(COMPASS[aim].y.value, COMPASS[aim].x.value) * 180) / Math.PI + 360) % 360).toFixed(1)}°`} onValueChange={setAim} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!ghost || g.n >= CAP} onClick={() => change([...points, target])}>Add the gray point</ActionButton>
          {TURNS.map(({ name, turn }) => <ActionButton key={name} disabled={tooBig(turn)} onClick={() => change(merge(points, points.map((p) => rotateAbout(p, points[here], turn))))}>Copy, turn {name}</ActionButton>)}
          <ActionButton disabled={!history.length} onClick={() => { setPoints(history[history.length - 1]); setHistory(history.slice(0, -1)); setAt(0); }}>Undo</ActionButton>
          <ActionButton onClick={() => { change(START); setAt(0); }}>Start again</ActionButton>
          <ActionButton onClick={() => { change(spindlePoints()); setAt(0); }}>Spindle</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={g.n} label="points" />
          <DemoStat value={g.edges.length} label="pairs exactly one apart" />
          <DemoStat value={!answer.sure ? '?' : answer.k > 5 ? '6 or more' : answer.k} label="colors needed" />
        </div>
        <DemoCallout>
          {!answer.sure
            ? <>The solver gave up on {answer.k - 1} colors after {BUDGET.toLocaleString('en-US')} dead ends. That says nothing either way.</>
            : answer.k <= 3
              ? <>{answer.k === 1 ? 'One color does' : `${answer.k} colors do`} for this one, and that proves nothing about the plane. Press a point to ring it, add neighbors, then copy and turn the whole picture about the ringed point.</>
              : answer.k === 4
                ? <>Your graph needs four colors, so the plane does too: that is a proof. To beat four you would need a graph that defeats every four-coloring. The smallest reported by December 2026 has 440 points.</>
                : <>The solver finds no way with {answer.k - 1} colors, so this graph needs {answer.k === 5 ? 'five' : 'at least six'}, with fewer points than any graph on record. Check it with a second program before you believe it.</>}
        </DemoCallout>
        <DemoNote>Coordinates are kept as exact square roots, so an edge means a distance of exactly one. Up to {CAP} points.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
