'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { euclideanSteps } from '@/lib/number-theory/divisibility';
import { Board, Caption, Panels, Reading, Readings, Stage, clamp, dot, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

interface Tile { x: number; y: number; s: number; step: number }
const MAX = 144;

/** Squares cut from an a by b rectangle, largest first. */
function tiles(a: number, b: number): Tile[] {
  const out: Tile[] = [];
  let [x, y, w, h, step] = [0, 0, a, b, -1];
  let side = '';
  while (w > 0 && h > 0) {
    const now = w >= h ? 'w' : 'h';
    if (now !== side) step++;
    side = now;
    if (now === 'w') { out.push({ x, y, s: h, step }); x += h; w -= h; }
    else { out.push({ x, y, s: w, step }); y += w; h -= w; }
  }
  return out;
}

/** Drag the corner of a rectangle and Euclid's algorithm tiles it with squares. */
export function EuclideanAlgorithmStepper() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [[a, b], setSize] = useState<[number, number]>([84, 60]);
  const [shown, setShown] = useState(Infinity);
  const all = tiles(a, b);
  const steps = euclideanSteps(Math.max(a, b), Math.min(a, b));
  const g = all[all.length - 1].s;
  const upto = Math.min(all.length, Math.floor(shown));
  const done = upto >= all.length;
  useLoop(box, !done, (dt) => setShown((v) => v + dt * Math.max(5, all.length / 4)));
  const put = (x: number, y: number) => { setShown(Infinity); setSize([clamp(Math.round(x), 1, MAX), clamp(Math.round(y), 1, 96)]); };
  // The rectangle nearly fills the frame. The scale is settled when a drag begins, so the corner stays under the finger.
  const [frame, setFrame] = useState<[number, number]>([84, 60]);
  const scale = (w: number, h: number) => Math.min((w - 70) / Math.min(MAX, frame[0] * 1.25), (h - 56) / Math.min(96, frame[1] * 1.12));
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Stage
          height="clamp(280px, 62vw, 470px)"
          label={`A ${a} by ${b} rectangle cut into ${all.length} squares. The smallest has side ${g}.`}
          cursor="nwse-resize"
          deps={[a, b, upto, frame]}
          onDrag={(p) => { const s = scale(p.w, p.h); put((p.x - 40) / s, (p.y - 14) / s); }}
          onRelease={() => setFrame([Math.max(30, a), Math.max(20, b)])}
          onNudge={(r, u) => { put(a + r, b - u); setFrame([Math.max(30, a + r), Math.max(20, b - u)]); }}
          draw={(ctx, w, h) => {
            const s = scale(w, h);
            const [x0, y0] = [40, 14];
            ctx.fillStyle = INK.panel;
            ctx.fillRect(x0, y0, a * s, b * s);
            all.slice(0, upto).forEach((t) => {
              const c = piece(t.step);
              const last = t.s === g;
              ctx.fillStyle = alpha(c, last ? 0.95 : 0.3);
              ctx.fillRect(x0 + t.x * s, y0 + t.y * s, t.s * s, t.s * s);
              ctx.strokeStyle = last ? INK.background : c;
              ctx.lineWidth = Math.min(1.5, t.s * s * 0.2);
              ctx.strokeRect(x0 + t.x * s + 0.75, y0 + t.y * s + 0.75, t.s * s - 1.5, t.s * s - 1.5);
              if (t.s * s > 22) text(ctx, String(t.s), x0 + (t.x + t.s / 2) * s, y0 + (t.y + t.s / 2) * s, { size: clamp(t.s * s * 0.3, 11, 26), colour: last ? INK.background : INK.text, mono: true });
            });
            text(ctx, String(a), x0 + (a * s) / 2, y0 + b * s + 15, { size: 14, mono: true });
            text(ctx, String(b), x0 - 8, y0 + (b * s) / 2, { size: 14, mono: true, align: 'right' });
            dot(ctx, x0 + a * s, y0 + b * s, 10, INK.white, INK.background);
          }}
        />
        <Panels>
          <div>
            <Caption>The same thing in numbers</Caption>
            <div className="mt-1 space-y-0.5 font-mono text-sm tabular-nums">
              {(a === b ? [{ a, b, quotient: 1, remainder: 0 }] : steps).slice(0, 12).map((s, i) => (
                <div key={i}>{s.a} = <span style={{ color: INK.dim }}>{s.quotient}</span> × <span style={{ color: piece(i) }}>{s.b}</span> + {s.remainder}</div>
              ))}
            </div>
          </div>
          <Readings>
            <Reading name="Largest common divisor" colour={INK.good}>{g}</Reading>
            <Reading name="Divisions">{a === b ? 1 : steps.length}</Reading>
            <Reading name="Squares">{all.length}</Reading>
            <Reading name="In lowest terms">{a / g} / {b / g}</Reading>
          </Readings>
        </Panels>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setShown(0)} disabled={still}>Cut it slowly</ActionButton>
          <OptionGroup aria-label="Rectangles to try" value={`${a}×${b}`} options={['84×60', '144×89', '120×96', '100×7', '97×61'].map((v) => ({ value: v, label: v }))} onValueChange={(v) => { const [x, y] = v.split('×').map(Number); put(x, y); setFrame([Math.max(30, x), Math.max(20, y)]); }} />
        </div>
        <DemoCallout>
          {a === b
            ? 'Already a square, so one tile does it.'
            : g === 1
              ? `Only 1 divides both ${a} and ${b}, so the last squares have side 1. The two numbers are called coprime.`
              : `Squares of side ${g} tile the whole rectangle, and no larger square does: every common divisor of ${a} and ${b} also divides ${g}.`}
          {(a === 144 && b === 89) || (a === 89 && b === 55) || (a === 55 && b === 34) ? ' These are neighbouring Fibonacci numbers. Nearly every division takes away just one square, which is the slowest the algorithm can be.' : ''}
        </DemoCallout>
        <DemoNote>Cut off the largest square you can, again and again. Squares of one size belong to one division, and the strip left over is the remainder.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
