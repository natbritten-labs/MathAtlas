'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { bin, hex, parseBase } from '@/lib/computers/bits';
import { incrementFlips } from '@/lib/computers/numbers';
import { INK, seriesColour } from '../shared/palette';

/**
 * Counting in binary with a row of switches. Each switch is worth twice the one to its right; the
 * value is the sum of the lit place values. The same number is shown in bases 2, 10 and 16, with
 * each group of four switches making one hexadecimal digit.
 */

type Width = 4 | 8 | 16;

type Last =
  | { kind: 'start' }
  | { kind: 'toggle'; bit: number; on: boolean }
  | { kind: 'inc'; flipped: number; wrapped: boolean }
  | { kind: 'dec'; wrapped: boolean }
  | { kind: 'double'; lost: boolean }
  | { kind: 'set'; text: string }
  | { kind: 'bad'; text: string };

/** Read "200", "0xC8", "0b11001000" or "C8h"-free hex like "#C8"; null if malformed. */
function parseNumber(text: string): bigint | null {
  const t = text.trim().toLowerCase();
  if (t.startsWith('0x') || t.startsWith('#')) return parseBase(t.replace(/^0x|^#/, ''), 16);
  if (t.startsWith('0b')) return parseBase(t.slice(2), 2);
  return parseBase(t, 10);
}

export function BinaryCounterDemo() {
  const [width, setWidth] = useState<Width>(8);
  const [value, setValue] = useState(0b1010_0101);
  const [last, setLast] = useState<Last>({ kind: 'start' });
  const [text, setText] = useState('');
  const size = 2 ** width;
  const max = size - 1;
  const bits = Array.from({ length: width }, (_, i) => (Math.floor(value / 2 ** (width - 1 - i)) % 2) as 0 | 1);
  const lit = bits.map((b, i) => (b ? 2 ** (width - 1 - i) : 0)).filter((v) => v > 0);
  const nibbles = width / 4;

  const toggle = (i: number) => {
    const place = 2 ** (width - 1 - i);
    const on = bits[i] === 0;
    setValue(on ? value + place : value - place);
    setLast({ kind: 'toggle', bit: width - 1 - i, on });
  };

  let callout: React.ReactNode;
  switch (last.kind) {
    case 'start':
      callout = (
        <>
          The lit switches are worth {lit.join(' + ') || '0'} = <strong>{value}</strong>. Each switch is worth twice the one on its right, just as each decimal digit is worth ten
          times the one on its right. Tap a switch, or count up with +1.
        </>
      );
      break;
    case 'toggle':
      callout = (
        <>
          Switch {last.bit} is worth 2<sup>{last.bit}</sup> = {2 ** last.bit}. Turning it {last.on ? 'on adds' : 'off takes away'} exactly that: the value is now{' '}
          <strong>{value}</strong>, which is {hex(value, nibbles)} in hexadecimal.
        </>
      );
      break;
    case 'inc':
      callout = last.wrapped ? (
        <>
          <strong style={{ color: INK.unknown }}>Every switch flipped back to 0.</strong> {max} is the largest number {width} bits can hold, 2<sup>{width}</sup> − 1, so adding one
          carries out of the top and wraps to 0. A real {width}-bit counter does exactly this.
        </>
      ) : (
        <>
          Adding one flipped {last.flipped} switch{last.flipped === 1 ? '' : 'es'}: the 1s at the right end became 0s (each one a carry, like 9 + 1 in decimal) and the lowest 0
          became 1. The count is now <strong>{value}</strong>.
        </>
      );
      break;
    case 'dec':
      callout = last.wrapped ? (
        <>
          Taking one from 0 borrows all the way out of the top: every switch comes on and the count reads {max}. That pattern is also how −1 is written in two’s complement (see
          the wheel below).
        </>
      ) : (
        <>
          Taking one away does the mirror image of adding one: the trailing 0s become 1s and the lowest 1 becomes 0. The count is now <strong>{value}</strong>.
        </>
      );
      break;
    case 'double':
      callout = last.lost ? (
        <>
          Shifting every bit one place left doubles the number, but the top switch had nowhere to go and was lost, so the result is {value}: doubling modulo {size}.
        </>
      ) : (
        <>
          Shifting every bit one place left doubles the number, just as writing a 0 on the end of a decimal number multiplies it by ten. Now <strong>{value}</strong>.
        </>
      );
      break;
    case 'set':
      callout = (
        <>
          {last.text} is {bin(value, width)} in binary: the switches lit are those whose place values add up to it, {lit.join(' + ') || '0'}. In hexadecimal each group of four
          switches is one digit, 0 to F: {hex(value, nibbles).split('').join(' ')}.
        </>
      );
      break;
    case 'bad':
      callout = (
        <>
          “{last.text}” isn’t a number between 0 and {max} that I can read. Type a decimal number like 200, hexadecimal like 0xC8, or binary like 0b11001000.
        </>
      );
      break;
  }

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={Math.ceil(width / 8) * 118 + 6} label={`${width} switches showing ${value} in binary`}>
          {(w) => {
            const perRow = Math.min(8, width);
            const cw = (w - 8) / perRow;
            const r = Math.min(15, cw * 0.3);
            return (
              <g fontFamily="ui-monospace, monospace">
                {bits.map((b, i) => {
                  const row = Math.floor(i / perRow);
                  const col = i % perRow;
                  const cx = 4 + cw * (col + 0.5);
                  const top = row * 118 + 8;
                  const power = width - 1 - i;
                  const nibble = Math.floor(i / 4);
                  return (
                    <g key={i} onClick={() => toggle(i)} style={{ cursor: 'pointer' }} role="presentation">
                      <rect x={cx - cw / 2 + 2} y={top} width={cw - 4} height={72} rx={6} fill={INK.panel} stroke={b ? INK.one : INK.grid} />
                      <circle cx={cx} cy={top + 22} r={r} fill={b ? INK.one : INK.panelLight} stroke={b ? INK.one : INK.zero} strokeWidth={1.5} />
                      {b === 1 && <circle cx={cx} cy={top + 22} r={r + 4} fill="none" stroke="rgba(250, 204, 21, 0.35)" strokeWidth={3} />}
                      <text x={cx} y={top + 58} textAnchor="middle" fontSize={16} fontWeight={700} fill={b ? INK.one : INK.dim}>
                        {b}
                      </text>
                      <text x={cx} y={top + 88} textAnchor="middle" fontSize={11} fill={b ? INK.text : INK.dim}>
                        {2 ** power}
                      </text>
                      {i % 4 === 0 && (
                        <g>
                          <line x1={cx - cw / 2 + 4} x2={cx - cw / 2 + 4 * cw - 4} y1={top + 96} y2={top + 96} stroke={seriesColour(nibble)} strokeWidth={2} />
                          <text x={cx - cw / 2 + 2 * cw} y={top + 112} textAnchor="middle" fontSize={12} fill={seriesColour(nibble)}>
                            {hex(Math.floor(value / 2 ** (width - 4 - i)) % 16, 1)}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Width>
          aria-label="Number of bits"
          value={width}
          onValueChange={(w) => {
            setWidth(w);
            setValue((v) => v % 2 ** w);
            setLast({ kind: 'start' });
          }}
          options={[4, 8, 16].map((w) => ({ value: w as Width, label: `${w} bits` }))}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Switches">
          {bits.map((b, i) => (
            <button
              key={i}
              type="button"
              aria-label={`switch ${width - 1 - i}, worth ${2 ** (width - 1 - i)}`}
              aria-pressed={b === 1}
              onClick={() => toggle(i)}
              className="rounded border px-1.5 py-0.5 font-mono text-xs"
              style={{ borderColor: b ? INK.one : undefined, color: b ? INK.one : undefined }}
            >
              {b}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              const r = incrementFlips(value, width);
              setValue(r.result);
              setLast({ kind: 'inc', flipped: r.flipped, wrapped: r.wrapped });
            }}
          >
            +1
          </ActionButton>
          <ActionButton
            onClick={() => {
              setValue((value + max) % size);
              setLast({ kind: 'dec', wrapped: value === 0 });
            }}
          >
            −1
          </ActionButton>
          <ActionButton
            onClick={() => {
              setValue((value * 2) % size);
              setLast({ kind: 'double', lost: value >= size / 2 });
            }}
          >
            Shift left (×2)
          </ActionButton>
          <ActionButton
            onClick={() => {
              setValue(0);
              setLast({ kind: 'start' });
            }}
          >
            Clear
          </ActionButton>
        </div>
        <label className="block text-xs text-muted-foreground">
          Set from a number (decimal, 0x… hexadecimal or 0b… binary)
          <input
            type="text"
            value={text}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              const t = e.target.value.slice(0, 40);
              setText(t);
              if (!t.trim()) return;
              const v = parseNumber(t);
              if (v === null || v > BigInt(max)) setLast({ kind: 'bad', text: t });
              else {
                setValue(Number(v));
                setLast({ kind: 'set', text: t.trim() });
              }
            }}
            className="mt-1 block w-full rounded border border-border bg-background px-2 py-1 font-mono text-base text-foreground sm:text-sm"
          />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={bin(value, width)} label="base 2" className={WRAP_STAT} />
          <DemoStat value={value} label="base 10" />
          <DemoStat value={hex(value, nibbles)} label="base 16" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Tap a switch to flip it. The coloured bars group the switches in fours: each group is one hexadecimal digit.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
