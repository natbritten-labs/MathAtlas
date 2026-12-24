'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { polyText, powersOfX, smallestFactor } from '@/lib/codes/gf';
import { Board, Caption, Key, PixelSvg, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const CHOICES: Record<number, number[]> = {
  3: [0b1011, 0b1101, 0b1001, 0b1111],
  4: [0b10011, 0b11001, 0b11111, 0b10101, 0b10001],
  8: [0x11d, 0x11b, 0x101],
};
const NAMES: Record<number, string> = { 0x11d: 'QR codes', 0x11b: 'AES' };

/** Doubling again and again, with a polynomial deciding what happens on overflow. */
export function ChoosePolynomial() {
  const [m, setM] = useState(4);
  const [p, setP] = useState(0b10011);
  const [steps, setSteps] = useState(6);
  const orbit = useMemo(() => powersOfX(p), [p]);
  const factor = useMemo(() => smallestFactor(p), [p]);
  const all = (1 << m) - 1;
  const upTo = Math.min(steps, orbit.length);
  const when = new Map(orbit.slice(0, upTo).map((v, i) => [v, i]));
  const now = orbit[upTo - 1];
  const cols = m === 3 ? 4 : m === 4 ? 8 : 16;
  const bin = (v: number) => v.toString(2).padStart(m, '0');

  return (
    <DemoFrame>
      <Board>
        <Caption>The numbers 1 to {all}. Start at 1 and keep multiplying by x, which is 2. Bright squares have been visited{m < 8 ? '; the small number says at which step' : ''}.</Caption>
        <PixelSvg height={(w) => Math.min(m === 8 ? 340 : 190, (w / cols) * Math.ceil((all + 1) / cols)) + 4} label={`${upTo} of ${all} numbers visited. The last is ${now}.`}>
          {(w, h) => {
            const rows = Math.ceil((all + 1) / cols);
            const cw = Math.min(w / cols, m === 8 ? 34 : 90);
            const ch = (h - 4) / rows;
            const x0 = (w - cw * cols) / 2;
            return Array.from({ length: all }, (_, i) => i + 1).map((v) => {
              const x = x0 + (v % cols) * cw;
              const y = Math.floor(v / cols) * ch;
              const step = when.get(v);
              const here = v === now;
              return (
                <g key={v}>
                  <rect x={x + 1} y={y + 1} width={cw - 2} height={ch - 2} rx={3} fill={here ? INK.picked : step !== undefined ? INK.data : INK.panel} opacity={step !== undefined && !here ? 0.35 + (0.5 * step) / Math.max(1, orbit.length) : 1} />
                  {m < 8 && <text x={x + cw / 2} y={y + ch / 2 + (step === undefined ? 5 : 0)} textAnchor="middle" fontSize={Math.min(14, cw * 0.32)} fontFamily="monospace" fill={here ? '#0a0a1a' : INK.text}>{bin(v)}</text>}
                  {m < 8 && step !== undefined && <text x={x + cw / 2} y={y + ch / 2 + 15} textAnchor="middle" fontSize={11} fill={here ? '#0a0a1a' : INK.text}>{step}</text>}
                </g>
              );
            });
          }}
        </PixelSvg>
        <p className="font-mono text-sm">x{superscript(upTo - 1)} = {bin(now)}{m < 8 ? ` = ${polyText(now)}` : ` = ${now}`}</p>
        <Key items={[[INK.data, 'visited'], [INK.picked, 'latest'], [INK.panel, 'not reached']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Digits" value={m} onValueChange={(v) => { setM(v); setP(CHOICES[v][0]); setSteps(v === 8 ? 60 : 6); }} options={[3, 4, 8].map((v) => ({ value: v, label: `${v} binary digits` }))} />
        <div>
          <p className="mb-1 text-xs text-muted-foreground">On overflow, take away this polynomial</p>
          <OptionGroup aria-label="Polynomial" value={p} onValueChange={setP} options={CHOICES[m].map((v) => ({ value: v, label: `${polyText(v)}${NAMES[v] ? ` (${NAMES[v]})` : ''}` }))} />
        </div>
        <LabeledSlider label="Multiplications by x" value={upTo - 1} min={0} max={Math.max(1, orbit.length - 1)} onValueChange={(v) => setSteps(v + 1)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${orbit.length} of ${all}`} label="numbers the powers of x can reach" tone={orbit.length === all ? 'emerald' : 'amber'} />
          <DemoStat value={factor === null ? 'none' : polyText(factor)} label="smallest factor of the polynomial" tone={factor === null ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={factor !== null ? 'rose' : orbit.length === all ? 'emerald' : 'amber'}>
          {factor !== null
            ? `This polynomial splits: ${polyText(factor)} is a factor of it. Two numbers other than zero then multiply to zero, so division fails, just as 2 × 5 = 0 on a ten-hour clock.`
            : orbit.length === all
              ? `The powers of x visit every number except zero before returning to 1. Write each number as a power of x, and multiplying becomes adding exponents.`
              : `This polynomial does not split, so division works and it makes a perfectly good field. But x returns to 1 after ${orbit.length} steps, and another number has to serve as the generator.${p === 0x11b ? ' AES made this choice, and uses x + 1.' : ''}`}
        </DemoCallout>
        <DemoNote>A polynomial that cannot be split plays the part of a prime number. The one marked QR codes is x⁸ + x⁴ + x³ + x² + 1, or 285 as an ordinary number.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
