'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/number-theory/divisibility';
import { Board, Key, Reading, Readings, Stage, ZoomButtons, clamp, count, dot, segment, text } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

/** An orchard with a tree at every whole point, seen from the origin. */
export function GCDGridVisualization() {
  const [[a, b], setAt] = useState<[number, number]>([12, 8]);
  const [span, setSpan] = useState(22);
  const [mode, setMode] = useState<'seen' | 'gcd'>('seen');
  const g = gcd(a, b);
  const grid = useMemo(() => {
    let seen = 0;
    for (let x = 1; x <= span; x++) for (let y = 1; y <= span; y++) if (gcd(x, y) === 1) seen++;
    return seen / (span * span);
  }, [span]);
  const put = (x: number, y: number) => setAt([clamp(Math.round(x), 1, span), clamp(Math.round(y), 1, span)]);
  const zoom = (f: number) => {
    const next = clamp(Math.round(span / f), 8, 120);
    if (next === span) return false;
    setSpan(next);
    setAt(([x, y]) => [Math.min(x, next), Math.min(y, next)]);
    return true;
  };
  return (
    <DemoFrame>
      <Board>
        <div className="mx-auto max-w-[560px]">
          <Stage
            height="min(92vw, 540px)"
            label={`An orchard of ${span} by ${span} trees. The tree at ${a}, ${b} is ${g === 1 ? 'in plain view' : `hidden behind ${g - 1} others`}.`}
            deps={[a, b, span, mode]}
            onDrag={(p) => { const s = (Math.min(p.w, p.h) - 40) / (span + 0.5); put((p.x - 26) / s, (p.h - 26 - p.y) / s); }}
            onNudge={(r, u) => put(a + r, b + u)}
            onZoom={(f) => zoom(f)}
            draw={(ctx, w, h) => {
              const s = (Math.min(w, h) - 40) / (span + 0.5);
              const [x0, y0] = [26, h - 26];
              const r = clamp(s * 0.34, 1.2, 9);
              for (let x = 1; x <= span; x++) for (let y = 1; y <= span; y++) {
                const v = gcd(x, y);
                const colour = mode === 'seen' ? (v === 1 ? INK.prime : alpha(INK.bad, 0.3)) : v === 1 ? alpha(INK.dim, 0.01) : alpha(piece(v - 2), 0.85);
                if (mode === 'gcd' && v === 1) dot(ctx, x0 + x * s, y0 - y * s, r * 0.35, INK.faint);
                else dot(ctx, x0 + x * s, y0 - y * s, mode === 'seen' && v > 1 ? r * 0.6 : r, colour);
              }
              segment(ctx, x0, y0, x0 + a * s, y0 - b * s, INK.white, 2);
              segment(ctx, x0 + a * s, y0, x0 + a * s, y0 - b * s, alpha(INK.white, 0.25), 1, [3, 4]);
              segment(ctx, x0, y0 - b * s, x0 + a * s, y0 - b * s, alpha(INK.white, 0.25), 1, [3, 4]);
              for (let k = 1; k <= g; k++) dot(ctx, x0 + ((k * a) / g) * s, y0 - ((k * b) / g) * s, Math.max(4, r * 1.1), k === 1 ? INK.good : INK.bad, INK.background);
              dot(ctx, x0, y0, 7, INK.other, INK.background);
              const step = span > 60 ? 20 : span > 24 ? 10 : 5;
              for (let v = step; v <= span; v += step) {
                text(ctx, String(v), x0 + v * s, y0 + 14, { size: 11, colour: INK.dim });
                text(ctx, String(v), x0 - 9, y0 - v * s, { size: 11, colour: INK.dim, align: 'right' });
              }
            }}
          />
        </div>
        <Key items={mode === 'seen' ? [[INK.other, 'you'], [INK.prime, 'trees you can see'], [alpha(INK.bad, 0.5), 'trees hidden by a nearer one']] : [[piece(0), 'gcd 2'], [piece(1), 'gcd 3'], [piece(2), 'gcd 4'], [piece(3), 'gcd 5'], [piece(4), 'gcd 6, and so on']]} />
        <Readings>
          <Reading name="Tree">({a}, {b})</Reading>
          <Reading name="gcd" colour={g === 1 ? INK.good : INK.bad}>{g}</Reading>
          <Reading name="Share you can see">{(100 * grid).toFixed(1)}%</Reading>
          <Reading name="Limit, 6 ⁄ π²">{(600 / Math.PI ** 2).toFixed(1)}%</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Colour the trees by" value={mode} options={[{ value: 'seen', label: 'Seen or hidden' }, { value: 'gcd', label: 'Their gcd' }]} onValueChange={setMode} />
          <ZoomButtons onZoom={zoom} />
        </div>
        <DemoCallout tone={g === 1 ? 'emerald' : 'rose'}>
          {g === 1
            ? `Nothing stands between you and (${a}, ${b}). The two numbers share no factor, so ${b} ⁄ ${a} is already in lowest terms.`
            : `The tree at (${a}, ${b}) is hidden. The first one on that line is (${a / g}, ${b / g}), and there are ${g} trees on it up to yours: exactly the gcd.`}
        </DemoCallout>
        <DemoNote>{count(span * span)} trees are planted here. The share in view settles towards 6 ⁄ π², the chance that two whole numbers picked at random have no common factor.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
