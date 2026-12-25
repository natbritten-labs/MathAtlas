'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { networkWork } from '@/lib/fast-multiplication/graphs';
import { Bar, Board, Caption, compact, count } from '../shared/Kit';
import { INK } from '../shared/palette';

const NETWORKS = [
  { id: 'digits', label: 'Digit reader', widths: [784, 512, 256, 10] },
  { id: 'wide', label: 'Wide layers', widths: [4096, 16384, 4096] },
  { id: 'deep', label: 'Many small layers', widths: [256, 256, 256, 256, 256, 256, 256, 10] },
] as const;
const CUTOFF = 256;

/** Strassen levels usable on an m × n by n × p product before a block side would fall below the cutoff. */
const levels = (m: number, n: number, p: number) => Math.max(0, Math.floor(Math.log2(Math.min(m, n, p) / CUTOFF)));

/** A neural network's forward pass is a chain of matrix products. How much could Strassen save on each? */
export function NetworkWork() {
  const [id, setId] = useState<(typeof NETWORKS)[number]['id']>('wide');
  const [power, setPower] = useState(10);
  const batch = 2 ** power;
  const net = NETWORKS.find((x) => x.id === id)!;
  const layers = networkWork(net.widths, batch).map((l, i) => {
    const k = levels(batch, net.widths[i], net.widths[i + 1]);
    return { ...l, k, strassen: l.products * (7 / 8) ** k };
  });
  const total = layers.reduce((s, l) => s + l.products, 0);
  const saved = layers.reduce((s, l) => s + l.strassen, 0);
  const top = Math.max(...layers.map((l) => l.products));
  return (
    <DemoFrame>
      <Board>
        <Caption>
          Multiplications in one pass of a network over a batch of {count(batch)} inputs. Each layer multiplies a batch × width matrix by a width × width matrix of weights. Under each layer, in violet, what is left with Strassen’s method,
          recursing until blocks reach {CUTOFF}.
        </Caption>
        <div className="space-y-2">
          {layers.map((l) => (
            <div key={l.layer} className="space-y-1">
              <Bar share={l.products / top} colour={INK.faint} label={<span className="font-mono">{l.layer}</span>} value={count(l.products)} />
              <Bar share={l.strassen / top} colour={INK.product} label={l.k ? `${l.k} Strassen ${l.k === 1 ? 'level' : 'levels'}` : 'too small for Strassen'} value={count(Math.round(l.strassen))} />
            </div>
          ))}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Network" value={id} onValueChange={setId} options={NETWORKS.map((x) => ({ value: x.id, label: x.label }))} />
        <LabeledSlider label="Batch size" value={power} min={0} max={14} onValueChange={setPower} displayValue={count(batch)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={compact(total)} label="multiplications, ordinary" />
          <DemoStat value={compact(Math.round(saved))} label="with Strassen, at best" tone="violet" />
          <DemoStat value={`${((1 - saved / total) * 100).toFixed(0)}%`} label="saved" />
        </div>
        <DemoCallout>
          {saved === total
            ? 'Every product here is too small for Strassen to help. Make the batch larger or the layers wider.'
            : `At best ${((1 - saved / total) * 100).toFixed(0)}% fewer multiplications, before counting the extra additions and memory traffic. Each level saves one eighth, so the gain grows only slowly with size.`}
        </DemoCallout>
        <DemoNote>
          Training and running neural networks is mostly matrix multiplication, which is why it is one of the most heavily optimised computations there is. The chips that do it multiply small blocks the ordinary way in hardware; the savings from fast methods
          are real but modest, and so far they have mostly gone unused.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
