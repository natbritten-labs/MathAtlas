'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { historyOf, runCounter, type CounterKind } from '@/lib/computers/sequential';
import { Waveform } from '../shared/Waveform';
import { INK } from '../shared/palette';

/**
 * Two 4-bit counters on the gate-level simulator: a ripple counter, where each flip-flop is
 * clocked by the bit below it, and a synchronous counter, where every flip-flop shares the clock.
 * Pick a clock edge and zoom in: the ripple counter passes through wrong counts on its way.
 */

const N = 4;
const EDGES = 16;

const bin = (v: number) => v.toString(2).padStart(N, '0');

export function CountersDemo() {
  const [kind, setKind] = useState<CounterKind>('ripple');
  const [edge, setEdge] = useState(8);
  const run = useMemo(() => runCounter(kind, N, EDGES), [kind]);
  const traces = useMemo(
    () => [{ name: 'CLK', history: historyOf(run.sim, 'CLK') }, ...Array.from({ length: N }, (_, i) => ({ name: `Q${i}`, history: historyOf(run.sim, `q${i}`) }))],
    [run],
  );
  const k = Math.min(EDGES, Math.max(1, edge)) - 1;
  const t = run.edges[k];
  const seq = run.transients[k];
  const from = seq[0];
  const to = seq[seq.length - 1];
  const wrong = seq.slice(1, -1);
  const glitchy = run.transients.filter((s) => s.length > 2).length;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <Waveform traces={traces} start={0} end={run.end} cursor={t} marks={run.edges} label="The whole run: clock and the four count bits" rowHeight={24} />
        <p className="text-xs" style={{ color: INK.dim }}>
          Zoomed in on edge {k + 1}:
        </p>
        <Waveform traces={traces} start={t - 3} end={t + 16} cursor={t} label={`Zoomed in on clock edge ${k + 1}`} rowHeight={26} />
        <div className="flex flex-wrap items-center gap-1 font-mono text-sm" aria-label="Counts shown after this edge">
          {seq.map((v, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span style={{ color: INK.dim }}>→</span>}
              <span
                className="rounded px-1.5 py-0.5"
                style={{ color: i === 0 || i === seq.length - 1 ? INK.text : INK.fault, border: `1px solid ${i === 0 || i === seq.length - 1 ? INK.machineDim : INK.fault}` }}
              >
                {v} <span className="text-xs opacity-70">{bin(v)}</span>
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<CounterKind>
          aria-label="Counter"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'ripple', label: 'Ripple counter' },
            { value: 'synchronous', label: 'Synchronous counter' },
          ]}
        />
        <LabeledSlider label="Clock edge to inspect" value={edge} min={1} max={EDGES} onValueChange={setEdge} displayValue={`${edge}: ${from} → ${to}`} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.settle[k]} label="gate delays to settle" />
          <DemoStat value={wrong.length} label="wrong counts on the way" alarming={wrong.length > 0} />
          <DemoStat value={`${glitchy} of ${EDGES}`} label="edges with wrong counts" alarming={glitchy > 0} />
        </div>
        <DemoCallout>
          {kind === 'ripple' ? (
            wrong.length ? (
              <>
                From {from} to {to}, the outputs read <strong style={{ color: INK.fault }}>{wrong.join(', ')}</strong> on the way. Bit 0 flips first; only when it falls does bit 1
                get its clock, and so on up the chain, so the count passes through every value with the low bits already changed and the high ones not yet. Anything reading the
                count in those {run.settle[k]} gate delays, such as a circuit that lights when the count is 0, sees a value that never really happened.
              </>
            ) : (
              <>
                From {from} to {to} only bit 0 changes, so there is nothing to ripple and the count goes straight there. Pick an edge where several bits change, such as 8 (7 → 8)
                or 16 (15 → 0).
              </>
            )
          ) : (
            <>
              From {from} to {to}, every flip-flop that changes does so at the same moment, {run.settle[k]} gate delays after the edge, because they all share the clock. Each
              flip-flop’s input was worked out before the edge: bit i toggles when all the bits below it are 1, an AND of them. No wrong counts appear on any of the {EDGES} edges.
            </>
          )}
        </DemoCallout>
        <DemoNote>Each flip-flop takes 2 gate delays from its clock to its output, and each inverter or AND 1. The clock period is {run.edges[1] - run.edges[0]} gate delays.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
