'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { adderTransition, valueDuring, type Operands, type Transition } from '@/lib/computers/adders';
import { bin } from '@/lib/computers/bits';
import { rippleCarryAdder } from '@/lib/computers/circuits';
import type { Logic } from '@/lib/computers/logic';
import { BitCells } from '../shared/BitCells';
import { Waveform } from '../shared/Waveform';
import { INK, wireColour } from '../shared/palette';

/**
 * A ripple-carry adder in slow motion. Every gate is simulated with one unit of delay; when the
 * operands change, the new inputs arrive at t = 0 and the carry crawls from bit to bit, two gate
 * delays per bit. Sum bits can change, change back, and change again before they settle: the
 * glitches show in the timing diagram.
 */

type Width = 4 | 8;

const PRESETS: Record<string, { a: number; b: number; cin: 0 | 1; label: string }> = {
  glitch: { a: 0b0111, b: 0b0001, cin: 0, label: '0111 + 0001' },
  long: { a: 0b1111, b: 0b0001, cin: 0, label: '1111 + 0001' },
  none: { a: 0b0101, b: 0b0010, cin: 0, label: '0101 + 0010' },
};

const SPEED = 5; // gate delays per second

export function RippleCarryDemo() {
  const [n, setN] = useState<Width>(4);
  const circuit = useMemo(() => rippleCarryAdder(n), [n]);
  const [ops, setOps] = useState<Operands>([BigInt(0b0111), BigInt(0b0001), 0]);
  const [tr, setTr] = useState<Transition>(() => adderTransition(rippleCarryAdder(4), 4, [BigInt(0), BigInt(0), 0], [BigInt(0b0111), BigInt(0b0001), 0]));
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const span = tr.settle + 2;

  useLoop(ref, running, (dt) => {
    const next = t + dt * SPEED;
    if (next >= span) {
      setT(span);
      setRunning(false);
    } else setT(next);
  });

  const apply = (next: Operands, width: Width = n, from: Operands = ops) => {
    const c = width === n ? circuit : rippleCarryAdder(width);
    setTr(adderTransition(c, width, from, next));
    setOps(next);
    setT(0);
    setRunning(true);
  };

  const [a, b, cin] = ops;
  const bitsOf = (v: bigint) => Array.from({ length: n }, (_, i) => Number((v >> BigInt(n - 1 - i)) & BigInt(1)) as 0 | 1);
  const flip = (v: bigint, i: number) => v ^ (BigInt(1) << BigInt(n - 1 - i));
  const now = Math.floor(t);
  const settled = t >= tr.settle;
  const finalSum = (a + b + BigInt(cin)) & ((BigInt(1) << BigInt(n)) - BigInt(1));
  const wrongBits = Array.from({ length: n }, (_, i) => i).filter((i) => valueDuring(tr, `S${i}`, now) !== Number((finalSum >> BigInt(i)) & BigInt(1)));
  const glitches = Array.from({ length: n }, (_, i) => `S${i}`).filter((id) => tr.changes[id] > 1);

  let callout: React.ReactNode;
  if (tr.settle === 0) callout = 'The operands didn’t change, so nothing moved. Flip a bit of A or B, or pick an example, and watch the carry travel.';
  else if (!settled)
    callout = (
      <>
        t = {now} gate delays. {wrongBits.length === 0 ? 'Every sum bit happens to show its final value already, but' : `${wrongBits.length} of the ${n} sum bits still show the wrong value, and`}{' '}
        the outputs can’t be trusted until the last carry has arrived, at t = {tr.settle}.
      </>
    );
  else
    callout = (
      <>
        Settled after <strong>{tr.settle}</strong> gate delays: {a.toString()} + {b.toString()}
        {cin ? ' + 1' : ''} = {(a + b + BigInt(cin)).toString()}, which is {tr.carry === 1 ? '1 ' : ''}
        {bin(finalSum, n)} in binary
        {tr.carry === 1 ? ' with the carry out set (the answer is too big for ' + n + ' bits)' : ''}.{' '}
        {glitches.length
          ? `${glitches.join(', ')} changed more than once on the way: a glitch, a wrong value shown briefly before the carry reached it.`
          : 'No sum bit glitched this time.'}{' '}
        In the worst case the carry passes through all {n} full adders, two gate delays each.
      </>
    );

  const traces = [...Array.from({ length: n }, (_, k) => n - 1 - k).map((i) => ({ name: `S${i}`, history: tr.history.get(`S${i}`) ?? [], initial: tr.before.get(`S${i}`) as Logic })), { name: 'Cout', history: tr.history.get('Cout') ?? [], initial: tr.before.get('Cout') as Logic }];

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PixelSvg height={150} label={`${n}-bit ripple-carry adder at t = ${now}`}>
          {(w) => {
            const left = 44;
            const right = 34;
            const colW = (w - left - right) / n;
            const boxW = Math.min(46, colW * 0.7);
            // At 8 bits on a phone a box is about 20px wide: label it with the bit index alone.
            const narrow = boxW < 32;
            const v = (id: string) => valueDuring(tr, id, t);
            const busy = (i: number) => [...tr.history.entries()].some(([id, h]) => id.startsWith(`fa${i}_`) && h.some((e) => e.time > t - 1 && e.time <= t));
            const x = (i: number) => left + (n - 1 - i + 0.5) * colW;
            return (
              <g fontFamily="ui-monospace, monospace">
                <text x={4} y={28} fontSize={12} fill={INK.dim}>
                  A
                </text>
                <text x={4} y={46} fontSize={12} fill={INK.dim}>
                  B
                </text>
                <text x={4} y={134} fontSize={12} fill={INK.dim}>
                  S
                </text>
                {Array.from({ length: n }, (_, i) => {
                  const cx = x(i);
                  const ai = v(`A${i}`);
                  const bi = v(`B${i}`);
                  const si = v(`S${i}`);
                  const cIn = v(i === 0 ? 'Cin' : `fa${i - 1}_c`);
                  return (
                    <g key={i}>
                      <text x={cx - 7} y={28} textAnchor="middle" fontSize={12} fill={wireColour(ai)}>
                        {ai === 2 ? 'X' : ai}
                      </text>
                      <text x={cx + 7} y={46} textAnchor="middle" fontSize={12} fill={wireColour(bi)}>
                        {bi === 2 ? 'X' : bi}
                      </text>
                      <line x1={cx - 7} x2={cx - 7} y1={32} y2={62} stroke={wireColour(ai)} strokeWidth={ai === 1 ? 2.4 : 1.5} />
                      <line x1={cx + 7} x2={cx + 7} y1={50} y2={62} stroke={wireColour(bi)} strokeWidth={bi === 1 ? 2.4 : 1.5} />
                      <rect x={cx - boxW / 2} y={62} width={boxW} height={40} rx={5} fill={INK.panelLight} stroke={busy(i) ? INK.machine : INK.machineDim} strokeWidth={busy(i) ? 2.6 : 1.4} />
                      <text x={cx} y={86} textAnchor="middle" fontSize={11} fill={INK.dim}>
                        {narrow ? i : `FA${i}`}
                      </text>
                      {/* carry into this bit, from the right */}
                      <line x1={cx + boxW / 2} x2={i === 0 ? w - 28 : cx + colW - boxW / 2} y1={82} y2={82} stroke={wireColour(cIn)} strokeWidth={cIn === 1 ? 2.6 : 1.5} />
                      <line x1={cx} x2={cx} y1={102} y2={118} stroke={wireColour(si)} strokeWidth={si === 1 ? 2.4 : 1.5} />
                      <text x={cx} y={134} textAnchor="middle" fontSize={13} fontWeight={700} fill={wireColour(si)}>
                        {si === 2 ? 'X' : si}
                      </text>
                    </g>
                  );
                })}
                <text x={w - 4} y={78} textAnchor="end" fontSize={11} fill={wireColour(v('Cin'))}>
                  Cin
                </text>
                <line x1={left - 12} x2={x(n - 1) - boxW / 2} y1={82} y2={82} stroke={wireColour(v('Cout'))} strokeWidth={v('Cout') === 1 ? 2.6 : 1.5} />
                <text x={left - 14} y={78} textAnchor="end" fontSize={11} fill={wireColour(v('Cout'))}>
                  Cout
                </text>
                <text x={w - 4} y={146} textAnchor="end" fontSize={11} fill={INK.dim}>
                  t = {now}
                </text>
              </g>
            );
          }}
        </PixelSvg>
        <Waveform traces={traces} end={span} cursor={t} marks={[tr.settle]} label="Timing diagram of the sum bits and carry out" rowHeight={26} />
      </div>
      <DemoControls>
        <OptionGroup<Width>
          aria-label="Adder width"
          value={n}
          onValueChange={(w) => {
            setN(w);
            const m = (BigInt(1) << BigInt(w)) - BigInt(1);
            apply([a & m, b & m, cin], w, [BigInt(0), BigInt(0), 0]);
          }}
          options={[
            { value: 4, label: '4 bits' },
            { value: 8, label: '8 bits' },
          ]}
        />
        <OptionGroup<string>
          aria-label="Example sums"
          value=""
          onValueChange={(k) => {
            const p = PRESETS[k];
            if (n === 4) apply([BigInt(p.a), BigInt(p.b), p.cin]);
            else apply([BigInt(p.a === 0b1111 ? 0xff : p.a), BigInt(p.b), p.cin]);
          }}
          options={Object.entries(PRESETS).map(([k, p]) => ({ value: k, label: n === 4 || k !== 'long' ? p.label : '11111111 + 1' }))}
        />
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">A = {a.toString()}</span>
          <BitCells bits={bitsOf(a)} onToggle={(i) => apply([flip(a, i), b, cin])} label="A" size="sm" />
          <span className="text-xs text-muted-foreground">B = {b.toString()}</span>
          <BitCells bits={bitsOf(b)} onToggle={(i) => apply([a, flip(b, i), cin])} label="B" size="sm" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={cin === 1} onPressedChange={(p) => apply([a, b, p ? 1 : 0])}>
            Carry in = {cin}
          </ToggleButton>
          <ActionButton
            primary
            onClick={() => {
              setT(0);
              setRunning(true);
            }}
          >
            Replay
          </ActionButton>
        </div>
        <LabeledSlider
          label="Time (gate delays)"
          value={Math.min(span, Math.floor(t))}
          min={0}
          max={span}
          onValueChange={(x) => {
            setRunning(false);
            setT(x);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={tr.settle} label="gate delays to settle" />
          <DemoStat value={glitches.length} label="sum bits that glitched" alarming={glitches.length > 0} />
          <DemoStat value={2 * n} label={`worst case for ${n} bits`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each box is a full adder of five gates, numbered by bit from the right, every gate taking one time unit. A box outlined brightly has a gate changing at this moment. The timing diagram shows each sum bit
          over time; the dashed line marks when the last output settles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
