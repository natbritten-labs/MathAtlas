'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { sinusoidalPositions } from '@/lib/machine-learning/attention';
import { Legend } from '../shared/PlaneView';
import { LineChart, MatrixGrid, divergingColour } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * Sinusoidal positional encodings (Vaswani et al., 2017): row p is the vector added to the token
 * at position p. Each pair of columns is a sine and cosine at one frequency, from fast (left) to
 * slow (right). The dot product of two encodings depends only on the offset between them.
 */

const N = 64;
const D = 32;
const MAX_OFFSET = 20;

export function PositionsDemo() {
  const [p, setP] = useState(24);
  const [q, setQ] = useState(40);
  const P = useMemo(() => sinusoidalPositions(N, D), []);
  const dot = (a: number, b: number) => P[a].reduce((s, v, k) => s + v * P[b][k], 0);
  const curve = (c: number) =>
    Array.from({ length: 2 * MAX_OFFSET + 1 }, (_, i) => i - MAX_OFFSET)
      .filter((o) => c + o >= 0 && c + o < N)
      .map((o) => [o, dot(c, c + o)] as const);
  const a = curve(p);
  const b = curve(q);
  let diff = 0;
  for (const [o, v] of a) {
    const m = b.find((r) => r[0] === o);
    if (m) diff = Math.max(diff, Math.abs(m[1] - v));
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <div>
          <div className="mb-1">Encoding of positions 0–31, one per row; columns are sine/cosine pairs from fast to slow</div>
          <MatrixGrid
            values={P.slice(0, 32)}
            colour={(v) => divergingColour(v)}
            label="Sinusoidal positional encodings for positions 0 to 31"
            highlightRow={p < 32 ? p : undefined}
            maxCell={14}
          />
        </div>
        <LineChart
          label="Dot product between the encoding of a position and positions near it, against the offset"
          xLabel="offset k (position p + k compared with p)"
          yLabel="dot product"
          xDomain={[-MAX_OFFSET, MAX_OFFSET]}
          yDomain={[0, D / 2 + 1]}
          height={190}
          series={[
            { points: a, colour: INK.model, width: 3 },
            { points: b, colour: INK.truth, dashed: true },
          ]}
        />
        <Legend
          items={[
            { colour: INK.model, label: `from position p = ${p}`, line: true },
            { colour: INK.truth, label: `from position ${q}`, line: true, dashed: true },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Position p" value={p} displayValue={String(p)} min={0} max={N - 1} step={1} onValueChange={(v) => setP(Math.round(v))} />
          <LabeledSlider label="Second position" value={q} displayValue={String(q)} min={0} max={N - 1} step={1} onValueChange={(v) => setQ(Math.round(v))} />
        </div>
        <DemoCallout>
          The two curves coincide wherever both are defined (largest difference {diff.toExponential(0)}, rounding error): the similarity between positions depends only on how far
          apart they are, not on where they are. Each encoding has length √{D / 2} ≈ {Math.sqrt(D / 2).toFixed(2)}, so the peak at offset 0 is {D / 2}; nearby positions stay
          similar and distant ones are told apart by the slow columns.
        </DemoCallout>
        <DemoNote>
          PE(p)<sub>2i</sub> = sin(p / 10000<sup>2i/d</sup>), PE(p)<sub>2i+1</sub> = cos(p / 10000<sup>2i/d</sup>), with d = {D}. The heat map shows positions 0–31, green positive
          and rose negative.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
