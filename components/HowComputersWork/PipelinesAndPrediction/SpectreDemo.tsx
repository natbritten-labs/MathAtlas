'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import { ARRAY1_SIZE, HIT_CYCLES, MISS_CYCLES, PROBE_STRIDE, leakString, spectreRound, type Mitigation } from '@/lib/computers/spectre';
import { COUNTER_STATES } from '@/lib/computers/predictor';
import { INK } from '../shared/palette';

/**
 * A model of Spectre variant 1 on this module's own cache simulator and 2-bit predictor. Train
 * the bounds check, call the victim with an out-of-bounds index, then time all 256 probe lines:
 * the one fast line spells out a byte the program was never allowed to read.
 */

const MITIGATIONS: { value: Mitigation; label: string }[] = [
  { value: 'none', label: 'No defence' },
  { value: 'fence', label: 'Fence after the check' },
  { value: 'no-speculation', label: 'No speculation' },
];

export function SpectreDemo() {
  const [secret, setSecret] = useState('MathAtlas');
  const [trainings, setTrainings] = useState(4);
  const [mitigation, setMitigation] = useState<Mitigation>('none');
  const [index, setIndex] = useState(0);
  const ascii = /^[\x20-\x7e]{1,16}$/.test(secret);
  const text = ascii ? secret : 'MathAtlas';
  const i = Math.min(index, text.length - 1);
  const byte = text.charCodeAt(i);
  const round = useMemo(() => spectreRound({ trainings, secret: byte, mitigation }), [trainings, byte, mitigation]);
  const leaked = useMemo(() => leakString(text, trainings, mitigation), [text, trainings, mitigation]);

  let callout: React.ReactNode;
  if (!round.predictedInBounds)
    callout = (
      <>
        The predictor’s counter is {COUNTER_STATES[round.counter]}, so it guesses the bounds check fails and the processor waits at the branch. Nothing is loaded and every probe
        line is slow. Train it with in-bounds calls first.
      </>
    );
  else if (!round.speculated)
    callout = (
      <>
        The predictor still guesses “in bounds”, but{' '}
        {mitigation === 'fence'
          ? 'a fence instruction after the check stops any later load from running until the check is resolved'
          : 'this processor never runs instructions past an unresolved branch'}
        , so the secret byte never reaches the cache. Every line is slow and nothing leaks. The cost: the same wait on every legitimate call.
      </>
    );
  else
    callout = (
      <>
        Trained {trainings} time{trainings === 1 ? '' : 's'}, the counter says {COUNTER_STATES[round.counter]}, so the processor runs ahead: it reads array1[x] with x out of
        bounds, which is the secret byte <strong style={{ color: INK.data }}>{byte}</strong>, and loads probe[
        {byte} × {PROBE_STRIDE}]. Then the check resolves, and the results are thrown away, but the cache line stays. Timing every probe line finds one that takes {HIT_CYCLES}{' '}
        cycles instead of {MISS_CYCLES}: line {round.recovered}, which is “{String.fromCharCode(round.recovered ?? 32)}”.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <pre className="overflow-x-auto rounded-md p-2 font-mono text-xs leading-snug" style={{ background: INK.panel, color: INK.text }}>
          {`if (x < array1_size)          // array1_size = ${ARRAY1_SIZE}\n    y = probe[array1[x] * ${PROBE_STRIDE}];   // speculated past the check?`}
        </pre>
        <PixelSvg height={170} label="Time to read each of the 256 probe lines after the attack">
          {(w, h) => {
            const left = 30;
            const bw = (w - left - 6) / 256;
            const base = h - 24;
            const sy = (t: number) => base - (t / MISS_CYCLES) * (base - 30);
            return (
              <g fontSize={FONT.tick}>
                <text x={4} y={12} fill={INK.dim}>
                  cycles to read probe line k (a model, not a measurement)
                </text>
                <line x1={left} x2={w - 4} y1={base} y2={base} stroke={INK.axis} />
                {round.timings.map((t, k) => (
                  <rect key={k} x={left + k * bw} y={sy(t)} width={Math.max(0.6, bw - 0.3)} height={base - sy(t)} fill={t === HIT_CYCLES ? INK.one : INK.machineDim} />
                ))}
                {round.recovered !== null && (
                  <g>
                    <line x1={left + round.recovered * bw} x2={left + round.recovered * bw} y1={sy(HIT_CYCLES) - 40} y2={sy(HIT_CYCLES)} stroke={INK.one} strokeWidth={2} />
                    <text x={Math.min(w - 60, left + round.recovered * bw + 4)} y={sy(HIT_CYCLES) - 30} fill={INK.one} fontSize={FONT.label}>
                      fast: {round.recovered}
                    </text>
                  </g>
                )}
                {[0, 64, 128, 192, 255].map((k) => (
                  <text key={k} x={left + k * bw} y={h - 8} textAnchor={k === 255 ? 'end' : 'middle'} fill={INK.dim}>
                    {k}
                  </text>
                ))}
                <text x={left - 4} y={sy(MISS_CYCLES) + 4} textAnchor="end" fill={INK.dim}>
                  {MISS_CYCLES}
                </text>
              </g>
            );
          }}
        </PixelSvg>
        <p className="font-mono text-sm" style={{ color: INK.text }}>
          recovered:{' '}
          <span
            style={{
              color: mitigation === 'none' && round.speculated ? INK.fault : INK.good,
            }}
          >
            {leaked}
          </span>
        </p>
      </div>
      <DemoControls>
        <WordField
          label="The secret stored just past array1 (printable ASCII, up to 16 characters)"
          value={secret}
          onChange={setSecret}
          error={ascii ? null : 'use 1 to 16 printable ASCII characters'}
        />
        <LabeledSlider
          label="Which byte to steal"
          value={i}
          displayValue={`${i} (“${text[i]}”)`}
          min={0}
          max={Math.max(0, text.length - 1)}
          onValueChange={(v) => setIndex(Math.round(v))}
        />
        <LabeledSlider label="In-bounds calls to train the predictor" value={trainings} min={0} max={10} onValueChange={(v) => setTrainings(Math.round(v))} />
        <OptionGroup<Mitigation> aria-label="Defence" value={mitigation} onValueChange={setMitigation} options={MITIGATIONS} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={round.predictedInBounds ? 'in bounds' : 'out of bounds'} label="predictor’s guess" />
          <DemoStat value={round.speculated ? 'yes' : 'no'} label="ran the load speculatively" alarming={round.speculated} />
          <DemoStat value={round.recovered === null ? '—' : round.recovered} label="byte read from timing" alarming={round.recovered !== null} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          This is a teaching model built on this module’s cache and predictor simulators, with typical round-number timings. Real attacks must also flush the cache, defeat noise
          and find a usable code pattern in the victim; see Kocher et al., “Spectre Attacks: Exploiting Speculative Execution” (2018).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
