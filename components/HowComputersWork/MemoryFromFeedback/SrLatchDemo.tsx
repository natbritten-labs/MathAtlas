'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { srLatch } from '@/lib/computers/circuits';
import { LogicSim, logicText, type Logic } from '@/lib/computers/logic';
import type { CircuitLayout } from '@/lib/computers/layout';
import { historyOf } from '@/lib/computers/sequential';
import { CircuitView } from '../shared/CircuitView';
import { Waveform } from '../shared/Waveform';
import { INK } from '../shared/palette';

/**
 * Two cross-coupled NOR gates on the event-driven simulator. Set, reset and hold; drive both
 * inputs to 1 (the forbidden state); then release them together and watch the latch oscillate,
 * or let one go a single gate delay before the other and watch it fall that way.
 */

/** Which input lets go first when both are released: neither, S or R (by one gate delay). */
type Skew = 'none' | 'S' | 'R';

const LAYOUT: CircuitLayout = { R: { x: 0, y: 0 }, S: { x: 0, y: 2 }, q: { x: 2, y: 0.25 }, qn: { x: 2, y: 1.75 }, Q: { x: 3.3, y: 0.25 }, Qn: { x: 3.3, y: 1.75 } };

/** Most gate changes one action may cause before the simulator calls it an oscillation. */
const BUDGET = 120;

function powerOn() {
  const sim = new LogicSim(srLatch(), { record: true, maxRecord: 20_000 });
  sim.apply({ S: 0, R: 0 });
  return sim;
}

type Action = 'start' | 'set' | 'reset' | 'hold' | 'both' | 'release-together' | 'release-one';

