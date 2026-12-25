'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { abs, add, cx, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { follow, lasso, permutation, sheetsOf } from '@/lib/algebraic-geometry/monodromy';
import { degreeIn } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, Key, label, Legend, PIECES, PolyInput, polyline, usePoly, useSimLoop, useStill } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';

const LIST = [
  { name: 'Two sheets, three points', value: 'y^2 - x^3 + 2x' },
  { name: 'Square root', value: 'y^2 - x' },
  { name: 'Cube root', value: 'y^3 - x' },
  { name: 'Three sheets', value: 'y^3 - 3y - 2x' },
  { name: 'Four sheets', value: 'y^4 - 2y^2 - x' },
];
interface Walker {
  at: Complex;
  y: Complex[];
  /** Where the walk has been, and what each y has drawn. */
  road: Complex[];
  trails: Complex[][];
}
const FONT = 'bold 12px ui-sans-serif, system-ui, sans-serif';

export function WalkTheSheets() {
  const state = usePoly(LIST[0].value, 'xy', { maxDegree: 5, check: (p) => (degreeIn(p, 1) < 2 ? 'Type an equation with y² or a higher power of y in it.' : null) });
  const s = useMemo(() => sheetsOf(state.poly), [state.poly]);
  const fresh = useMemo((): Walker => ({ at: s.base, y: s.start, road: [s.base], trails: s.start.map((y) => [y]) }), [s]);
  // the first view shows one trip already made
  const [saved, setSaved] = useState<{ s: typeof s; w: Walker }>(() => {
    const f = follow(s, s.start, lasso(s, 0), true);
    return { s, w: f ? { at: s.base, y: f.end, road: f.walk.x, trails: s.start.map((_, i) => f.walk.y.map((row) => row[i])) } : fresh };
  });
  const w = saved.s === s ? saved.w : fresh;
  const [plan, setPlan] = useState<Complex[] | null>(null);
  const [shut, setShut] = useState(false);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const reach = Math.max(1, ...s.branch.map(abs), abs(s.base)) * 1.12;
  const tall = Math.max(1, ...w.trails.flat().map(abs), ...s.start.map(abs)) * 1.15;
  const step = (from: Walker, to: Complex): Walker | null => {
    // keep a small distance from every branch point
    for (const b of s.branch) if (abs(sub(to, b)) < 0.03 * reach) return null;
    const f = follow(s, from.y, [from.at, to]);
    if (!f) return null;
    return { at: to, y: f.end, road: [...from.road, to].slice(-900), trails: from.trails.map((t, i) => [...t, f.end[i]].slice(-900)) };
  };
  const move = (path: readonly Complex[], from: Walker = w) => {
    let cur = from;
    for (const p of path) {
      const parts = Math.max(1, Math.ceil(abs(sub(p, cur.at)) / (0.02 * reach)));
      const a = cur.at;
      for (let k = 1; k <= parts; k++) {
        const n = step(cur, add(a, scale(sub(p, a), k / parts)));
        if (!n) {
          setShut(true);
          setSaved({ s, w: cur });
          return cur;
        }
        cur = n;
      }
    }
    setShut(false);
    setSaved({ s, w: cur });
    return cur;
  };
  useSimLoop((dt) => {
    if (!plan?.length) return setPlan(null);
    let left = dt * reach * 1.3;
    const go: Complex[] = [];
    const rest = [...plan];
    let here = w.at;
    while (rest.length && left > 0) {
      const d = abs(sub(rest[0], here));
      if (d <= left) {
        here = rest.shift()!;
        left -= d;
      } else {
        here = add(here, scale(sub(rest[0], here), left / d));
        left = 0;
      }
      go.push(here);
    }
    move(go);
    setPlan(rest.length ? rest : null);
  }, !!plan, box);
  const round = (i: number) => {
    const path = [s.base, ...lasso(s, i).slice(1)];
    const cur = abs(sub(w.at, s.base)) < 1e-9 ? { ...w, road: [w.at], trails: w.y.map((y) => [y]) } : fresh;
    if (still) return void move(path, cur);
    setSaved({ s, w: cur });
    setPlan(path);
  };
  const home = abs(sub(w.at, s.base)) < 0.02 * reach;
  const places = useMemo(() => (home ? permutation(s.start, w.y) : null), [home, s, w.y]);
  const moved = places?.filter((v, i) => v !== i).length ?? 0;
  const walked = w.road.length > 3;
  const draw = (ctx: CanvasRenderingContext2D, pts: readonly Complex[], X: (v: number) => number, Y: (v: number) => number, colour: string, width: number) => {
    polyline(ctx, pts.map((p) => [X(p.re), Y(p.im)] as [number, number]), colour, width);
  };
  return (
    <DemoFrame>
      <div ref={box} className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0, cy: 0, span: reach }}
          className="aspect-square"
          label={`The x-plane with ${s.branch.length} branch points`}
          deps={[s, w]}
          handles={[{ id: 'x', x: w.at.re, y: w.at.im, label: 'x, a complex number', colour: '#ffffff', tag: 'x' }]}
          onMove={(_, x, y) => { setPlan(null); move([cx(x, y)]); }}
          draw={(ctx, f) => {
            draw(ctx, w.road, f.x, f.y, 'rgba(226, 232, 240, 0.7)', 2);
            mark(ctx, f.x(s.base.re), f.y(s.base.im), 'ring', INK.found, 12);
            s.branch.forEach((b, i) => {
              mark(ctx, f.x(b.re), f.y(b.im), 'cross', INK.singular, 6);
              label(ctx, `${i + 1}`, f.x(b.re) + 10, f.y(b.im) - 11, INK.singular, 'left', FONT);
            });
            label(ctx, 'values of x', 12, 14, INK.text, 'left', FONT);
          }}
        />
        <Plane
          window={{ cx: 0, cy: 0, span: tall }}
          className="aspect-square border-t sm:border-l sm:border-t-0"
          label={`The y-plane with the ${s.n} values of y`}
          deps={[s, w]}
          draw={(ctx, f) => {
            s.start.forEach((y, i) => {
              mark(ctx, f.x(y.re), f.y(y.im), 'ring', PIECES[i % PIECES.length], 11);
              label(ctx, `${i + 1}`, f.x(y.re) + 14, f.y(y.im) - 13, PIECES[i % PIECES.length], 'left', FONT);
            });
            w.trails.forEach((t, i) => draw(ctx, t, f.x, f.y, PIECES[i % PIECES.length], 2.4));
            w.y.forEach((y, i) => mark(ctx, f.x(y.re), f.y(y.im), 'disc', PIECES[i % PIECES.length], 7));
            label(ctx, 'values of y', 12, 14, INK.text, 'left', FONT);
          }}
        />
      </div>
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples items={LIST} onPick={state.setText} />
        <div className="flex flex-wrap gap-2">
          {s.branch.slice(0, 8).map((_, i) => <ActionButton key={i} primary={i === 0} onClick={() => round(i)}>Once round {i + 1}</ActionButton>)}
          <ActionButton onClick={() => { setPlan(null); setSaved({ s, w: fresh }); }}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={s.n} label="sheets: values of y for each x" />
          <DemoStat value={s.branch.length} label="places where two of them can meet" />
          <DemoStat value={places ? places.map((v) => v + 1).join(' ') : 'away'} label="where values 1, 2, … now sit" />
        </div>
        <Legend>
          <Key colour={INK.singular} dot>branch point (cross)</Key>
          <Key colour={INK.found} dot>home (ring)</Key>
          <Key colour={PIECES[0]}>the path of value 1, and so on</Key>
        </Legend>
        <DemoCallout>
          {shut ? (
            <p><strong>Too close.</strong> At a branch point two values of y become equal, and after that nobody can say which is which. Go round it instead.</p>
          ) : !home ? (
            <p><strong>Each value of y moves smoothly.</strong> For one x there are {s.n} values of y, and they travel as x travels. Bring x back to the green ring by any road you like and see where they have gone.</p>
          ) : !walked ? (
            <p><strong>Take x for a walk.</strong> Drag it round one of the crosses and back to the green ring, or press a button. The coloured dots are the values of y, and the numbered rings show where each one started.</p>
          ) : moved ? (
            <p><strong>x is home, but y is not.</strong> {moved === 2 ? 'Two values have changed places.' : `${moved} values have moved to each other’s places.`} So they were never separate formulas. They are different floors of one building, and the walk took you from one floor to another.</p>
          ) : (
            <p><strong>Everything is back in its own place.</strong> Either the road went round no branch point, or the changes cancelled out. Going round the same simple one twice does that.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
