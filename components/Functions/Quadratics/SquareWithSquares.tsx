'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Label, Plot } from '../shared/Plot';
import { Stage } from '../shared/ui';

type Stage3 = 'strip' | 'halves' | 'corner';

/** x² + bx = c as a square and a strip, cut and completed into one bigger square. */
export function SquareWithSquares() {
  const [b, setB] = useState(10);
  const [c, setC] = useState(39);
  const [stage, setStage] = useState<Stage3>('strip');
  const corner = (b / 2) ** 2;
  const side = Math.sqrt(c + corner);
  const x = side - b / 2;
  const wide = stage === 'strip' ? x + b : side;
  const span = Math.max(wide, side) * 1.04;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0, span]} y={[0, span * (stage === 'strip' ? Math.max(0.42, x / span + 0.08) : 1)]} height={(w) => Math.min(330, stage === 'strip' ? w * 0.6 : w * 0.9)} axes={false} left={12} label={`A square of side x and a strip of area ${b}x`}>
          {(s) => {
            // One scale for both directions, so squares are drawn square.
            const unit = Math.min((s.box.right - s.box.left - 60) / wide, (s.box.bottom - s.box.top - 24) / (stage === 'strip' ? x : side));
            const [ox, oy] = [s.box.left + 34, s.box.top + 20];
            const piece = (px: number, py: number, w: number, h: number, colour: string, text: string) => (
              <g>
                <rect x={ox + px * unit} y={oy + py * unit} width={w * unit} height={h * unit} fill={colour} fillOpacity={0.28} stroke={colour} strokeWidth={1.6} />
                {w * unit > 30 && h * unit > 16 && (
                  <Label x={ox + (px + w / 2) * unit} y={oy + (py + h / 2) * unit + 5} anchor="middle" colour={colour} size={14}>
                    {text}
                  </Label>
                )}
              </g>
            );
            const along = (from: number, w: number, text: string) => (
              <Label x={ox + (from + w / 2) * unit} y={oy - 7} anchor="middle" size={13}>
                {text}
              </Label>
            );
            const down = (from: number, h: number, text: string) =>
              h * unit > 12 && (
                <Label x={ox - 7} y={oy + (from + h / 2) * unit + 5} anchor="end" size={13}>
                  {text}
                </Label>
              );
            const half = show(b / 2);
            return (
              <>
                {piece(0, 0, x, x, INK.f, 'x²')}
                {along(0, x, 'x')}
                {down(0, x, 'x')}
                {stage === 'strip' ? (
                  <>
                    {piece(x, 0, b, x, INK.g, b === 1 ? 'x' : `${b}x`)}
                    {along(x, b, String(b))}
                  </>
                ) : (
                  <>
                    {piece(x, 0, b / 2, x, INK.g, `${half}x`)}
                    {piece(0, x, x, b / 2, INK.g, `${half}x`)}
                    {along(x, b / 2, half)}
                    {down(x, b / 2, half)}
                    {stage === 'corner' ? (
                      piece(x, x, b / 2, b / 2, INK.output, show(corner))
                    ) : (
                      <rect x={ox + x * unit} y={oy + x * unit} width={(b / 2) * unit} height={(b / 2) * unit} fill="none" stroke={INK.ghost} strokeDasharray="4 4" />
                    )}
                  </>
                )}
              </>
            );
          }}
        </Plot>
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Step"
          options={[
            { value: 'strip', label: '1. Square and strip' },
            { value: 'halves', label: '2. Cut the strip in two' },
            { value: 'corner', label: '3. Fill the corner' },
          ]}
          value={stage}
          onValueChange={setStage}
        />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="b, the width of the strip" value={b} min={1} max={14} displayValue={b} onValueChange={setB} tone="cyan" />
          <LabeledSlider label="c, the total area" value={c} min={1} max={120} displayValue={c} onValueChange={setC} />
        </div>
        <DemoCallout>
          {stage === 'strip'
            ? `The equation x² + ${b === 1 ? '' : b}x = ${c} says: a square of side x and a strip ${b} wide have area ${c} between them. How long is x?`
            : stage === 'halves'
              ? `Same pieces, same area ${c}. With half the strip along each side they nearly make a bigger square. All that is missing is a corner ${show(b / 2)} by ${show(b / 2)}.`
              : `The corner adds ${show(corner)}, so the big square has area ${c} + ${show(corner)} = ${show(c + corner)} and side ${show(side)}. Its side is also x + ${show(b / 2)}, so x = ${show(side)} − ${show(b / 2)} = ${show(x)}.`}
        </DemoCallout>
        <DemoNote>Areas cannot show the second solution, x = {show(-side - b / 2)}, because a length is never negative. The pieces are drawn to scale.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
