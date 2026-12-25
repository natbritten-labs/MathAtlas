'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { canShrink, corner, cut, isMinimal, nameOf, selfMeeting, shrink, STARTS, type Toric } from '@/lib/algebraic-geometry/toric';
import { DemoCallout, INK, Key, label, Legend, plural } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';

const MOST = 14;
const FONT = 'bold 13px ui-sans-serif, system-ui, sans-serif';
const show = (n: number) => `${n}`.replace('-', '−');

export function SimplifyASurface() {
  const [start, setStart] = useState(0);
  const [past, setPast] = useState<Toric[]>(() => {
    const a = STARTS[0].edges;
    const b = cut(a, 0);
    const c = cut(b, 2);
    return [a, b, c, cut(c, 2)];
  });
  const t = past[past.length - 1];
  const push = (n: Toric) => setPast((s) => [...s, n].slice(-60));
  const corners = useMemo(() => t.map((_, i) => corner(t, i)), [t]);
  const box = useMemo(() => {
    const [xs, ys] = [corners.map((c) => c[0]), corners.map((c) => c[1])];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, span: Math.max(x1 - x0, y1 - y0) * 0.66 };
  }, [corners]);
  const minimal = isMinimal(t);
  const longest = Math.max(...t.map((e) => Math.hypot(...e.v)));
  const middle = (i: number): [number, number] => {
    const [a, b] = [corners[(i - 1 + t.length) % t.length], corners[i]];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const tap = (x: number, y: number) => {
    const reach = box.span * 0.16;
    const near = (p: readonly number[]) => Math.hypot(p[0] - x, p[1] - y);
    const [c, e] = [corners.map(near), t.map((_, i) => near(middle(i)))];
    const [i, k] = [c.indexOf(Math.min(...c)), e.indexOf(Math.min(...e))];
    if (Math.min(c[i], e[k]) > reach) return;
    if (c[i] <= e[k]) {
      if (t.length < MOST) push(cut(t, i));
    } else if (canShrink(t, k)) push(shrink(t, k));
  };
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Plane
          window={box}
          grid={false}
          onTap={tap}
          className="aspect-square"
          label={`A polygon with ${t.length} edges. Their numbers are ${t.map((_, i) => selfMeeting(t, i)).join(', ')}.`}
          deps={[t, corners]}
          draw={(ctx, f) => {
            ctx.beginPath();
            corners.forEach((c, i) => (i ? ctx.lineTo(f.x(c[0]), f.y(c[1])) : ctx.moveTo(f.x(c[0]), f.y(c[1]))));
            ctx.closePath();
            ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
            ctx.fill();
            t.forEach((e, i) => {
              const [a, b] = [corners[(i - 1 + t.length) % t.length], corners[i]];
              const thin = canShrink(t, i);
              ctx.beginPath();
              ctx.moveTo(f.x(a[0]), f.y(a[1]));
              ctx.lineTo(f.x(b[0]), f.y(b[1]));
              ctx.strokeStyle = thin ? INK.found : INK.curve;
              ctx.lineWidth = thin ? 5 : 3;
              ctx.stroke();
              const m = middle(i);
              const l = Math.hypot(...e.v);
              label(ctx, show(selfMeeting(t, i)), f.x(m[0]) - (e.v[0] / l) * 18, f.y(m[1]) + (e.v[1] / l) * 18, thin ? INK.found : INK.text, 'center', FONT);
              // a short edge has room for its number only
              const long = Math.hypot(f.x(a[0]) - f.x(b[0]), f.y(a[1]) - f.y(b[1])) > 75;
              label(ctx, long ? `edge ${i + 1}` : `${i + 1}`, f.x(m[0]) + (e.v[0] / l) * 24, f.y(m[1]) - (e.v[1] / l) * 16, INK.dim, 'center', '11px ui-sans-serif, system-ui, sans-serif');
            });
            for (const c of corners) mark(ctx, f.x(c[0]), f.y(c[1]), 'disc', INK.other, 4.5);
          }}
        />
        <Plane
          window={{ cx: 0, cy: 0, span: longest * 1.3 }}
          className="aspect-square border-t sm:border-l sm:border-t-0"
          label="The arrows of the same surface"
          deps={[t]}
          draw={(ctx, f) => {
            t.forEach((e, i) => {
              const thin = canShrink(t, i);
              const [x, y] = [f.x(e.v[0]), f.y(e.v[1])];
              ctx.beginPath();
              ctx.moveTo(f.x(0), f.y(0));
              ctx.lineTo(x, y);
              ctx.strokeStyle = thin ? INK.found : INK.curve;
              ctx.lineWidth = thin ? 3.5 : 2.2;
              ctx.stroke();
              mark(ctx, x, y, thin ? 'square' : 'disc', thin ? INK.found : INK.curve, 5);
            });
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Start from" options={STARTS.map((s, i) => ({ value: i, label: s.name }))} value={start} onValueChange={(v) => { setStart(v); setPast([STARTS[v].edges]); }} />
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Shrink an edge</span>
            {t.map((_, i) => canShrink(t, i) && <ActionButton key={i} onClick={() => push(shrink(t, i))}>edge {i + 1}</ActionButton>)}
            {minimal && <span className="text-xs">none is left with −1</span>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Cut a corner</span>
            {t.map((_, i) => <ActionButton key={i} disabled={t.length >= MOST} onClick={() => push(cut(t, i))}>{`${i + 1}·${((i + 1) % t.length) + 1}`}</ActionButton>)}
          </div>
          <ActionButton disabled={past.length < 2} onClick={() => setPast((s) => s.slice(0, -1))}>Undo</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={t.length} label="boundary curves" />
          <DemoStat value={show(t.reduce((n, _, i) => n + selfMeeting(t, i), 0))} label="sum of their numbers, always 12 − 3n" />
          <DemoStat value={t.filter((_, i) => canShrink(t, i)).length} label="that can be shrunk" />
        </div>
        <Legend>
          <Key colour={INK.curve}>a boundary curve, and its arrow</Key>
          <Key colour={INK.found}>one with number −1: press it to shrink it (thicker, square tip)</Key>
          <Key colour={INK.other} dot>a corner: press it to blow up the point</Key>
        </Legend>
        <DemoCallout>
          {minimal ? (
            <p><strong>Nothing left to simplify.</strong> This is {nameOf(t)}. No curve on it has the number −1, so no blow-up can be undone. The surface is minimal, and the theory calls this the end of the road.</p>
          ) : t.length >= MOST ? (
            <p><strong>Enough corners.</strong> The picture stops at {MOST} edges, though the game could go on for ever. Now shrink your way back down.</p>
          ) : (
            <p>
              <strong>{plural(t.filter((_, i) => canShrink(t, i)).length, 'curve')} can go.</strong> The number on an edge says how often the curve meets a nudged copy of itself. Cutting a corner blows up a point: the new edge gets −1, and its two neighbours each lose 1. Shrinking undoes a cut, but not always the one you made. Try to reach a different end from the one you started from.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
