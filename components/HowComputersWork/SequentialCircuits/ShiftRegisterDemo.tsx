'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import type { Logic } from '@/lib/computers/logic';
import { receivedByte, serialBits, shiftBits, shiftIn, shiftSim } from '@/lib/computers/sequential';
import { INK, wireColour } from '../shared/palette';

/**
 * An 8-bit shift register of D flip-flops on the simulator. Serial in, parallel out: send a
 * character one bit per clock, least significant bit first, and read the whole byte at once
 * after eight clocks. Or wire the last output back to the input and watch a pattern rotate.
 */

const N = 8;
type Mode = 'serial' | 'rotate';

const hex2 = (v: number) => `0x${v.toString(16).toUpperCase().padStart(2, '0')}`;

/** The smallest rotation that maps the pattern to itself. */
function rotationPeriod(bits: readonly Logic[]): number {
  for (let p = 1; p <= N; p++) if (N % p === 0 && bits.every((b, i) => b === bits[(i + p) % N])) return p;
  return N;
}

export function ShiftRegisterDemo() {
  const [mode, setMode] = useState<Mode>('serial');
  const [text, setText] = useState('A');
  const [sent, setSent] = useState(0);
  const [clocks, setClocks] = useState(0);
  const [auto, setAuto] = useState(false);
  const [, setVersion] = useState(0);
  const simRef = useRef(shiftSim(N));
  const frameRef = useRef<HTMLDivElement>(null);
  const acc = useRef(0);
  const sim = simRef.current;

  const ch = [...text][0] ?? '';
  const code = ch ? ch.codePointAt(0)! : -1;
  const error = !ch ? 'type one character' : code < 32 || code > 126 ? `“${ch}” is not a single-byte ASCII character; try a letter, digit or punctuation mark` : null;
  const byte = error ? 0 : code;
  const line = serialBits(byte);

  const fresh = () => {
    simRef.current = shiftSim(N);
    setSent(0);
    setClocks(0);
    setVersion((v) => v + 1);
  };

  const clockOnce = () => {
    const s = simRef.current;
    if (mode === 'serial') {
      if (error || sent >= N) return;
      shiftIn(s, line[sent]);
      setSent((k) => k + 1);
    } else {
      const last = s.get(`q${N - 1}`);
      shiftIn(s, last === 1 ? 1 : 0);
    }
    setClocks((c) => c + 1);
    setVersion((v) => v + 1);
  };

  useLoop(frameRef, auto && mode === 'rotate', (dt) => {
    acc.current += dt;
    if (acc.current >= 0.5) {
      acc.current = 0;
      clockOnce();
    }
  });

  const sendRest = () => {
    if (error) return;
    const s = simRef.current;
    for (let k = sent; k < N; k++) shiftIn(s, line[k]);
    setClocks((c) => c + N - sent);
    setSent(N);
    setVersion((v) => v + 1);
  };

  const flip = (i: number) => {
    if (mode !== 'rotate') return;
    sim.set(`q${i}`, sim.get(`q${i}`) === 1 ? 0 : 1);
    sim.run();
    setVersion((v) => v + 1);
  };

  const chooseMode = (m: Mode) => {
    setMode(m);
    setAuto(false);
    simRef.current = shiftSim(N);
    if (m === 'rotate') {
      for (const i of [0, 1, 4]) simRef.current.set(`q${i}`, 1);
      simRef.current.run();
    }
    setSent(0);
    setClocks(0);
    setVersion((v) => v + 1);
  };

  const q = shiftBits(sim, N);
  const got = receivedByte(q);
  const ones = q.filter((b) => b === 1).length;
  const period = rotationPeriod(q);

  let callout: React.ReactNode;
  if (mode === 'serial') {
    if (error) callout = <>Type a character to send.</>;
    else if (sent === 0)
      callout = (
        <>
          “{ch}” is {hex2(byte)} = {byte.toString(2).padStart(8, '0')}. A serial line sends it one bit per clock, least significant bit first: {line.join(' ')}. Clock the
          register to send the first bit.
        </>
      );
    else if (sent < N)
      callout = (
        <>
          {sent} of 8 bits sent. Each clock every flip-flop takes its left neighbour’s value, so the first bit sent has moved along to q{sent - 1} and the newest is in q0. Read
          the outputs now and you get a half-received byte.
        </>
      );
    else
      callout = (
        <>
          All 8 bits are in. The first bit sent, bit 0, has travelled to q7, so reading q7 down to q0 as bits 0 to 7 gives {got === null ? 'X' : `${hex2(got)}`}
          {got !== null && got >= 32 && got <= 126 ? ` = “${String.fromCharCode(got)}”` : ''}: one wire in, eight wires out, read all at once. This is how a serial port
          or a USB receiver turns a stream back into bytes.
        </>
      );
  } else
    callout = (
      <>
        q7 is wired back to the input, so each clock moves the pattern one place along and wraps the last bit round to q0. With {ones} one{ones === 1 ? '' : 's'} in this
        pattern it repeats every <strong>{period}</strong> clock{period === 1 ? '' : 's'}
        {period < N ? ', fewer than 8, because the pattern is made of a repeated block' : ''}. Tap a flip-flop to change the pattern. With a single 1 this is a ring counter: one
        lit line out of eight, stepping round, like a decoder driven by a counter.
      </>
    );

  return (
    <DemoFrame>
      <div ref={frameRef} className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={mode === 'serial' ? 150 : 128} label="Eight flip-flops in a row">
          {(w) => {
            const left = mode === 'serial' ? 44 : 30;
            const cell = Math.min(44, (w - left - 10) / N);
            const gap = Math.min(6, cell * 0.14);
            const y0 = 34;
            const cx = (i: number) => left + i * cell + cell / 2;
            return (
              <g fontFamily="ui-monospace, monospace">
                <text x={4} y={y0 + cell / 2 + 4} fontSize={12} fill={INK.text}>
                  IN
                </text>
                {q.map((b, i) => (
                  <g key={i} onClick={() => flip(i)} style={{ cursor: mode === 'rotate' ? 'pointer' : undefined }}>
                    <rect x={left + i * cell + gap / 2} y={y0} width={cell - gap} height={cell - gap} rx={4} fill={b === 1 ? 'rgba(250, 204, 21, 0.22)' : INK.panelLight} stroke={wireColour(b)} strokeWidth={1.8} />
                    <text x={cx(i)} y={y0 + (cell - gap) / 2 + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={wireColour(b)}>
                      {b === 2 ? 'X' : b}
                    </text>
                    <text x={cx(i)} y={y0 - 8} textAnchor="middle" fontSize={11} fill={INK.dim}>
                      q{i}
                    </text>
                    <line x1={cx(i)} x2={cx(i)} y1={y0 + cell - gap} y2={y0 + cell + 10} stroke={wireColour(b)} strokeWidth={1.6} />
                  </g>
                ))}
                <text x={left} y={y0 + cell + 24} fontSize={11} fill={INK.dim}>
                  parallel outputs
                </text>
                {mode === 'rotate' && (
                  <path
                    d={`M ${left + N * cell - gap / 2} ${y0 + 10} H ${left + N * cell + 4} V ${y0 - 22} H ${left - 12} V ${y0 + 10} H ${left}`}
                    fill="none"
                    stroke={wireColour(q[N - 1])}
                    strokeWidth={1.6}
                  />
                )}
                {mode === 'serial' && (
                  <g>
                    <text x={left} y={y0 + cell + 44} fontSize={11} fill={INK.dim}>
                      waiting to send:
                    </text>
                    {line.slice(sent).map((b, k) => (
                      <text key={k} x={left + 112 + k * 14} y={y0 + cell + 44} fontSize={13} fill={wireColour(b)} fontWeight={700}>
                        {b}
                      </text>
                    ))}
                  </g>
                )}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="Wiring"
          value={mode}
          onValueChange={chooseMode}
          options={[
            { value: 'serial', label: 'Serial in, parallel out' },
            { value: 'rotate', label: 'Last output back to the input' },
          ]}
        />
        {mode === 'serial' && (
          <WordField
            label="Character to send"
            value={text}
            onChange={(t) => {
              setText(t);
              fresh();
            }}
            error={error}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={clockOnce} disabled={mode === 'serial' && (Boolean(error) || sent >= N)}>
            Clock once
          </ActionButton>
          {mode === 'serial' ? (
            <ActionButton onClick={sendRest} disabled={Boolean(error) || sent >= N}>
              Send the rest
            </ActionButton>
          ) : (
            <ToggleButton pressed={auto} onPressedChange={setAuto}>
              Run the clock
            </ToggleButton>
          )}
          <ActionButton onClick={() => chooseMode(mode)}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={clocks} label="clock pulses" />
          <DemoStat value={mode === 'serial' ? `${sent} of 8` : period} label={mode === 'serial' ? 'bits sent' : 'pattern repeats every'} />
          <DemoStat value={got === null ? 'X' : hex2(got)} label="q7 … q0 read as a byte" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Every flip-flop shares one clock and takes the output of the one before it, so all eight shift at once on the rising edge.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

