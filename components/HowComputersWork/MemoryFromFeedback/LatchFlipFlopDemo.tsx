'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import type { Bit } from '@/lib/computers/logic';
import { LFF_PERIOD, LFF_SLOT, historyOf, runLatchFlipFlop } from '@/lib/computers/sequential';
import { Waveform } from '../shared/Waveform';
import { INK, wireColour } from '../shared/palette';

/**
 * A gated D latch and a master–slave D flip-flop, both built from gates and fed the same D and
 * clock. The reader draws D as sixteen slots; the simulator shows the latch passing every change
 * through while the clock is high, and the flip-flop changing only just after rising edges.
 */

const PRESETS: { name: string; slots: Bit[] }[] = [
  { name: 'D changes while the clock is low', slots: [0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0] },
  { name: 'A blip while the clock is high', slots: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1] },
  { name: 'D wiggles all the time', slots: [0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0] },
];

/** Whether slot i begins while the clock is high (the clock rises at LFF_PERIOD / 2 and every period after). */
const slotStart = (i: number) => LFF_SLOT / 2 + LFF_SLOT * i;
const clockHighAt = (t: number) => t >= LFF_PERIOD / 2 && ((t - LFF_PERIOD / 2) % LFF_PERIOD) < LFF_PERIOD / 2;

export function LatchFlipFlopDemo() {
  const [slots, setSlots] = useState<Bit[]>(PRESETS[1].slots);
  const run = useMemo(() => runLatchFlipFlop(slots), [slots]);
  const traces = useMemo(
    () => [
      { name: 'CLK', history: historyOf(run.sim, 'CLK') },
      { name: 'D', history: historyOf(run.sim, 'D') },
      { name: 'latch', history: historyOf(run.sim, 'lq'), colour: INK.selected },
      { name: 'flip-flop', history: historyOf(run.sim, 'sq'), colour: INK.good },
    ],
    [run],
  );

  // D changes that happen while the clock is high: the latch passes them, the flip-flop does not.
  const highChanges = slots.map((v, i) => (i > 0 && v !== slots[i - 1] && clockHighAt(slotStart(i)) ? slotStart(i) : null)).filter((t): t is number => t !== null);
  const firstEdge = run.edges[0];

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <Waveform traces={traces} start={0} end={run.end} marks={run.edges} label="Clock, D, the latch's Q and the flip-flop's Q" rowHeight={32} />
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>
            Tap the slots to draw D (shaded slots are while the clock is high)
          </p>
          <div className="flex flex-wrap gap-1" role="group" aria-label="D, slot by slot">
            {slots.map((b, i) => {
              const high = clockHighAt(slotStart(i));
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`D in slot ${i + 1}: ${b}`}
                  aria-pressed={b === 1}
                  onClick={() => setSlots((s) => s.map((x, k) => (k === i ? ((1 - x) as Bit) : x)))}
                  className="flex h-8 w-7 items-center justify-center rounded font-mono text-sm font-bold"
                  style={{ border: `1.5px solid ${wireColour(b)}`, color: b ? INK.one : INK.dim, background: high ? 'rgba(192, 132, 252, 0.16)' : 'transparent' }}
                >
                  {b}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setSlots(p.slots)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.latchChanges.length} label="latch output changes" />
          <DemoStat value={run.flopChanges.length} label="flip-flop output changes" />
          <DemoStat value={run.edges.length} label="rising clock edges" />
        </div>
        <DemoCallout>
          {highChanges.length > 0 ? (
            <>
              D changed {highChanges.length === 1 ? 'once' : `${highChanges.length} times`} while the clock was high (at t = {highChanges.join(', ')}). The{' '}
              <strong style={{ color: INK.selected }}>latch</strong> is transparent then, so it passed {highChanges.length === 1 ? 'that change' : 'those changes'} straight
              through and its output changed {run.latchChanges.length} times. The <strong style={{ color: INK.good }}>flip-flop</strong>{' '}
              {run.flopChanges.length === 0
                ? 'never changed after the first edge: at every rising edge (the dashed lines) D happened to have the same value.'
                : `changed only ${run.flopChanges.length === 1 ? 'once' : `${run.flopChanges.length} times`}, each a few gate delays after a rising edge (the dashed lines), taking the value D had at that moment.`}
            </>
          ) : (
            <>
              D only changes while the clock is low, so the latch and the flip-flop agree on every value; the latch just shows each one earlier, as soon as the clock rises
              and lets it through. Draw a change in a shaded slot to see them part.
            </>
          )}{' '}
          Both start as <strong style={{ color: INK.unknown }}>X</strong>: the flip-flop knows nothing until the first edge at t = {firstEdge}.
        </DemoCallout>
        <DemoNote>
          The clock period is {LFF_PERIOD} gate delays. The flip-flop is two latches in a row, a master open while the clock is low and a slave open while it is high, every gate
          simulated with its delay.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
