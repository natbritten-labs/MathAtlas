'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { codePointLabel, hex, utf8Encode } from '@/lib/computers/bits';
import { utf8Layout } from '@/lib/computers/numbers';
import { INK } from '../shared/palette';

/**
 * Text as numbers. Every character is a Unicode code point; UTF-8 writes it in one to four
 * bytes. Each byte is shown with its fixed marker bits in purple and the code point's bits in the
 * colour of the group they came from, so the code point can be read straight off the bytes.
 */

const GROUP_COLOURS = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6'];
const MAX_SHOWN = 24;

const SAMPLES = [
  { value: 'Hi!', label: 'Hi!' },
  { value: 'Café', label: 'Café' },
  { value: 'π ≈ 3.14', label: 'π ≈ 3.14' },
  { value: '世界', label: '世界' },
  { value: '🙂👍', label: 'Emoji' },
];

const NAMES: Record<number, string> = { 32: 'space', 9: 'tab', 0xa0: 'no-break space' };

function shown(ch: string, cp: number) {
  if (NAMES[cp]) return NAMES[cp];
  if (cp < 32 || cp === 127) return `control ${cp}`;
  return ch;
}

export function Utf8Demo() {
  const [text, setText] = useState('Café 🙂');
  const chars = useMemo(() => utf8Encode(text), [text]);
  const bytes = chars.reduce((s, c) => s + c.bytes.length, 0);
  const lastChar = chars[chars.length - 1];

  let callout: React.ReactNode;
  if (!lastChar) callout = 'Type something in the box. Every character you type becomes a number, and the number becomes bytes.';
  else {
    const cp = lastChar.codePoint;
    const l = utf8Layout(cp);
    const label = shown(lastChar.char, cp);
    const intro = (
      <>
        The last character, <strong>{label}</strong>, is {codePointLabel(cp)}, which is {cp} in decimal.
      </>
    );
    if (lastChar.length === 1)
      callout = (
        <>
          {intro} That is below 128, so it is plain ASCII and takes one byte: a 0 and then its seven bits. English text in UTF-8 is byte for byte the same as in ASCII.
        </>
      );
    else
      callout = (
        <>
          {intro} Above {lastChar.length === 2 ? '127' : lastChar.length === 3 ? '2047' : '65,535'} it needs {lastChar.length} bytes. The first starts with{' '}
          {lastChar.length} ones and a zero ({l.bytes[0].marker}), counting the bytes in the character, and each other byte starts with 10. The {l.codeBits.length} bits of the code
          point are dealt out {l.groups.join(', ')} across the bytes.
        </>
      );
  }

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        {chars.length === 0 && <p className="py-6 text-center text-sm" style={{ color: INK.dim }}>No text yet.</p>}
        <div className="flex flex-wrap gap-2">
          {chars.slice(0, MAX_SHOWN).map((c, k) => {
            const l = utf8Layout(c.codePoint);
            let pos = 0;
            const groupSpans = l.groups.map((g, gi) => {
              const s = l.codeBits.slice(pos, pos + g);
              pos += g;
              return (
                <span key={gi} style={{ color: GROUP_COLOURS[gi] }}>
                  {s}
                </span>
              );
            });
            return (
              <div key={k} className="rounded-md border px-2 py-1.5" style={{ borderColor: INK.grid, background: INK.panel }}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-lg" style={{ color: INK.text }}>
                    {shown(c.char, c.codePoint)}
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: INK.dim }}>
                    {codePointLabel(c.codePoint)} = {c.codePoint}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px]" style={{ color: INK.dim }}>
                  code point bits: <span className="tracking-wide">{groupSpans}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {l.bytes.map((b, bi) => (
                    <div key={bi} className="rounded px-1 py-0.5 text-center" style={{ background: INK.panelLight }}>
                      <div className="font-mono text-[13px] tracking-wide">
                        <span style={{ color: INK.machine }}>{b.marker}</span>
                        <span style={{ color: GROUP_COLOURS[bi] }}>{b.payload}</span>
                      </div>
                      <div className="font-mono text-[11px]" style={{ color: INK.dim }}>
                        {hex(b.value, 2)} = {b.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {chars.length > MAX_SHOWN && (
          <p className="text-xs" style={{ color: INK.dim }}>
            Showing the first {MAX_SHOWN} of {chars.length} characters; the counts below cover all of them.
          </p>
        )}
      </div>
      <DemoControls>
        <label className="block text-xs text-muted-foreground">
          Type any text
          <input
            type="text"
            value={text}
            maxLength={200}
            autoComplete="off"
            onChange={(e) => setText(e.target.value.slice(0, 200))}
            className="mt-1 block w-full rounded border border-border bg-background px-2 py-1 text-base text-foreground"
          />
        </label>
        <OptionGroup<string>
          aria-label="Sample text"
          value={SAMPLES.some((s) => s.value === text) ? text : ''}
          onValueChange={setText}
          options={SAMPLES}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={chars.length} label="characters (code points)" />
          <DemoStat value={bytes} label="bytes in UTF-8" />
          <DemoStat value={text.length} label="16-bit units in UTF-16 (JavaScript’s length)" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Purple bits are UTF-8’s markers; the coloured bits are the code point, split into groups (blue, amber, green, pink) that land in successive bytes. Hex and decimal give
          each byte’s value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
