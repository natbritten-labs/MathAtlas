'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, show } from '@/lib/functions/format';
import { multiplyByTable } from '@/lib/functions/logs';
import { INK } from '../shared/palette';
import { NumberBox, Stage } from '../shared/ui';

const full = (v: number) => (v >= 1 && v < 1e15 ? v.toLocaleString('en-US', { maximumFractionDigits: 4 }) : show(v, 12));

/** Multiply two numbers by looking up logarithms, adding, and looking back. */
export function MultiplyByAdding() {
  const [a, setA] = useState(3847);
  const [b, setB] = useState(5961);
  const [places, setPlaces] = useState(5);
  const r = multiplyByTable(a, b, places);
  const off = Math.abs(r.product / r.exact - 1) * 100;
  return (
    <DemoFrame>
      <Stage>
        <div className="mx-auto max-w-sm space-y-1 py-2 font-mono text-sm tabular-nums sm:text-base">
          <p className="flex justify-between">
            <span style={{ color: INK.f }}>log {full(a)}</span>
            <span>{fixed(r.logA, places)}</span>
          </p>
          <p className="flex justify-between">
            <span style={{ color: INK.g }}>+ log {full(b)}</span>
            <span>{fixed(r.logB, places)}</span>
          </p>
          <p className="flex justify-between border-t pt-1" style={{ borderColor: INK.axis }}>
            <span>sum</span>
            <span>{fixed(r.sum, places)}</span>
          </p>
          <p className="flex justify-between pt-2">
            <span>look back</span>
            <span style={{ color: INK.output }}>{r.text}</span>
          </p>
          <p className="flex justify-between opacity-70">
            <span>exact</span>
            <span>{full(r.exact)}</span>
          </p>
        </div>
      </Stage>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <NumberBox label="First number" value={a} min={0.001} max={1e6} onChange={setA} />
          <NumberBox label="Second number" value={b} min={0.001} max={1e6} onChange={setB} />
        </div>
        <OptionGroup
          aria-label="Places in the table"
          options={[3, 4, 5, 7, 10].map((p) => ({ value: p, label: `${p} places` }))}
          value={places}
          onValueChange={setPlaces}
        />
        <DemoCallout>
          One addition has done the work of a long multiplication. The answer from {places}-place tables is {off < 1e-12 ? 'the same as the exact product, to every figure shown' : `out by ${show(off, 2)}%`}.{' '}
          {places <= 4 ? 'Each extra place in the table makes the answer about ten times better.' : 'Dividing is just as easy: subtract instead of adding. For a square root, halve the logarithm.'}
        </DemoCallout>
        <DemoNote>The whole-number part of the sum only says where the decimal point goes. The part after the point is what gets looked up.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
