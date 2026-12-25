'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { STRASSEN_METHOD, WINOGRAD_METHOD, bestDepth, countWork, oneStepCrossover } from '@/lib/fast-multiplication/run';
import { Axes, Bar, Board, Caption, Key, PixelSvg, count, linear, pathThrough, superscript, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

const total = (side: number, products: number, additions: number, n: number, stop: number) => {
  const t = countWork(side, products, additions, n, stop);
  return t.mul + t.add;
};

/** Seven products cost more additions. Count everything and see where the saving starts. */
export function AdditionsCount() {
  const [k, setK] = useState(8);
  const n = 2 ** k;
  const plain = 2 * n ** 3 - n * n;
  const rows = [
    { m: STRASSEN_METHOD, colour: INK.product, name: 'Strassen, 18 additions' },
    { m: WINOGRAD_METHOD, colour: INK.a, name: 'Winograd, 15 additions' },
  ].map((r) => ({ ...r, all: total(2, 7, r.m.additions, n, 1), best: bestDepth(2, 7, r.m.additions, n) }));

  return (
    <DemoFrame>
      <Board>
        <Caption>Every multiplication and addition counted, as a share of the ordinary method’s 2n<sup>3</sup> − n<sup>2</sup>. Below the line, the seven products win.</Caption>
        <PixelSvg height={(w) => Math.min(280, Math.max(200, w * 0.45))} label="Operations as a share of the ordinary method, for recursion all the way down and for the best stopping point">
          {(w, h) => {
            const b = { left: 48, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(1, 16, b.left, b.right);
            const y = linear(0, 6, b.bottom, b.top);
            const ks = Array.from({ length: 16 }, (_, i) => i + 1);
            const share = (f: (n: number) => number) => ks.map((t) => [x(t), y(Math.min(6.2, f(2 ** t) / (2 * 8 ** t - 4 ** t)))] as const);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[2, 4, 6, 8, 10, 12, 14, 16]} yTicks={[0, 1, 2, 3, 4, 5, 6]} formatX={(t) => `2${superscript(t)}`} xLabel="n" yLabel="times the ordinary work" />
                <line x1={b.left} x2={b.right} y1={y(1)} y2={y(1)} stroke={INK.wrong} strokeDasharray="5 3" />
                {rows.map((r) => (
                  <g key={r.name}>
                    <path d={pathThrough(share((m) => total(2, 7, r.m.additions, m, 1)))} fill="none" stroke={r.colour} strokeWidth={1.5} strokeDasharray="4 3" />
                    <path d={pathThrough(share((m) => bestDepth(2, 7, r.m.additions, m).work))} fill="none" stroke={r.colour} strokeWidth={2.5} />
                  </g>
                ))}
                <line x1={x(k)} x2={x(k)} y1={b.top} y2={b.bottom} stroke={INK.picked} strokeDasharray="3 3" />
              </>
            );
          }}
        </PixelSvg>
        <div className="space-y-2">
          <Bar share={1} colour={INK.wrong} label={`Ordinary, n = ${whole(n)}`} value={count(plain)} />
          {rows.map((r) => (
            <Bar key={r.name} share={r.best.work / plain} colour={r.colour} label={`${r.name}, best: ${r.best.depth} level${r.best.depth === 1 ? '' : 's'}, then ordinary`} value={count(r.best.work)} />
          ))}
        </div>
        <Key items={[[INK.wrong, 'ordinary method'], [INK.product, 'Strassen'], [INK.a, 'Winograd'], [INK.faint, 'dashed: recursion all the way to single numbers']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Size n" value={k} min={1} max={16} displayValue={whole(n)} aria-label="Size n, as a power of two" onValueChange={setK} />
        <DemoCallout>
          One level of Strassen’s method beats the ordinary one from n = {oneStepCrossover(18)} on, counting everything; with Winograd’s sums, from n = {oneStepCrossover(15)}. Recursing all the way down to single numbers costs{' '}
          {(rows[0].all / plain).toFixed(1)} times the ordinary work at n = {whole(n)}, because the additions on tiny blocks swamp the saving.{' '}
          {rows[1].best.depth
            ? `The best plan with Winograd’s sums stops at blocks of ${whole(n / 2 ** rows[1].best.depth)} and then saves ${(100 * (1 - rows[1].best.work / plain)).toFixed(0)}%.`
            : 'At this size the best plan is not to use the seven products at all.'}
        </DemoCallout>
        <DemoNote>
          Winograd’s variant shares sums between products, and 15 additions is the fewest any seven-product scheme can have (Probert, 1976). Karstadt and Schwartz (2017) got down to 12 by also changing the basis the matrices are written in, at a small
          one-off cost.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