export function SrLatchDemo() {
  const [skew, setSkew] = useState<Skew>('none');
  const simRef = useRef<LogicSim | null>(null);
  if (!simRef.current) simRef.current = powerOn();
  const [inputs, setInputs] = useState<{ S: 0 | 1; R: 0 | 1 }>({ S: 0, R: 0 });
  const [last, setLast] = useState<{ action: Action; oscillating: boolean; events: number }>({ action: 'start', oscillating: false, events: 0 });
  const [, setVersion] = useState(0);
  const sim = simRef.current;

  const drive = (next: { S: 0 | 1; R: 0 | 1 }) => {
    const s = simRef.current!;
    // Space actions out a little so the waveform shows them apart.
    const at = s.time + 4;
    const releasingBoth = inputs.S && inputs.R && !next.S && !next.R;
    if (next.S !== inputs.S) s.set('S', next.S, at + (releasingBoth && skew === 'R' ? 1 : 0));
    if (next.R !== inputs.R) s.set('R', next.R, at + (releasingBoth && skew === 'S' ? 1 : 0));
    const res = s.run({ maxEvents: BUDGET });
    let action: Action;
    if (next.S && next.R) action = 'both';
    else if (inputs.S && inputs.R && !next.S && !next.R) action = 'release-together';
    else if (inputs.S && inputs.R) action = 'release-one';
    else if (next.S) action = 'set';
    else if (next.R) action = 'reset';
    else action = 'hold';
    setInputs(next);
    setLast({ action, oscillating: res.oscillating, events: res.events });
    setVersion((v) => v + 1);
  };

  const restart = () => {
    simRef.current = powerOn();
    setInputs({ S: 0, R: 0 });
    setLast({ action: 'start', oscillating: false, events: 0 });
    setVersion((v) => v + 1);
  };

  const q = sim.get('q');
  const qn = sim.get('qn');
  const end = sim.time + 6;
  const start = Math.max(0, end - 64);
  const traces = useMemo(
    () => [
      { name: 'S', history: historyOf(sim, 'S'), initial: 0 as Logic },
      { name: 'R', history: historyOf(sim, 'R'), initial: 0 as Logic },
      { name: 'Q', history: historyOf(sim, 'q') },
      { name: 'Q̄', history: historyOf(sim, 'qn') },
    ],
    // The histories are mutable arrays inside the simulator; re-read them whenever time moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sim, sim.time, last],
  );

  let callout: React.ReactNode;
  if (last.oscillating)
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Oscillating.</strong> Both inputs fell to 0 at the same instant, so both NORs saw 0 and 0 and both switched to 1; then both saw a 1
        and switched back to 0, in lockstep, for ever. The simulator stopped after {last.events} changes. Real gates are never perfectly matched, so a real latch falls one way
        or the other after a while, and nobody can say which: this is metastability. Let one input go a moment before the other and release again.
      </>
    );
  else if (inputs.S && inputs.R)
    callout = (
      <>
        <strong>The forbidden input.</strong> With S and R both 1, each NOR has a 1 on its input, so Q and Q̄ are <em>both</em> 0. That breaks the promise that Q̄ is the opposite
        of Q, and what happens when you let go is the real trouble: release both together and see.
      </>
    );
  else if (q === 2)
    callout = (
      <>
        Q is <strong style={{ color: INK.unknown }}>X</strong>: since power-on nothing has set or reset this latch, and each NOR is waiting for the other. With S and R at 0, the
        gates can hold either value, so the simulator honestly does not know which. Press S to set it.
      </>
    );
  else if (last.action === 'release-together' || last.action === 'release-one')
    callout = (
      <>
        Released from the forbidden state, the latch settled to Q = <strong style={{ color: q ? INK.one : INK.text }}>{logicText(q)}</strong>.{' '}
        {last.action === 'release-together'
          ? `${skew} let go one gate delay before ${skew === 'S' ? 'R' : 'S'}, so for that moment the latch saw ${skew === 'S' ? 'R = 1 alone and reset' : 'S = 1 alone and set'}; when the other input let go it simply held. In real circuits the order is decided by tiny differences nobody controls.`
          : 'The input released last won: it was still 1 when the other let go, so the latch took its side.'}
      </>
    );
  else if (inputs.S)
    callout = (
      <>
        <strong>Set.</strong> S = 1 forces the lower NOR’s output Q̄ to 0, so the upper NOR sees 0 and 0 and drives Q to 1, which feeds back and holds Q̄ at 0. Now release S.
      </>
    );
  else if (inputs.R)
    callout = (
      <>
        <strong>Reset.</strong> R = 1 forces Q to 0, so the lower NOR sees 0 and 0 and drives Q̄ to 1. Release R and Q stays 0.
      </>
    );
  else
    callout = (
      <>
        <strong>Hold.</strong> Both inputs are 0, so nothing is driving the latch, yet Q stays {logicText(q)}: each NOR’s output keeps the other where it is. The latch remembers
        which of S or R was last 1. That loop is one bit of memory.
      </>
    );

  const both = inputs.S === 1 && inputs.R === 1;
  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <CircuitView
          circuit={sim.circuit}
          layout={LAYOUT}
          value={(id) => sim.get(id)}
          label="SR latch from two cross-coupled NOR gates"
          onToggleInput={(id) => drive({ ...inputs, [id]: inputs[id as 'S' | 'R'] ? 0 : 1 })}
          rowHeight={58}
          showValues
        />
        <Waveform traces={traces} start={start} end={end} label="Timing of S, R, Q and Q̄" rowHeight={28} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!inputs.S} onClick={() => drive({ ...inputs, S: inputs.S ? 0 : 1 })}>
            {inputs.S ? 'Release S' : 'Press S (set)'}
          </ActionButton>
          <ActionButton primary={!inputs.R} onClick={() => drive({ ...inputs, R: inputs.R ? 0 : 1 })}>
            {inputs.R ? 'Release R' : 'Press R (reset)'}
          </ActionButton>
          <ActionButton onClick={() => drive({ S: 0, R: 0 })} disabled={!both}>
            Release both together
          </ActionButton>
          <ActionButton onClick={restart}>Power off and on</ActionButton>
        </div>
        <OptionGroup<Skew>
          aria-label="When both are released"
          value={skew}
          onValueChange={setSkew}
          options={[
            { value: 'none', label: 'Release at the same instant' },
            { value: 'S', label: 'S a moment first' },
            { value: 'R', label: 'R a moment first' },
          ]}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={logicText(q)} label="Q" alarming={q === 2} />
          <DemoStat value={logicText(qn)} label="Q̄" alarming={qn === 2 || q === qn} />
          <DemoStat value={last.events} label="wire changes, last action" alarming={last.oscillating} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Each NOR takes one time unit to respond. Tap S or R in the diagram, or use the buttons. The release options apply to Release both together.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
