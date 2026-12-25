'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { claimedRectangular } from '@/lib/fast-multiplication/exponent';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

/**
 * n × n times n × n^t: the claimed exact exponent from 24 November 2026, against the size of the answer (a floor
 * for every method) and the ordinary method.
 */
export function ThinMatrices() {
  const [step, setStep] = useState(30);
  const t = step / 40;
  const claimed = claimedRectangular(1, 1, t);
  const floor = Math.max(2, 1 + t);
  return (
    <DemoFrame>
      <Board>
        <Caption>
          Multiplying an n × n matrix by an n × n<sup>t</sup> one: the cost is about n to the power shown. The answer alone has n<sup>1+t</sup> entries and the input n<sup>2</sup>, so no method can go below the grey floor.
        </Caption>
        <PixelSvg height={240} label={`For t = ${t.toFixed(3)} the claimed exponent is ${claimed.toFixed(4)}`}>
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(0, 2, b.left, b.right);
            const y = linear(1.9, 4, b.bottom, b.top);
            const ts = Array.from({ length: 161 }, (_, i) => 0.0001 + (2 * i) / 160);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={[2, 2.25, 3, 4]} formatX={(v) => String(v)} formatY={(v) => String(v)} xLabel="t" yLabel="exponent" />
                <path d={pathThrough(ts.map((s) => [x(s), y(2 + s)] as const))} fill="none" stroke={INK.add} strokeWidth={1.5} strokeDasharray="5 3" />
                <path d={pathThrough(ts.map((s) => [x(s), y(Math.max(2, 1 + s))] as const))} fill="none" stroke={INK.faint} strokeWidth={4} />
                <path d={pathThrough(ts.map((s) => [x(s), y(claimedRectangular(1, 1, s))] as const))} fill="none" stroke={INK.product} strokeWidth={2.5} />
                <line x1={x(0.5)} x2={x(0.5)} y1={y(2)} y2={y(2.6)} stroke={INK.c} strokeDasharray="3 3" />
                <text x={x(0.5) - 4} y={y(2.6) - 6} fontSize={11} textAnchor="end" fill={INK.c}>α = 1/2</text>
                <circle cx={x(t)} cy={y(claimed)} r={6} fill={INK.picked} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.product, 'claimed exact exponent'], [INK.faint, 'size of input and answer'], [INK.add, 'ordinary method, 2 + t']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="t, the width of the second matrix as a power of n" value={step} min={0} max={80} onValueChange={setStep} displayValue={t.toFixed(3)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={claimed.toFixed(4)} label="claimed exponent" tone="violet" />
          <DemoStat value={floor.toFixed(3)} label="floor" />
          <DemoStat value={(2 + t).toFixed(3)} label="ordinary method" />
        </div>
        <DemoCallout>
          {t <= 0.5
            ? <>For t up to 1/2 the claim is that the cost is n<sup>2 + o(1)</sup>, hardly more than reading the input: up to n<sup>1/2</sup> columns come almost free.</>
            : t === 1
              ? 'At t = 1 the matrices are square and the formula gives 9/4.'
              : `${claimed.toFixed(4)}, above the floor of ${floor.toFixed(3)} by ${(claimed - floor).toFixed(4)}.`}
        </DemoCallout>
        <DemoNote>
          With the three sizes as powers x ≥ y ≥ z of n, the claim is ω = x + y + max(0, (x + y)z − xy)<sup>2</sup>/(4xyz). It is part of OpenAI’s announcement of 24 November 2026, with a Lean proof and one independent re-check, not
          yet refereed. Before it, the best proved value of α, the largest t that costs n<sup>2 + o(1)</sup>, was about 0.32; OpenAI’s papers released in October 2026 raised it above 0.465 in characteristic zero.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
