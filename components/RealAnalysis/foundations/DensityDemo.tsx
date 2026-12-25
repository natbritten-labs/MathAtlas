'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { treePath } from '@/lib/real-analysis/line';
import { cmpQ, decimalQ, exact, floorDiv, mulQ, addQ, q, simplestBetween, subQ, textQ, toNumber, type Q } from '@/lib/real-analysis/rational';
import { Digits, INK, Key, Legend, MONO, SMALL, Stage, DemoCallout, box, clipTo, count, disc, line, makeFrame, ring, sci } from '../shared/kit';

const round = (x: number) => exact(String(Math.round(x * 1e4) / 1e4));
/** An irrational number between two fractions: a + (b − a)/√2, to 40 places. */
const HALF_ROOT = exact('0.7071067811865475244008443621048490392848');

/** Two points on the line, as close as you like, and the tree path to the simplest fraction between them. */
export function DensityDemo() {
  const [a, setA] = useState<Q>(() => round(0.36));
  const [b, setB] = useState<Q>(() => round(0.39));
  const [view, setView] = useState({ lo: 0, hi: 1 });
  const mid = useMemo(() => simplestBetween(a, b), [a, b]);
  const path = useMemo(() => treePath(mid, 4000), [mid]);
  const width = subQ(b, a);
  const N = floorDiv(width.d, width.n) + BigInt(1);
  const other = addQ(a, mulQ(width, HALF_ROOT));
  const closer = () => {
    // keep the fraction just found outside: move both ends to its lower side
    const w = mulQ(width, q(1, 10));
    const left = cmpQ(subQ(mid, a), subQ(b, mid)) >= 0;
    const nudge = mulQ(w, q(1, 100));
    setA(left ? subQ(mid, w) : addQ(mid, nudge));
    setB(left ? subQ(mid, nudge) : addQ(mid, w));
  };
  const [x0, x1] = [toNumber(a), toNumber(b)];
  const tiny = x1 - x0 < 1e-3 * (view.hi - view.lo);
  const levels = Math.min(path.length, 14);
  const reset = () => (setA(round(0.36)), setB(round(0.39)), setView({ lo: 0, hi: 1 }));

  return (
    <DemoFrame>
      <Stage
        height={400}
        label={`The simplest fraction between ${decimalQ(a, 6)} and ${decimalQ(b, 6)} is ${textQ(mid)}`}
        frame={(w, h) => makeFrame(w, h, [view.lo, view.hi], [-1, 15], { left: 18, right: 18, top: 10, bottom: 34 })}
        deps={[a, b, mid, view]}
        handles={tiny ? [] : [
          { id: 'a', label: 'lower point', axis: 'x', x: x0, y: -1, colour: INK.point, step: 0.001, set: (x) => setA(round(Math.max(view.lo, Math.min(x, x1 - 0.0005)))) },
          { id: 'b', label: 'upper point', axis: 'x', x: x1, y: -1, colour: INK.point, step: 0.001, set: (x) => setB(round(Math.min(view.hi, Math.max(x, x0 + 0.0005)))) },
        ]}
        draw={(ctx, f) => {
          const Y = (k: number) => f.y(13.6 - 13.6 * (1 - 0.8 ** Math.min(k, 13)));
          // the beam: only a fraction between the two points can stand in it
          const [l, r] = [f.x(x0), Math.max(f.x(x1), f.x(x0) + 1.5)];
          box(ctx, l, f.top, r - l, f.height, INK.pointSoft);
          line(ctx, l, f.top, l, f.top + f.height, INK.point, 1);
          line(ctx, r, f.top, r, f.top + f.height, INK.point, 1);
          clipTo(ctx, f, () => {
            // the whole tree, faintly, a few levels deep
            const branch = (lo: Q, hi: Q, k: number, px: number, py: number) => {
              if (k > 7) return;
              const m = q(lo.n + hi.n, lo.d + hi.d);
              const x = f.x(toNumber(m));
              if (py >= 0) line(ctx, px, py, x, Y(k), 'rgba(148, 163, 184, 0.28)');
              disc(ctx, x, Y(k), k > 5 ? 1.2 : 2, 'rgba(148, 163, 184, 0.5)');
              branch(lo, m, k + 1, x, Y(k));
              branch(m, hi, k + 1, x, Y(k));
            };
            branch(q(0), q(1), 0, 0, -1);
          });
          line(ctx, f.left, f.y(-1), f.left + f.width, f.y(-1), INK.axis, 2);
          // the way down to the answer
          const steps = path.length > levels ? [...path.slice(0, levels - 1), path[path.length - 1]] : path;
          ctx.font = MONO;
          steps.forEach((s, k) => {
            const x = f.x(toNumber(s));
            const last = k === steps.length - 1;
            if (k) line(ctx, f.x(toNumber(steps[k - 1])), Y(k - 1), x, Y(k), INK.curve, 2.2, path.length > levels && last ? [3, 4] : []);
          });
          steps.forEach((s, k) => {
            const x = f.x(toNumber(s));
            const last = k === steps.length - 1;
            if (last) {
              line(ctx, x, Y(k), x, f.y(-1), INK.curve, 1.5, [3, 3]);
              ctx.save();
              ctx.shadowColor = INK.curve;
              ctx.shadowBlur = 16;
              disc(ctx, x, Y(k), 6, INK.curve);
              ctx.restore();
            } else disc(ctx, x, Y(k), 3.5, INK.curve);
            const text = textQ(s);
            if (last || (k < 9 && text.length < 9)) {
              ctx.textAlign = x > f.w * 0.72 ? 'right' : 'left';
              ctx.fillStyle = last ? INK.text : INK.dim;
              const t = text.length > 22 ? `${text.slice(0, 9)}…/…` : text;
              const side = x > f.w * 0.72 ? -1 : 1;
              const wide = ctx.measureText(t).width;
              const at = side * (Math.max(0, side > 0 ? r - x : x - l) + 10);
              const from = last || Math.abs(at) > 60 ? side * 10 : at;
              box(ctx, x + from - (side < 0 ? wide : 0) - 3, Y(k) - 9, wide + 6, 17, 'rgba(10, 10, 26, 0.8)');
              ctx.fillStyle = last ? INK.text : INK.dim;
              ctx.fillText(t, x + from, Y(k) + (last ? 5 : 3));
            }
          });
          ring(ctx, f.x(toNumber(other)), f.y(-1), 4, INK.other);
          ctx.font = SMALL;
          ctx.fillStyle = INK.dim;
          ctx.textAlign = 'left';
          ctx.fillText('0', f.x(0), f.h - 8);
          ctx.textAlign = 'right';
          ctx.fillText('1', f.x(1), f.h - 8);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.point} dot>your two points</Key>
          <Key colour={INK.curve}>the way down the tree of fractions</Key>
          <Key colour={INK.other} dot>an irrational number between them</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={closer} disabled={mid.d.toString().length > 60}>Squeeze ten times closer, leaving that fraction out</ActionButton>
          <ActionButton onClick={reset}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={sci(toNumber(width))} label="distance between the points" tone="amber" />
          <DemoStat value={<Digits>{textQ(mid)}</Digits>} label="simplest fraction between them" className="[&>div:first-child]:whitespace-normal" />
          <DemoStat value={<Digits>{`${decimalQ(other, Math.min(38, mid.d.toString().length * 2 + 6))}…`}</Digits>} label="an irrational number between them" tone="blue" className="[&>div:first-child]:whitespace-normal" />
        </div>
        <DemoCallout>
          {`However small the distance, some whole number N makes 1/N smaller. Here N = ${N.toString().length < 16 ? count(Number(N)) : `a number with ${N.toString().length} digits`} will do, so the fractions with N underneath are too close together to jump over the gap. `}
          {tiny ? 'The beam is now thinner than a hair and the tree still finds a way into it.' : `At every fraction on the way down, the path turns towards the beam. It enters the beam after ${count(path.length)} ${path.length === 1 ? 'step' : 'steps'}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
